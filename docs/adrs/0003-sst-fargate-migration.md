# ADR-0003: Migração para SST + ECS + Fargate

**Status:** Aprovado  
**Data:** 2024-12-28  
**Decisores:** Arquitetura, Engineering, Product

## Contexto

A arquitetura inicial do CareAI foi planejada com Kubernetes (EKS) para suportar microserviços escaláveis. Entretanto, após análise de custos, complexidade operacional e necessidades do contexto de solo founder, identificamos que uma abordagem serverless/containerless seria mais adequada para o projeto.

## Decisão

Migraremos a arquitetura de **Kubernetes (EKS) + Terraform** para **SST + ECS + Fargate**, mantendo a estrutura de microserviços mas com menor overhead operacional.

### **Nova Stack Tecnológica**

#### **Infrastructure as Code**

- **SST (Serverless Stack)**: IaC type-safe com TypeScript
- **AWS CDK**: Generated infrastructure
- **CloudFormation**: Deployment engine

#### **Compute & Container Orchestration**

- **ECS (Elastic Container Service)**: Container orchestration
- **AWS Fargate**: Serverless containers
- **Application Load Balancer**: Traffic routing
- **API Gateway**: HTTP + WebSocket APIs

#### **Data & Storage**

- **RDS Aurora Serverless v2**: PostgreSQL compatible
- **ElastiCache Serverless**: Redis compatible
- **OpenSearch Serverless**: Vector search & logs
- **S3**: Object storage

#### **Observability & Monitoring**

- **CloudWatch**: Metrics, logs, dashboards
- **X-Ray**: Distributed tracing
- **CloudWatch Insights**: Log analytics
- **CloudWatch Alarms**: Alerting

## Rationale

### **Vantagens da Nova Arquitetura**

#### **1. Redução de Custos Operacionais**

```yaml
Kubernetes EKS (anterior):
  - Control plane: $73/mês
  - Worker nodes: $150-300/mês
  - Operational overhead: ~40h/mês
  - Total: $250-400/mês

SST + Fargate (novo):
  - Fargate containers: Pay-per-use
  - No control plane costs
  - Managed infrastructure: ~10h/mês
  - Total: $100-200/mês (50% economia)
```

#### **2. Simplicidade Operacional**

- **Zero cluster management**: AWS manages infrastructure
- **Auto-scaling nativo**: Containers scale based on demand
- **No node patching**: Fargate handles OS updates
- **Simplified networking**: VPC + Security Groups vs K8s networking

#### **3. Developer Experience**

- **Type-safe IaC**: SST provides TypeScript infrastructure
- **Hot reloading**: Live updates during development
- **Resource binding**: Type-safe environment variables
- **Integrated debugging**: CloudWatch integration

#### **4. Perfect Fit para Solo Founder**

- **Less DevOps overhead**: Focus on product vs infrastructure
- **Faster iterations**: Simplified deployment pipeline
- **Better cost predictability**: Pay-per-use vs fixed costs
- **Reduced cognitive load**: Fewer moving parts

### **Arquitetura Detalhada**

```mermaid
graph TB
    subgraph "Frontend Layer"
        WEB[Next.js Web App<br/>Vercel/CloudFront]
        MOB[React Native<br/>Expo EAS]
    end

    subgraph "API Gateway Layer"
        APIGW[API Gateway<br/>HTTP + WebSocket]
        ALB[Application Load Balancer]
    end

    subgraph "Container Services (ECS + Fargate)"
        CHAT[Chat Service<br/>Go + WebSocket]
        NLU[NLU Pipeline<br/>Python + FastAPI]
        TASKS[Tasks API<br/>Go + gRPC]
        AUTH[Auth Service<br/>Go + JWT]
        FINANCE[Finance Engine<br/>Kotlin + Spring]
    end

    subgraph "Serverless Functions"
        NOTIF[Notifications<br/>Lambda + SQS]
        PROC[File Processing<br/>Lambda + S3]
        JOBS[Scheduled Jobs<br/>Lambda + EventBridge]
        ANALYTICS[Analytics<br/>Lambda + Kinesis]
    end

    subgraph "Managed Data Services"
        RDS[RDS Aurora Serverless v2<br/>PostgreSQL]
        CACHE[ElastiCache Serverless<br/>Redis]
        SEARCH[OpenSearch Serverless<br/>Vector + Logs]
        S3[S3 Buckets<br/>Files + Backups]
    end

    subgraph "SST Infrastructure"
        SST[SST Stacks<br/>TypeScript IaC]
        CDK[AWS CDK<br/>Generated Resources]
        CF[CloudFormation<br/>Deployment]
    end

    WEB --> APIGW
    MOB --> APIGW
    APIGW --> ALB
    ALB --> CHAT
    ALB --> TASKS
    ALB --> AUTH
    ALB --> FINANCE

    CHAT --> NLU
    TASKS --> RDS
    AUTH --> RDS
    FINANCE --> RDS
    CHAT --> CACHE

    NOTIF --> S3
    PROC --> SEARCH

    SST --> CDK
    CDK --> CF
    CF --> APIGW
    CF --> ALB
    CF --> RDS
```

### **Estrutura de Projeto Atualizada**

```
careai-platform/
├── sst-infra/                    # SST Infrastructure
│   ├── stacks/
│   │   ├── DatabaseStack.ts      # RDS + ElastiCache + OpenSearch
│   │   ├── ApiStack.ts           # API Gateway + ALB + ECS
│   │   ├── FrontendStack.ts      # CloudFront + S3
│   │   └── ObservabilityStack.ts # CloudWatch + X-Ray
│   ├── constructs/               # Reusable CDK constructs
│   └── sst.config.ts            # SST configuration
├── services/                     # Container services
│   ├── chat-gateway/             # ECS service definition
│   ├── nlu-pipeline/             # ECS service definition
│   ├── tasks-api/                # ECS service definition
│   ├── auth-service/             # ECS service definition
│   └── finance-engine/           # ECS service definition
├── functions/                    # Lambda functions
│   ├── notifications/            # SQS + SNS handlers
│   ├── file-processing/          # S3 event handlers
│   └── scheduled-jobs/           # EventBridge handlers
├── web-mobile/                   # Frontend applications
└── shared/                       # Shared libraries
```

## Plano de Migração

### **Fase 1: Setup SST Infrastructure (1-2 semanas)**

1. **Initialize SST project**

   ```bash
   npx create-sst@latest careai-infra
   cd sst-infra
   ```

2. **Create base stacks**

   - DatabaseStack: RDS Aurora + ElastiCache
   - ApiStack: ECS cluster + services
   - ObservabilityStack: CloudWatch + X-Ray

3. **Deploy development environment**
   ```bash
   npx sst deploy --stage dev
   ```

### **Fase 2: Migrate Services (2-3 semanas)**

1. **Database migration**

   - Export from local PostgreSQL
   - Import to RDS Aurora Serverless v2
   - Update connection strings

2. **Container services migration**

   - Convert Docker Compose to ECS task definitions
   - Configure auto-scaling policies
   - Setup service discovery

3. **API Gateway setup**
   - Replace Istio ingress with ALB
   - Configure WebSocket support
   - Setup custom domains

### **Fase 3: Frontend Integration (1 semana)**

1. **Update API endpoints**

   - Replace localhost URLs with AWS endpoints
   - Configure CORS policies
   - Update WebSocket connections

2. **Environment configuration**
   - Setup environment variables via SST
   - Configure secrets management
   - Update CI/CD pipelines

### **Fase 4: Testing & Validation (1 semana)**

1. **Load testing**

   - Validate auto-scaling behavior
   - Performance benchmarking
   - Cost monitoring

2. **Production deployment**
   - Setup production stage
   - DNS migration
   - Monitor metrics

## Consequências

### **Positivas**

- **50% redução nos custos** de infraestrutura
- **75% redução no overhead** operacional
- **Melhor developer experience** com SST
- **Auto-scaling nativo** sem configuração
- **Type-safe infrastructure** como código
- **Observabilidade integrada** com CloudWatch

### **Negativas**

- **Vendor lock-in maior** com AWS
- **Menos controle** sobre networking details
- **Cold starts** em alguns cenários (Lambda)
- **Learning curve** para SST/CDK
- **Debugging** pode ser mais complexo

### **Mitigações**

- **Containerize business logic**: Manter portabilidade
- **Use Infrastructure as Code**: SST permite versionamento
- **Implement proper monitoring**: CloudWatch + X-Ray
- **Document extensively**: Facilitar onboarding de novos devs

## Métricas de Sucesso

### **Custos**

- [ ] Redução de 30-50% nos custos mensais
- [ ] Breakeven com 30% menos usuários

### **Operacional**

- [ ] Deploy time < 10 minutos
- [ ] Zero-downtime deployments
- [ ] Auto-scaling responsivo (< 30s)

### **Developer Experience**

- [ ] Setup local < 5 minutos
- [ ] Type-safe infrastructure
- [ ] Hot reloading funcional

### **Performance**

- [ ] API latency < 100ms (P95)
- [ ] WebSocket connection success > 99%
- [ ] Container startup time < 10s

## Timeline

| Semana | Atividade                     | Entregável               |
| ------ | ----------------------------- | ------------------------ |
| 1      | Setup SST + Database Stack    | RDS Aurora functional    |
| 2      | Migrate Chat + Tasks services | ECS services running     |
| 3      | Migrate NLU + Auth services   | All services migrated    |
| 4      | Frontend integration          | End-to-end functionality |
| 5      | Testing + Production deploy   | Live on new architecture |

## Relacionados

- **ADR-0001**: Architecture Overview (original K8s decision)
- **ADR-0002**: Data Strategy (unchanged)
- **Cost Analysis**: Detailed cost breakdown
- **Migration Guide**: Step-by-step migration instructions

---

**Próxima Revisão:** Q1 2025 (após migration completa)  
**Responsável:** Engineering Lead
