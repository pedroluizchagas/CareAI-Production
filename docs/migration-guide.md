# 🔄 Guia de Migração: Kubernetes → SST + Fargate

**Versão:** 1.0  
**Data:** 2024-12-28  
**Autor:** Engineering Team

## 🎯 Visão Geral

Este guia documenta o processo de migração da arquitetura atual baseada em Kubernetes (EKS) para a nova arquitetura com SST + ECS + Fargate, mantendo zero downtime e preservando todos os dados.

## 📋 Pré-requisitos

### **Ferramentas Necessárias**

```bash
# AWS CLI
aws --version  # >= 2.0

# Node.js e NPM
node --version  # >= 18.0
npm --version   # >= 9.0

# SST CLI
npm install -g sst@latest

# Docker (para build local)
docker --version

# Terraform (para cleanup)
terraform --version
```

### **Permissões AWS**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecs:*",
        "ec2:*",
        "rds:*",
        "elasticache:*",
        "opensearch:*",
        "cloudformation:*",
        "iam:*",
        "logs:*",
        "xray:*"
      ],
      "Resource": "*"
    }
  ]
}
```

## 🚀 Fase 1: Setup SST Infrastructure (Semana 1)

### **1.1 Criar Projeto SST**

```bash
# 1. Criar diretório sst-infra
mkdir sst-infra
cd sst-infra

# 2. Inicializar projeto SST
npx create-sst@latest .
npm install

# 3. Instalar dependências CDK
npm install @aws-cdk/aws-ecs
npm install @aws-cdk/aws-rds
npm install @aws-cdk/aws-elasticache
npm install @aws-cdk/aws-opensearch
npm install @aws-cdk/aws-applicationautoscaling
```

### **1.2 Configurar SST**

**Arquivo: `sst.config.ts`**

```typescript
import { SSTConfig } from 'sst'
import { DatabaseStack } from './stacks/DatabaseStack'
import { ApiStack } from './stacks/ApiStack'
import { FrontendStack } from './stacks/FrontendStack'
import { ObservabilityStack } from './stacks/ObservabilityStack'

export default {
  config(_input) {
    return {
      name: 'careai',
      region: 'us-east-1',
    }
  },
  stacks(app) {
    app
      .stack(DatabaseStack)
      .stack(ApiStack)
      .stack(FrontendStack)
      .stack(ObservabilityStack)
  },
} satisfies SSTConfig
```

### **1.3 Criar Database Stack**

**Arquivo: `stacks/DatabaseStack.ts`**

```typescript
import { StackContext, RDS } from 'sst/constructs'
import * as ec2 from 'aws-cdk-lib/aws-ec2'
import * as elasticache from 'aws-cdk-lib/aws-elasticache'

export function DatabaseStack({ stack }: StackContext) {
  // VPC
  const vpc = new ec2.Vpc(stack, 'VPC', {
    maxAzs: 2,
    natGateways: 1,
  })

  // RDS Aurora Serverless v2
  const db = new RDS(stack, 'Database', {
    engine: 'postgresql13.13',
    defaultDatabaseName: 'careai',
    scaling: {
      autoPause: true,
      minCapacity: 'ACU_1',
      maxCapacity: 'ACU_16',
    },
    vpc,
  })

  // ElastiCache Serverless
  const redis = new elasticache.CfnServerlessCache(stack, 'Redis', {
    engine: 'redis',
    serverlessCacheName: 'careai-redis',
    description: 'CareAI Redis Cache',
    majorEngineVersion: '7',
  })

  return {
    vpc,
    db,
    redis,
  }
}
```

### **1.4 Deploy Infrastructure**

```bash
# Deploy development environment
npx sst deploy --stage dev

# Verificar recursos criados
aws cloudformation list-stacks --region us-east-1
```

## 🔄 Fase 2: Migração de Dados (Semana 2)

### **2.1 Backup Dados Existentes**

```bash
# 1. Backup PostgreSQL local
docker exec careai-postgres pg_dump -U careai careai_dev > backup.sql

# 2. Upload para S3
aws s3 cp backup.sql s3://careai-migrations/backup-$(date +%Y%m%d).sql

# 3. Backup Redis (opcional)
docker exec careai-redis redis-cli --rdb /data/dump.rdb
```

### **2.2 Migrar para RDS Aurora**

```bash
# 1. Obter endpoint do RDS
RDS_ENDPOINT=$(aws rds describe-db-clusters \
  --query 'DBClusters[?DBClusterIdentifier==`careai-DatabaseDatabase*`].Endpoint' \
  --output text)

# 2. Restaurar dados
psql -h $RDS_ENDPOINT -U postgres -d careai < backup.sql

# 3. Validar migração
psql -h $RDS_ENDPOINT -U postgres -d careai -c "SELECT COUNT(*) FROM users;"
```

### **2.3 Configurar Connection Strings**

**Arquivo: `.env.migration`**

```bash
# Nova configuração
DATABASE_URL=postgresql://postgres:password@${RDS_ENDPOINT}:5432/careai
REDIS_URL=${REDIS_ENDPOINT}:6379

# Backup antiga (para rollback)
DATABASE_URL_OLD=postgresql://careai:password@localhost:5432/careai_dev
REDIS_URL_OLD=localhost:6379
```

## 🐳 Fase 3: Migração de Serviços (Semana 3)

### **3.1 Criar API Stack**

**Arquivo: `stacks/ApiStack.ts`**

```typescript
import { StackContext, Api, Service } from 'sst/constructs'
import { DatabaseStack } from './DatabaseStack'

export function ApiStack({ stack }: StackContext) {
  const { vpc, db, redis } = use(DatabaseStack)

  // ECS Cluster
  const cluster = new ecs.Cluster(stack, 'Cluster', {
    vpc,
    clusterName: 'careai-cluster',
  })

  // Chat Service
  const chatService = new Service(stack, 'ChatService', {
    image: 'careai/chat-gateway:latest',
    port: 8080,
    environment: {
      DATABASE_URL: db.connectionString,
      REDIS_URL: redis.endpoint,
      LOG_LEVEL: 'info',
    },
    scaling: {
      minContainers: 2,
      maxContainers: 10,
      targetCpuUtilization: 70,
    },
  })

  // Tasks API
  const tasksService = new Service(stack, 'TasksService', {
    image: 'careai/tasks-api:latest',
    port: 3000,
    environment: {
      DATABASE_URL: db.connectionString,
    },
    scaling: {
      minContainers: 2,
      maxContainers: 8,
    },
  })

  // API Gateway
  const api = new Api(stack, 'Api', {
    routes: {
      'ANY /chat/{proxy+}': chatService.url,
      'ANY /tasks/{proxy+}': tasksService.url,
    },
    cors: {
      allowOrigins: ['*'],
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
  })

  return {
    api,
    chatService,
    tasksService,
  }
}
```

### **3.2 Build e Deploy Serviços**

```bash
# 1. Build containers
cd services/chat-gateway
docker build -t careai/chat-gateway:latest .

cd ../tasks-api
docker build -t careai/tasks-api:latest .

# 2. Push para ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin ${ECR_REGISTRY}

docker tag careai/chat-gateway:latest ${ECR_REGISTRY}/careai/chat-gateway:latest
docker push ${ECR_REGISTRY}/careai/chat-gateway:latest

# 3. Deploy API stack
npx sst deploy --stage dev
```

### **3.3 Configurar Load Balancer**

```typescript
// Adicionar ao ApiStack.ts
const alb = new elbv2.ApplicationLoadBalancer(stack, 'ALB', {
  vpc,
  internetFacing: true,
})

const listener = alb.addListener('Listener', {
  port: 80,
  defaultAction: elbv2.ListenerAction.fixedResponse(404),
})

// Target Groups para cada serviço
const chatTargetGroup = new elbv2.ApplicationTargetGroup(stack, 'ChatTG', {
  port: 8080,
  vpc,
  targetType: elbv2.TargetType.IP,
  healthCheck: {
    path: '/health',
    interval: Duration.seconds(30),
  },
})
```

## 🌐 Fase 4: Frontend Integration (Semana 4)

### **4.1 Atualizar Configuração Frontend**

**Arquivo: `web-mobile/web-app/.env.production`**

```bash
# Nova API endpoints
NEXT_PUBLIC_API_BASE_URL=https://api.careai.dev.com
NEXT_PUBLIC_CHAT_GATEWAY_URL=wss://api.careai.dev.com/chat
NEXT_PUBLIC_ENV=production

# Features flags
NEXT_PUBLIC_USE_SST_BACKEND=true
NEXT_PUBLIC_ENABLE_TRACING=true
```

### **4.2 Atualizar HTTP Clients**

**Arquivo: `web-mobile/web-app/src/infrastructure/http/ApiClient.ts`**

```typescript
// Atualizar base URLs
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000'

// Adicionar health check para SST
export class ApiClient {
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/health`)
      return response.ok
    } catch {
      return false
    }
  }
}
```

### **4.3 Deploy Frontend**

```bash
# 1. Update environment
cd web-mobile/web-app
npm run build

# 2. Deploy to Vercel (ou SST)
npx sst deploy --stage dev

# 3. Test integration
npm run integration:check
```

## 🧪 Fase 5: Testing & Validation (Semana 5)

### **5.1 Testes de Performance**

```bash
# 1. Load testing com Artillery
npm install -g artillery

# 2. Test API endpoints
artillery quick --count 10 --num 5 https://api.careai.dev.com/health

# 3. WebSocket testing
artillery run websocket-test.yml
```

**Arquivo: `websocket-test.yml`**

```yaml
config:
  target: 'wss://api.careai.dev.com'
  phases:
    - duration: 60
      arrivalRate: 5

scenarios:
  - name: 'Connect and send message'
    engine: ws
    flow:
      - connect:
          url: '/chat'
      - send: '{"type":"message","content":"Hello"}'
      - wait: 1
```

### **5.2 Validação de Dados**

```sql
-- Comparar contagens entre old e new
-- Old database
SELECT
  'users' as table_name, COUNT(*) as count
FROM users
UNION ALL
SELECT 'tasks', COUNT(*) FROM tasks
UNION ALL
SELECT 'notes', COUNT(*) FROM notes;

-- New database (mesmo query no RDS)
```

### **5.3 Smoke Tests**

```bash
# 1. API Health
curl https://api.careai.dev.com/health

# 2. Database connectivity
curl https://api.careai.dev.com/tasks

# 3. WebSocket connection
websocat wss://api.careai.dev.com/chat
```

## 🔄 Fase 6: Cutover & Cleanup

### **6.1 DNS Migration**

```bash
# 1. Update Route 53 records
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123456789 \
  --change-batch file://dns-change.json

# 2. Monitor traffic switch
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApplicationELB \
  --metric-name RequestCount
```

### **6.2 Kubernetes Cleanup**

```bash
# 1. Scale down K8s deployments (gradual)
kubectl scale deployment chat-gateway --replicas=0
kubectl scale deployment tasks-api --replicas=0

# 2. Backup K8s configs (para emergency rollback)
kubectl get all -o yaml > k8s-backup.yaml

# 3. Delete cluster (após validação)
terraform destroy -target module.eks
```

### **6.3 Cost Monitoring**

```bash
# 1. Setup CloudWatch alarms
aws cloudwatch put-metric-alarm \
  --alarm-name "CareAI-HighCost" \
  --comparison-operator GreaterThanThreshold \
  --threshold 200

# 2. Monitor monthly spend
aws ce get-cost-and-usage \
  --time-period Start=2024-12-01,End=2024-12-31 \
  --granularity MONTHLY
```

## 📊 Métricas de Sucesso

### **Performance**

- [ ] API latency < 100ms (P95)
- [ ] WebSocket connection success > 99%
- [ ] Container startup time < 10s
- [ ] Database query time < 50ms (P95)

### **Costs**

- [ ] 30-50% redução nos custos mensais
- [ ] Breakeven com menos usuários
- [ ] Predictable cost scaling

### **Operational**

- [ ] Zero downtime migration
- [ ] All data migrated successfully
- [ ] Monitoring & alerting functional
- [ ] Rollback plan tested

## 🚨 Plano de Rollback

### **Emergency Rollback (< 1 hora)**

```bash
# 1. Switch DNS back
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123456789 \
  --change-batch file://dns-rollback.json

# 2. Scale up K8s cluster
kubectl apply -f k8s-backup.yaml
kubectl scale deployment chat-gateway --replicas=3

# 3. Verify old system
curl https://old-api.careai.com/health
```

### **Data Rollback**

```bash
# 1. Restore from backup
psql -h localhost -U careai -d careai_dev < backup-$(date +%Y%m%d).sql

# 2. Verify data integrity
SELECT COUNT(*) FROM users WHERE created_at > '2024-12-28';
```

## 📚 Documentação de Referência

- **AWS ECS**: [User Guide](https://docs.aws.amazon.com/ecs/)
- **SST Documentation**: [SST Guide](https://sst.dev/guide/)
- **AWS CDK**: [Developer Guide](https://docs.aws.amazon.com/cdk/)
- **RDS Aurora Serverless**: [Documentation](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/)

## 🆘 Contatos de Emergência

- **Engineering Lead**: @engineering-lead
- **DevOps**: @devops-team
- **AWS Support**: Premium support case
- **Emergency Escalation**: +55 11 99999-9999

---

**Última Atualização**: 2024-12-28  
**Próxima Revisão**: Q1 2025
