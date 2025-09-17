# CareAI - Runbook de Resposta a Incidentes

## 🚨 Procedimentos de Emergência

### Contatos de Emergência

| Função               | Nome | Telefone          | Email              | Slack     |
| -------------------- | ---- | ----------------- | ------------------ | --------- |
| **On-Call Engineer** | TBD  | +55 11 9xxxx-xxxx | oncall@careai.com  | @oncall   |
| **Tech Lead**        | TBD  | +55 11 9xxxx-xxxx | tech@careai.com    | @techlead |
| **Product Owner**    | TBD  | +55 11 9xxxx-xxxx | product@careai.com | @po       |
| **CEO**              | TBD  | +55 11 9xxxx-xxxx | ceo@careai.com     | @ceo      |

### Canais de Comunicação

- **#incidents** - Canal principal para incidentes
- **#status-page** - Atualizações para usuários
- **#leadership** - Escalação para liderança

---

## 📊 Classificação de Severidade

### P0 - Crítico (< 15 min)

- **Impacto**: Sistema completamente indisponível
- **Exemplos**:
  - API gateway down
  - Database corruption
  - Security breach
- **Resposta**: Imediata
- **Comunicação**: CEO + Leadership + Status page

### P1 - Alto (< 1 hora)

- **Impacto**: Funcionalidade core degradada
- **Exemplos**:
  - Chat não funcionando
  - Finance engine com falhas
  - Login intermitente
- **Resposta**: 15 minutos
- **Comunicação**: Tech Lead + Status page

### P2 - Médio (< 4 horas)

- **Impacto**: Funcionalidade secundária afetada
- **Exemplos**:
  - Notifications atrasadas
  - Dashboard lento
  - Analytics indisponível
- **Resposta**: 1 hora
- **Comunicação**: Internal teams

### P3 - Baixo (< 24 horas)

- **Impacto**: Problemas menores
- **Exemplos**:
  - UI bugs
  - Logs com errors
  - Performance degradada
- **Resposta**: Best effort
- **Comunicação**: Internal tracking

---

## 🔥 Playbooks por Cenário

### 1. API Gateway Down (P0)

#### **Sintomas**

- Health checks falhando
- 5xx errors > 50%
- Zero traffic nos serviços

#### **Investigação Inicial (< 5 min)**

```bash
# 1. Verificar status dos pods
kubectl get pods -n careai-prod

# 2. Verificar logs recentes
kubectl logs -l app=api-gateway -n careai-prod --tail=100

# 3. Verificar métricas
curl -s "http://prometheus.careai.com/api/v1/query?query=up{job=\"api-gateway\"}"
```

#### **Ações Imediatas**

1. **Restart rápido**:

   ```bash
   kubectl rollout restart deployment/api-gateway -n careai-prod
   ```

2. **Ativar fallback** (se disponível):

   ```bash
   # Redirecionar tráfego para cluster secundário
   aws route53 change-resource-record-sets --hosted-zone-id Z123 --change-batch file://failover.json
   ```

3. **Comunicar no Slack**:
   ```
   🚨 INCIDENT P0: API Gateway down
   Impact: Complete service outage
   ETA: Investigating, ~15min
   War room: #incidents
   ```

#### **Escalação (> 15 min)**

- Notify CEO e Leadership
- Ativar status page
- Considerar rollback completo

### 2. Database Performance Issues (P1)

#### **Sintomas**

- Query latency > 5s
- Connection pool exhausted
- High CPU/Memory no RDS

#### **Investigação**

```sql
-- Top queries lentas
SELECT query, mean_time, calls
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Conexões ativas
SELECT count(*), state
FROM pg_stat_activity
GROUP BY state;

-- Locks ativos
SELECT * FROM pg_locks WHERE NOT granted;
```

#### **Ações**

1. **Escalar read replicas**:

   ```bash
   aws rds modify-db-cluster --db-cluster-identifier careai-prod \
     --apply-immediately --scaling-configuration MinCapacity=4,MaxCapacity=64
   ```

2. **Kill queries problemáticas**:
   ```sql
   SELECT pg_terminate_backend(pid)
   FROM pg_stat_activity
   WHERE state = 'active' AND query_start < NOW() - INTERVAL '5 minutes';
   ```

### 3. Chat Service Degraded (P1)

#### **Sintomas**

- WebSocket connections dropping
- Message delivery failures
- High memory usage

#### **Investigação**

```bash
# Verificar conexões WebSocket
kubectl exec -it chat-gateway-xxx -n careai-prod -- netstat -an | grep :4000

# Verificar memory usage
kubectl top pods -n careai-prod | grep chat

# Logs específicos de WebSocket
kubectl logs -f chat-gateway-xxx -n careai-prod | grep -i websocket
```

#### **Ações**

1. **Scale horizontal**:

   ```bash
   kubectl scale deployment chat-gateway --replicas=6 -n careai-prod
   ```

2. **Restart rolling**:
   ```bash
   kubectl rollout restart deployment/chat-gateway -n careai-prod
   ```

### 4. Finance Engine Errors (P1)

#### **Sintomas**

- Open Finance sync failures
- Transaction categorization errors
- ML model returning 500s

#### **Investigação**

```bash
# Verificar logs do ML service
kubectl logs -l app=nlu-pipeline -n careai-prod --tail=200 | grep ERROR

# Verificar filas do Kafka
kubectl exec -it kafka-0 -n careai-prod -- kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 --describe --group finance-engine

# Verificar DynamoDB throttling
aws cloudwatch get-metric-statistics \
  --namespace AWS/DynamoDB \
  --metric-name UserErrors \
  --dimensions Name=TableName,Value=financial-transactions \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-01T01:00:00Z \
  --period 300 \
  --statistics Sum
```

#### **Ações**

1. **Reiniciar consumers Kafka**:

   ```bash
   kubectl rollout restart deployment/finance-engine -n careai-prod
   ```

2. **Escalar DynamoDB** (se throttling):
   ```bash
   aws dynamodb update-table \
     --table-name financial-transactions \
     --provisioned-throughput ReadCapacityUnits=1000,WriteCapacityUnits=1000
   ```

---

## 🔧 Ferramentas de Diagnóstico

### Dashboards Essenciais

- **System Overview**: https://grafana.careai.com/d/system
- **Application Metrics**: https://grafana.careai.com/d/app
- **Infrastructure**: https://grafana.careai.com/d/infra
- **Business Metrics**: https://grafana.careai.com/d/business

### Comandos Úteis

#### **Kubernetes**

```bash
# Pods com problemas
kubectl get pods --all-namespaces --field-selector=status.phase!=Running

# Events recentes
kubectl get events --sort-by=.metadata.creationTimestamp

# Logs de um deployment
kubectl logs -f deployment/chat-gateway -n careai-prod

# Port forward para debug local
kubectl port-forward svc/chat-gateway 4000:4000 -n careai-prod
```

#### **Database**

```bash
# Conectar no RDS
psql -h aurora-cluster.us-east-1.rds.amazonaws.com -U careai_admin -d careai_prod

# Backup de emergência
pg_dump -h aurora-cluster.us-east-1.rds.amazonaws.com \
  -U careai_admin careai_prod > emergency_backup_$(date +%Y%m%d_%H%M%S).sql
```

#### **AWS**

```bash
# Status dos serviços AWS
aws health describe-events --filter services=EC2,RDS,DYNAMODB

# Métricas do ALB
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApplicationELB \
  --metric-name TargetResponseTime \
  --dimensions Name=LoadBalancer,Value=app/careai-prod-alb/xxx \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-01T01:00:00Z \
  --period 300 \
  --statistics Average,Maximum
```

---

## 📋 Checklist de Resposta

### Durante o Incidente

- [ ] Classificar severidade (P0/P1/P2/P3)
- [ ] Abrir war room no Slack (#incidents)
- [ ] Notificar stakeholders apropriados
- [ ] Atualizar status page (se P0/P1)
- [ ] Investigar causa raiz
- [ ] Implementar fix temporário
- [ ] Verificar se fix resolve o problema
- [ ] Comunicar resolução

### Pós-Incidente (< 24h)

- [ ] Escrever timeline detalhado
- [ ] Conduzir blameless postmortem
- [ ] Identificar action items para prevenção
- [ ] Atualizar runbooks e alertas
- [ ] Compartilhar learnings com o time

---

## 📝 Template de War Room

```
🚨 INCIDENT #2024-001
Severity: P1
Started: 2024-01-15 14:30 UTC
Status: INVESTIGATING

Impact:
- Chat service responding slowly
- ~1000 users affected
- Financial transactions delayed

Actions Taken:
14:30 - Incident declared
14:32 - Scaled chat-gateway replicas 3→6
14:35 - Investigating database performance

Current Owner: @oncall-engineer
Next Update: 15:00 UTC

Zoom: https://zoom.us/j/incident-room
```

---

## 🔄 Disaster Recovery

### RTO/RPO Targets

- **P0 Services**: RTO 15min, RPO 5min
- **P1 Services**: RTO 1h, RPO 15min
- **P2 Services**: RTO 4h, RPO 1h

### Backup Procedures

```bash
# Database backup (diário)
aws rds create-db-cluster-snapshot \
  --db-cluster-identifier careai-prod \
  --db-cluster-snapshot-identifier careai-prod-$(date +%Y%m%d)

# DynamoDB backup (contínuo)
aws dynamodb create-backup \
  --table-name financial-transactions \
  --backup-name transactions-$(date +%Y%m%d)
```

### Failover Procedures

1. **DNS Failover**: Route53 health checks automáticos
2. **Database Failover**: Aurora Global com crossover manual
3. **Application Failover**: Blue/Green deployment via ArgoCD

---

**⚡ Lembre-se: Na dúvida, escale. É melhor resolver rápido do que investigar por horas.**
