# ADR-0002: Estratégia de Dados e Storage

**Status:** Aprovado  
**Data:** 2024-01-15  
**Decisores:** Data Engineering, Security, Architecture

## Contexto

A plataforma CareAI precisa de uma estratégia robusta para dados que atenda:

- **Dados Transacionais**: Usuários, tarefas, configurações (ACID)
- **Dados Financeiros**: Transações Open Finance (compliance, auditoria)
- **Dados de Comportamento**: Events, analytics, ML features
- **Dados de AI**: Conversas, embeddings, RAG knowledge base
- **Requisitos**: LGPD compliance, backup/recovery, escalabilidade global

## Decisão

### Estratégia Polyglot Persistence

Adotaremos diferentes tecnologias de storage otimizadas para cada caso de uso:

#### **1. PostgreSQL (RDS Aurora Global)**

**Uso**: Dados transacionais críticos

- Users, authentication tokens
- Tasks, notes, categories
- Configuration, preferences
- Financial account metadata

**Rationale**:

- ACID garantido para consistência
- Aurora Global para DR cross-region
- Point-in-time recovery
- Encryption nativo (KMS)

#### **2. DynamoDB**

**Uso**: Dados de alta frequência e escala

- Financial transactions (partition by user_id)
- Chat message history
- User sessions e device tokens
- Event sourcing logs

**Rationale**:

- Auto-scaling sem downtime
- Single-digit millisecond latency
- DynamoDB Streams para real-time processing
- Global Tables para replicação

#### **3. Redis (ElastiCache)**

**Uso**: Cache e dados temporários

- Session cache (JWT, user context)
- Chat connection states
- Rate limiting counters
- Real-time feature flags

**Rationale**:

- Sub-millisecond latency
- Pub/Sub para notifications
- Cluster mode para HA
- Memory optimization

#### **4. OpenSearch**

**Uso**: Busca e analytics

- Full-text search em tasks/notes
- Vector embeddings (RAG)
- Log aggregation e search
- Analytics dashboards

**Rationale**:

- Vector similarity search nativo
- Real-time indexing
- Kibana dashboards
- Multi-tenant isolation

#### **5. S3 + Glue + Athena**

**Uso**: Data Lake e analytics

- Raw events (JSON, Parquet)
- ML training datasets
- Compliance audit logs
- Data archival (lifecycle policies)

**Rationale**:

- Infinita escalabilidade
- Cost-effective storage classes
- Serverless analytics (Athena)
- Integration com SageMaker

## Padrões de Dados

### **1. Data Modeling**

```sql
-- PostgreSQL Schema Example
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    encrypted_name TEXT, -- PGCRYPTO
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    title TEXT NOT NULL,
    status task_status DEFAULT 'pending',
    due_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

```json
// DynamoDB Schema Example
{
  "TableName": "financial_transactions",
  "PartitionKey": "user_id",
  "SortKey": "transaction_date#transaction_id",
  "Attributes": {
    "amount": "Number",
    "description": "String",
    "category": "String",
    "bank_account": "String",
    "encrypted_details": "Binary" // KMS encrypted
  },
  "TTL": "expires_at" // 7 years retention
}
```

### **2. Data Encryption**

#### **At-Rest**

- PostgreSQL: Transparent encryption (RDS)
- DynamoDB: Customer-managed KMS keys
- S3: SSE-S3 default, SSE-KMS para PII
- Application-level: PII columns (pgcrypto)

#### **In-Transit**

- TLS 1.3 para todas as conexões
- VPC Endpoints para AWS services
- mTLS para service-to-service (Istio)

### **3. Data Retention & Lifecycle**

| Data Type        | Retention | Storage Class         | Compliance    |
| ---------------- | --------- | --------------------- | ------------- |
| Transactions     | 7 anos    | S3 Glacier após 1 ano | Banco Central |
| Chat History     | 2 anos    | DynamoDB → S3 IA      | LGPD          |
| Audit Logs       | 5 anos    | S3 Glacier            | SOC2          |
| Analytics Events | 1 ano     | S3 Standard → IA      | Business      |

### **4. Backup Strategy**

#### **PostgreSQL Aurora**

- Continuous backup habilitado (35 dias)
- Cross-region backup replica
- Point-in-time recovery (5 min RPO)

#### **DynamoDB**

- Point-in-time recovery (35 dias)
- On-demand backup antes deploys
- Cross-region replication (Global Tables)

#### **S3**

- Cross-region replication
- Versioning habilitado
- MFA Delete para objetos críticos

## Data Access Patterns

### **1. Read Patterns**

```go
// High-frequency: Redis cache-aside
func GetUserProfile(userID string) (*User, error) {
    // 1. Try cache first
    if cached := redis.Get("user:" + userID); cached != nil {
        return deserialize(cached), nil
    }

    // 2. Fallback to PostgreSQL
    user := postgres.FindUser(userID)

    // 3. Warm cache (TTL 1h)
    redis.Set("user:" + userID, serialize(user), time.Hour)
    return user, nil
}
```

### **2. Write Patterns**

```go
// Financial transaction: Event Sourcing
func RecordTransaction(tx Transaction) error {
    // 1. Write to DynamoDB (source of truth)
    err := dynamodb.PutItem(tx)
    if err != nil {
        return err
    }

    // 2. Async publish event
    kafka.Publish("financial.transaction.created", tx)

    // 3. Invalidate cache
    redis.Del("user_balance:" + tx.UserID)
    return nil
}
```

### **3. Analytics Pipeline**

```yaml
# Kinesis Data Firehose → S3 → Glue → Athena
Events:
  - Source: Application logs (JSON)
  - Buffer: 128MB or 60 seconds
  - Transform: Glue ETL (partition by date)
  - Query: Athena (serverless SQL)
  - Visualize: QuickSight dashboards
```

## Data Governance

### **1. LGPD Compliance**

#### **Data Subject Rights**

- **Access**: API endpoint + automated export
- **Deletion**: Cascade delete + audit trail
- **Portability**: JSON export via user portal
- **Rectification**: Versioned updates

#### **Implementation**

```go
// Data deletion workflow
func DeleteUserData(userID string) error {
    tx := postgres.Begin()
    defer tx.Rollback()

    // 1. Soft delete in PostgreSQL
    tx.Exec("UPDATE users SET deleted_at = NOW() WHERE id = ?", userID)

    // 2. Queue DynamoDB cleanup
    sqs.SendMessage("data-deletion-queue", DeleteRequest{
        UserID: userID,
        Tables: []string{"transactions", "chat_history"},
    })

    // 3. Audit log
    audit.Log("USER_DATA_DELETED", userID, time.Now())

    tx.Commit()
    return nil
}
```

### **2. Data Quality & Monitoring**

#### **Metrics**

- Data freshness: Max lag entre source → analytics
- Data completeness: % records com campos obrigatórios
- Data accuracy: Validation rules compliance
- Schema evolution: Breaking changes detection

#### **Alerting**

```yaml
# Prometheus alerts
groups:
  - name: data_quality
    rules:
      - alert: DataLag
        expr: data_pipeline_lag_minutes > 30
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: 'Data pipeline lag detected'

      - alert: SchemaViolation
        expr: increase(schema_validation_errors[5m]) > 10
        labels:
          severity: critical
```

## Migration Strategy

### **Phase 1 (MVP)**: Single-region, basic setup

- PostgreSQL RDS Multi-AZ
- DynamoDB with on-demand billing
- Redis single-node
- S3 standard storage

### **Phase 2 (Growth)**: Optimization e redundancy

- Aurora Global Database
- DynamoDB Global Tables
- ElastiCache cluster mode
- S3 Intelligent Tiering

### **Phase 3 (Global)**: Multi-region active-active

- Cross-region read replicas
- Data residency compliance
- Edge caching (CloudFront)
- Regional data processing

---

## Anexos

### Database Connection Strings

```bash
# Development
DB_HOST=localhost:5432
REDIS_URL=redis://localhost:6379
DYNAMODB_ENDPOINT=http://localhost:8000

# Production
DB_HOST=aurora-cluster.us-east-1.rds.amazonaws.com:5432
REDIS_URL=cluster.redis.cache.amazonaws.com:6379
DYNAMODB_REGION=us-east-1
```

### Cost Projection

| Component  | MVP          | Growth        | Global        |
| ---------- | ------------ | ------------- | ------------- |
| PostgreSQL | $200/mês     | $800/mês      | $2000/mês     |
| DynamoDB   | $100/mês     | $500/mês      | $1500/mês     |
| Redis      | $50/mês      | $200/mês      | $600/mês      |
| S3 + Glue  | $50/mês      | $300/mês      | $800/mês      |
| **Total**  | **$400/mês** | **$1800/mês** | **$4900/mês** |

---

**Próxima Revisão:** Q3 2024 (pós-Growth phase)  
**Relacionados:** ADR-0001 (Architecture), ADR-0003 (Security), ADR-0004 (ML Pipeline)
