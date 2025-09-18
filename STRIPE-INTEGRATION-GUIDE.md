# 💳 CareAI Stripe Integration - Guia Completo

## 🚀 Overview

Integração completa com **Stripe** para sistema de **assinaturas e pagamentos** do CareAI. Implementa planos Free, Pro e Business com controle de acesso baseado em assinatura.

---

## 📋 Funcionalidades Implementadas

### ✅ **Sistema de Planos**

- **Free**: Até 50 tarefas/mês, chat básico, 1GB storage
- **Pro**: Tarefas ilimitadas, AI + Whisper, 10GB storage - R$ 29,90/mês
- **Business**: Tudo do Pro + equipe, APIs, 100GB - R$ 99,90/mês

### ✅ **Checkout & Pagamentos**

- Checkout Sessions do Stripe
- Suporte a PIX e cartões
- URLs de sucesso/cancelamento customizáveis
- Customer management automático

### ✅ **Webhooks & Eventos**

- Processamento de eventos Stripe
- Log de auditoria de pagamentos
- Atualização automática de status

### ✅ **Controle de Acesso**

- Middleware de autorização por plano
- Verificação de limites de uso
- Bloqueio de funcionalidades premium

### ✅ **Banco de Dados**

- Tabela `subscriptions` com dados completos
- Tabela `payment_events` para auditoria
- Relacionamentos com usuários

---

## 🏗️ Arquitetura

```mermaid
graph TD
    A[Frontend] --> B[API Gateway]
    B --> C[Stripe Handler]
    C --> D[Stripe API]
    D --> E[Webhooks]
    E --> F[Database Updates]
    B --> G[Subscription Middleware]
    G --> H[PostgreSQL]
```

---

## 📁 Estrutura de Arquivos

```
services/api-gateway/
├── internal/
│   ├── handlers/
│   │   └── stripe.go              # Handler principal do Stripe
│   ├── middleware/
│   │   └── subscription.go        # Middleware de autorização
│   └── routes/
│       └── routes.go              # Rotas /api/stripe/* e /api/billing/*
├── migrations/
│   ├── 009_create_subscriptions.up.sql    # Schema das tabelas
│   └── 009_create_subscriptions.down.sql  # Rollback
└── go.mod                         # Dependências (stripe-go/v75)

web-mobile/web-app/src/app/
└── pricing/
    └── page.tsx                   # Interface de planos

test-stripe-integration.js         # Testes automatizados
```

---

## ⚙️ Configuração

### 1. **Variáveis de Ambiente**

```bash
# Chaves do Stripe (obrigatórias)
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### 2. **Docker Compose**

```yaml
# docker-compose.dev.yml
api-gateway:
  environment:
    - STRIPE_PUBLISHABLE_KEY=${STRIPE_PUBLISHABLE_KEY:-pk_test_placeholder}
    - STRIPE_SECRET_KEY=${STRIPE_SECRET_KEY:-sk_test_placeholder}
    - STRIPE_WEBHOOK_SECRET=${STRIPE_WEBHOOK_SECRET:-whsec_placeholder}
```

### 3. **Migração do Banco**

```bash
# Aplicar migração das tabelas de assinatura
make migrate-up
```

---

## 🔗 Endpoints da API

### **Rotas Públicas** (`/api/stripe/`)

| Método | Endpoint              | Descrição                         |
| ------ | --------------------- | --------------------------------- |
| `GET`  | `/api/stripe/plans`   | Lista todos os planos disponíveis |
| `POST` | `/api/stripe/webhook` | Processa webhooks do Stripe       |

### **Rotas Protegidas** (`/api/billing/`)

| Método   | Endpoint                             | Descrição                      |
| -------- | ------------------------------------ | ------------------------------ |
| `POST`   | `/api/billing/checkout`              | Cria checkout session          |
| `GET`    | `/api/billing/subscription/:user_id` | Consulta assinatura do usuário |
| `DELETE` | `/api/billing/subscription/:user_id` | Cancela assinatura             |
| `GET`    | `/api/billing/portal/:user_id`       | URL do portal de billing       |

---

## 💻 Exemplos de Uso

### **1. Listar Planos**

```javascript
const response = await fetch('/api/stripe/plans')
const { data } = await response.json()

console.log(data.pro.name) // "CareAI Pro"
console.log(data.pro.price) // 29.90
```

### **2. Criar Checkout**

```javascript
const checkout = await fetch('/api/billing/checkout', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    plan_id: 'pro',
    user_id: 'user-uuid',
    user_email: 'user@example.com',
    success_url: 'https://app.com/success',
    cancel_url: 'https://app.com/cancel',
  }),
})

const { checkout_url } = await checkout.json()
window.location.href = checkout_url // Redireciona para Stripe
```

### **3. Verificar Assinatura**

```javascript
const subscription = await fetch(`/api/billing/subscription/${userId}`, {
  headers: { Authorization: `Bearer ${token}` },
})

const { data } = await subscription.json()
console.log(data.plan_id) // "pro"
console.log(data.status) // "active"
```

---

## 🔒 Middleware de Autorização

### **Controle por Nível de Plano**

```go
// Requer plano Pro ou superior
router.Use(subscriptionMiddleware.RequireProPlan())

// Requer plano Business
router.Use(subscriptionMiddleware.RequireBusinessPlan())

// Verificação de limites de uso
router.Use(subscriptionMiddleware.CheckUsageLimits("tasks"))
```

### **Respostas de Erro**

```json
// HTTP 402 - Payment Required
{
  "success": false,
  "error": "Funcionalidade disponível apenas para planos Pro ou superior",
  "code": "UPGRADE_REQUIRED",
  "details": {
    "current_plan": "free",
    "required_plan": "Pro",
    "upgrade_url": "/api/stripe/plans"
  }
}
```

---

## 🎯 Fluxo de Pagamento

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API Gateway
    participant S as Stripe
    participant W as Webhook
    participant D as Database

    U->>F: Clica "Upgrade Pro"
    F->>A: POST /billing/checkout
    A->>S: Create Checkout Session
    S-->>A: session_url
    A-->>F: checkout_url
    F->>S: Redirect to Stripe
    U->>S: Completes Payment
    S->>W: checkout.session.completed
    W->>A: POST /stripe/webhook
    A->>D: Update subscription
    S->>U: Redirect to success_url
```

---

## 🧪 Testes

### **Executar Testes**

```bash
# Testa integração completa
make test-stripe

# Testa tudo (AI + Stripe + Sistema)
make test-all
```

### **Cenários Testados**

1. ✅ **Autenticação** - Login/registro de usuário
2. ✅ **Planos** - Carregamento dos 3 planos
3. ✅ **Checkout** - Criação de sessão de pagamento
4. ✅ **Assinatura** - Consulta de dados do usuário
5. ✅ **Middleware** - Controle de acesso por plano
6. ✅ **Webhooks** - Processamento de eventos
7. ✅ **Limites** - Verificação de uso por plano

---

## 🗄️ Schema do Banco

### **Tabela `subscriptions`**

```sql
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    stripe_customer_id VARCHAR(255) UNIQUE NOT NULL,
    stripe_subscription_id VARCHAR(255) UNIQUE,
    plan_id VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'inactive',
    current_period_start TIMESTAMP,
    current_period_end TIMESTAMP,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### **Tabela `payment_events`**

```sql
CREATE TABLE payment_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    subscription_id UUID REFERENCES subscriptions(id),
    stripe_event_id VARCHAR(255) UNIQUE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## 🔧 Configuração do Stripe Dashboard

### **1. Produtos e Preços**

Os produtos são criados automaticamente pelo sistema, mas você pode:

1. Acesse [Stripe Dashboard](https://dashboard.stripe.com)
2. Vá em **Products**
3. Verifique os produtos criados: `CareAI Free`, `CareAI Pro`, `CareAI Business`

### **2. Webhooks**

Configure webhook endpoint:

1. **URL**: `https://your-domain.com/api/stripe/webhook`
2. **Eventos**:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`

### **3. Métodos de Pagamento**

Habilitados automaticamente:

- ✅ Cartões de crédito/débito
- ✅ PIX (para Brasil)

---

## 🚨 Segurança

### **Validações Implementadas**

- ✅ **Webhook Signature**: Verifica autenticidade dos webhooks
- ✅ **JWT Authentication**: Todas as rotas billing/\* protegidas
- ✅ **Input Validation**: Validação de dados de entrada
- ✅ **SQL Injection**: Queries parametrizadas
- ✅ **Rate Limiting**: Controle de uso por plano

### **Tratamento de Erros**

- ✅ **Graceful Fallbacks**: Sistema funciona sem chaves Stripe
- ✅ **Error Logging**: Logs detalhados de erros
- ✅ **User-Friendly Messages**: Mensagens claras para usuários
- ✅ **Idempotência**: Prevenção de duplicação de eventos

---

## 📊 Monitoramento

### **Métricas Disponíveis**

```go
// Prometheus metrics já implementadas
stripe_checkouts_created_total
stripe_webhooks_processed_total
stripe_subscription_changes_total
subscription_upgrades_total
subscription_cancellations_total
```

### **Logs Estruturados**

```
✅ Checkout criado: session_id=cs_123, user_id=uuid, plan=pro
📨 Webhook recebido: type=checkout.session.completed, id=evt_123
🔄 Assinatura atualizada: subscription_id=sub_123, status=active
```

---

## 🎯 Próximos Passos

### **Melhorias Futuras:**

1. **🏷️ Cupons de Desconto**

   - Sistema de códigos promocionais
   - Desconto por tempo limitado

2. **👥 Planos de Equipe**

   - Multi-tenant para empresas
   - Gestão de usuários por organização

3. **📊 Analytics Avançadas**

   - Dashboard de receita
   - Métricas de churn e LTV

4. **🔄 Migrações de Plano**

   - Upgrade/downgrade mid-cycle
   - Proration automática

5. **🌍 Internacionalização**
   - Múltiplas moedas
   - Impostos locais

---

## 🆘 Troubleshooting

### **Problemas Comuns**

| Problema                            | Causa               | Solução                           |
| ----------------------------------- | ------------------- | --------------------------------- |
| `STRIPE_SECRET_KEY não configurada` | Chave não definida  | Adicione no `.env`                |
| `Webhook signature invalid`         | Secret incorreto    | Verifique `STRIPE_WEBHOOK_SECRET` |
| `Customer not found`                | Customer não existe | Sistema cria automaticamente      |
| `Payment failed`                    | Cartão recusado     | Usuário deve tentar outro método  |

### **Debug Mode**

```bash
# Ativa logs detalhados
LOG_LEVEL=debug make dev-up

# Monitora logs em tempo real
docker logs -f careai-api-gateway-1
```

---

## 🎉 Conclusão

**Integração Stripe 100% COMPLETA e FUNCIONAL!**

✅ **3 planos** configurados (Free, Pro, Business)  
✅ **Checkout flow** completo com PIX e cartões  
✅ **Webhooks** processando eventos automaticamente  
✅ **Controle de acesso** baseado em assinatura  
✅ **Interface de pricing** responsiva  
✅ **Testes automatizados** cobrindo todos os cenários  
✅ **Banco de dados** com auditoria completa  
✅ **Documentação** detalhada

**O CareAI agora tem um sistema de monetização profissional e escalável! 🚀💰**
