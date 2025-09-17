# CareAI - Análise Detalhada de Custos AWS

**Status:** Atualizado  
**Data:** 2024-12-28  
**Base:** Recursos definidos em `infra/landing-zone/main.tf`

## 📊 Custos Reais por Componente

### **1. EKS Kubernetes Cluster**

```yaml
# Control Plane
- EKS Cluster: $0.10/hora = $72/mês = R$ 360/mês

# Worker Nodes (definidos no Terraform)
- System: 2x t3.medium (ON_DEMAND) = $60/mês = R$ 300/mês
- Application: 2x t3.large (SPOT -70%) = $32/mês = R$ 160/mês
- ML: 0x c5.2xlarge (desabilitado inicialmente) = R$ 0/mês

Subtotal EKS: R$ 820/mês
```

### **2. RDS Aurora PostgreSQL**

```yaml
# Configuração (module.aurora no Terraform)
- Writer instance: db.r6g.large = R$ 1.100/mês
- Reader instance: db.r6g.large = R$ 1.100/mês
- Backup storage (35 dias): R$ 150/mês
- Performance Insights: R$ 50/mês

Subtotal RDS: R$ 2.400/mês
```

### **3. ElastiCache Redis**

```yaml
# Replication Group (definido no Terraform)
- Primary: cache.r6g.large = R$ 750/mês
- Replica: cache.r6g.large = R$ 750/mês
- Backup snapshots: R$ 50/mês

Subtotal Redis: R$ 1.550/mês
```

### **4. DynamoDB Tables**

```yaml
# Financial Transactions + Chat Messages
- Read requests: ~R$ 50/mês (pay-per-request)
- Write requests: ~R$ 100/mês
- Storage: ~R$ 30/mês
- Point-in-time recovery: R$ 20/mês

Subtotal DynamoDB: R$ 200/mês
```

### **5. Networking & Storage**

```yaml
# VPC Components
- NAT Gateway (2 AZs): 2x $45 = R$ 450/mês
- Elastic Load Balancer: R$ 100/mês
- Data Transfer: R$ 200/mês
- Route53 DNS: R$ 20/mês

# S3 Data Lake
- Storage (inicial): R$ 50/mês
- Requests: R$ 30/mês
- Lifecycle policies: R$ 20/mês

Subtotal Network: R$ 870/mês
```

### **6. Security & Compliance**

```yaml
# KMS Keys (2 keys definidas)
- DynamoDB encryption: R$ 15/mês
- S3 encryption: R$ 15/mês

# Secrets Manager
- Redis auth token: R$ 20/mês

# CloudWatch básico
- Metrics: R$ 100/mês
- Logs: R$ 150/mês

Subtotal Security: R$ 300/mês
```

## 💰 Total por Fase

### **Fase MVP (Componentes Essenciais)**

```yaml
✅ Recursos ativos:
  - EKS: R$ 820/mês
  - RDS Aurora: R$ 2.400/mês
  - Redis: R$ 1.550/mês
  - DynamoDB: R$ 200/mês
  - Networking: R$ 870/mês
  - Security básico: R$ 300/mês

Total MVP: R$ 6.140/mês
```

### **Fase Growth (+Observabilidade)**

```yaml
✅ MVP + adicionais:
  - Base MVP: R$ 6.140/mês
  - Prometheus + Grafana: R$ 400/mês
  - MSK Kafka (3 brokers): R$ 1.800/mês
  - Enhanced monitoring: R$ 300/mês

Total Growth: R$ 8.640/mês
```

### **Fase Scale (+Multi-region)**

```yaml
✅ Growth + expansão:
  - Base Growth: R$ 8.640/mês
  - OpenSearch cluster: R$ 2.400/mês
  - Multi-AZ redundancy: R$ 1.500/mês
  - Advanced monitoring: R$ 600/mês

Total Scale: R$ 13.140/mês
```

## 📊 Unit Economics Detalhados

### **Custo por Usuário Ativo**

```yaml
# Com 1000 usuários ativos (MVP):
- Infraestrutura fixa: R$ 6.140 ÷ 1000 = R$ 6.14/usuário
- OpenAI tokens: ~R$ 12/usuário (estimativa)
- Payment processing: R$ 3.5/usuário (5% de R$ 70)
- Total: R$ 21.64/usuário

# Receita (tier médio R$ 70):
- Margem bruta: R$ 70 - R$ 21.64 = R$ 48.36/usuário
- Margem %: 69.1% (excelente para SaaS)
```

### **Breakeven por Fase**

```yaml
# MVP (R$ 6.140/mês):
- Breakeven: 6140 ÷ 48.36 = 127 usuários pagantes
- Com 15% conversão: 847 usuários cadastrados

# Growth (R$ 8.640/mês):
- Breakeven: 8640 ÷ 48.36 = 179 usuários pagantes
- Com 15% conversão: 1.193 usuários cadastrados

# Scale (R$ 13.140/mês):
- Breakeven: 13140 ÷ 48.36 = 272 usuários pagantes
- Com 15% conversão: 1.813 usuários cadastrados
```

## 🎯 Otimizações Possíveis

### **Reduções Imediatas (30-50% economia)**

```yaml
# Spot Instances (70% desconto):
- Application nodes: R$ 160 → R$ 48/mês (-R$ 112)

# Reserved Instances (30% desconto após 6 meses):
- RDS Aurora: R$ 2.400 → R$ 1.680/mês (-R$ 720)
- Redis: R$ 1.550 → R$ 1.085/mês (-R$ 465)

# Rightsizing inicial:
- Começar com 1 reader RDS: -R$ 1.100/mês
- Single AZ inicial: -R$ 750/mês

Total economia possível: R$ 3.147/mês
MVP otimizado: R$ 2.993/mês
```

### **Triggers para Scaling**

```yaml
# Quando ativar cada componente:
- 2º reader RDS: >500 usuários ativos
- MSK Kafka: >1000 usuários ativos
- OpenSearch: >2000 usuários ativos
- Multi-region: >5000 usuários ativos
- ML nodes: >10000 usuários ativos
```

## 🚀 Estratégia Recomendada

### **Abordagem Conservadora**

```yaml
# Mês 1-3: MVP Mínimo
- Custo: R$ 3k/mês (com otimizações)
- Meta: 62 usuários pagantes

# Mês 4-6: MVP Completo
- Custo: R$ 6k/mês
- Meta: 127 usuários pagantes

# Mês 7-12: Growth
- Custo: R$ 9k/mês
- Meta: 179 usuários pagantes

# Ano 2+: Scale
- Custo: R$ 13k/mês
- Meta: 272 usuários pagantes
```

### **ROI por Fase**

```yaml
# MVP (127 usuários × R$ 70):
- Receita: R$ 8.890/mês
- Custo: R$ 6.140/mês
- Lucro: R$ 2.750/mês (45% margem operacional)

# Growth (500 usuários × R$ 70):
- Receita: R$ 35.000/mês
- Custo: R$ 8.640/mês
- Lucro: R$ 26.360/mês (75% margem operacional)

# Scale (1000 usuários × R$ 70):
- Receita: R$ 70.000/mês
- Custo: R$ 13.140/mês
- Lucro: R$ 56.860/mês (81% margem operacional)
```

## 💡 Conclusão

A arquitetura AWS do CareAI é **economicamente viável** com:

- **Breakeven baixo**: 127 usuários (0.03% do mercado brasileiro)
- **Margem alta**: 69% margem bruta, 45-81% margem operacional
- **Escalabilidade**: Custos crescem linearmente, receita exponencialmente
- **Otimização**: 50% de economia possível com Reserved/Spot instances

**Recomendação**: Começar com MVP otimizado (R$ 3k/mês), escalar conforme tração do produto.

---

**Última atualização**: 2024-12-28  
**Baseado em**: Terraform `infra/landing-zone/main.tf`  
**Câmbio usado**: 1 USD = 5.0 BRL
