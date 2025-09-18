# 💳 Guia de Integração Stripe - CareAI

## 🚀 **CONFIGURAÇÃO COMPLETA EM 5 PASSOS**

Guia prático para integrar o CareAI com **Stripe real** e começar a processar pagamentos do **Plano Essential**.

---

## **📋 PRÉ-REQUISITOS**

Antes de começar, você precisa de:

- ✅ **Conta Stripe** (gratuita)
- ✅ **Acesso ao dashboard Stripe**
- ✅ **CareAI rodando** (`make dev-up`)
- ✅ **Domínio** (para webhooks em produção)

---

## **🔧 PASSO 1: CONFIGURAR CONTA STRIPE**

### **1.1 Criar/Acessar Conta:**

```bash
🔗 Acesse: https://dashboard.stripe.com
📝 Crie conta ou faça login
🧪 Inicie em modo TEST (seguro)
```

### **1.2 Ativar Conta:**

```bash
📋 Complete informações da empresa
🏦 Configure dados bancários (para receber pagamentos)
📄 Envie documentos necessários
✅ Aguarde aprovação Stripe
```

---

## **🔑 PASSO 2: OBTER CHAVES DE API**

### **2.1 Acessar Dashboard:**

```bash
🔗 Vá para: https://dashboard.stripe.com/developers/api-keys
```

### **2.2 Copiar 3 Chaves Essenciais:**

| **Chave**           | **Formato**           | **Uso**            |
| ------------------- | --------------------- | ------------------ |
| **Publishable Key** | `pk_test_51ABC123...` | Frontend (público) |
| **Secret Key**      | `sk_test_51ABC123...` | Backend (privado)  |
| **Webhook Secret**  | `whsec_ABC123...`     | Validar webhooks   |

⚠️ **IMPORTANTE**: Use chaves `test` primeiro, depois migre para `live`

---

## **🔗 PASSO 3: CONFIGURAR WEBHOOKS**

### **3.1 Criar Webhook:**

```bash
🔗 Acesse: https://dashboard.stripe.com/developers/webhooks
➕ Clique "Add endpoint"
🌐 URL: https://SEU-DOMINIO.com/api/stripe/webhook
```

### **3.2 Configurar Eventos:**

```bash
✅ checkout.session.completed
✅ customer.subscription.created
✅ customer.subscription.updated
✅ customer.subscription.deleted
✅ invoice.payment_succeeded
✅ invoice.payment_failed
```

### **3.3 Copiar Webhook Secret:**

```bash
🔐 Após criar, copie o "Signing secret"
📝 Formato: whsec_ABC123...
```

---

## **⚙️ PASSO 4: CONFIGURAR CAREAI**

### **4.1 Executar Setup Automático:**

```bash
# No diretório do CareAI
make setup-stripe
```

Este comando:

- ✅ Cria arquivo `.env` a partir do exemplo
- 📝 Orienta onde inserir as chaves
- 🔍 Valida configuração

### **4.2 Editar Arquivo .env:**

```bash
# Abra .env e substitua pelas suas chaves reais:

STRIPE_PUBLISHABLE_KEY=pk_test_SUA_CHAVE_PUBLICA_AQUI
STRIPE_SECRET_KEY=sk_test_SUA_CHAVE_SECRETA_AQUI
STRIPE_WEBHOOK_SECRET=whsec_SEU_WEBHOOK_SECRET_AQUI
```

### **4.3 Reiniciar Sistema:**

```bash
make dev-down
make dev-up
```

---

## **🧪 PASSO 5: TESTAR INTEGRAÇÃO**

### **5.1 Verificar Chaves:**

```bash
make stripe-keys
```

**Saída esperada:**

```
✅ Chaves do Stripe configuradas
🔐 Secret: sk_test_51ABC...
🔓 Public: pk_test_51ABC...
```

### **5.2 Testar Plano Essential:**

```bash
make test-plan-essential
```

**Saída esperada:**

```
⭐ PLANO ESSENTIAL FUNCIONANDO PERFEITAMENTE!
📊 Taxa de sucesso: 100%
```

### **5.3 Testar Integração Completa:**

```bash
make test-stripe
```

### **5.4 Validar Setup Completo:**

```bash
node setup-stripe-integration.js
```

---

## **💰 TESTANDO PAGAMENTO REAL**

### **5.5 Dados de Teste Stripe:**

**💳 Cartões de Teste:**

```bash
✅ Sucesso: 4242 4242 4242 4242
❌ Falha: 4000 0000 0000 0002
🔄 3D Secure: 4000 0000 0000 3220

📅 Data: Qualquer data futura
🔐 CVC: Qualquer 3 dígitos
📮 CEP: Qualquer CEP válido
```

**🇧🇷 PIX de Teste:**

```bash
PIX disponível automaticamente para clientes BR
```

---

## **🌐 COLOCANDO EM PRODUÇÃO**

### **6.1 Migrar para Modo Live:**

```bash
# No Stripe Dashboard
🔄 Toggle: Test mode → Live mode
🔑 Copie chaves LIVE (pk_live_*, sk_live_*)
📝 Atualize .env com chaves live
```

### **6.2 Configurar Domínio Real:**

```bash
# Atualize webhook URL para seu domínio:
https://careai.com/api/stripe/webhook

# Atualize URLs de redirecionamento:
SUCCESS_URL=https://careai.com/success
CANCEL_URL=https://careai.com/pricing
```

### **6.3 Configurar SSL:**

```bash
🔒 Stripe exige HTTPS em produção
📜 Configure certificado SSL
🔍 Teste com: curl -I https://careai.com/api/health
```

---

## **📊 MONITORAMENTO**

### **Dashboard Stripe:**

```bash
💰 Receita: https://dashboard.stripe.com/payments
👥 Clientes: https://dashboard.stripe.com/customers
📊 Assinaturas: https://dashboard.stripe.com/subscriptions
🔗 Webhooks: https://dashboard.stripe.com/developers/webhooks
```

### **Logs CareAI:**

```bash
# Monitorar logs em tempo real
docker logs -f careai-api-gateway-1

# Ver eventos Stripe
grep "Stripe" logs/*.log
```

---

## **🛡️ SEGURANÇA**

### **✅ Checklist de Segurança:**

```bash
🔐 Chaves secret nunca expostas no frontend
🚫 .env adicionado ao .gitignore
🔒 HTTPS obrigatório em produção
🎯 Webhooks com validação de assinatura
📝 Logs não contêm dados sensíveis
🔄 Rotation de chaves programada
```

---

## **❓ SOLUÇÃO DE PROBLEMAS**

### **Erro: "Invalid API Key"**

```bash
🔍 Verifique se chave está correta
🧪 Confirme modo test vs live
🔄 Regenere chave se necessário
```

### **Erro: "Webhook signature invalid"**

```bash
🔐 Verifique STRIPE_WEBHOOK_SECRET
🔗 Confirme URL do webhook
📡 Teste endpoint manualmente
```

### **Erro: "Customer not found"**

```bash
🔍 Sistema cria customers automaticamente
🧪 Teste com dados válidos
📝 Verifique logs do API Gateway
```

### **Erro: Conexão recusada**

```bash
🚀 Execute: make dev-up
⏳ Aguarde containers iniciarem
🔍 Teste: curl localhost:8080/health
```

---

## **🎯 COMANDOS ÚTEIS**

```bash
# Setup inicial
make setup-stripe              # Configurar integração
make stripe-keys               # Verificar chaves

# Testes
make test-plan-essential       # Teste plano único
make test-stripe              # Teste Stripe completo
make test-all                 # Todos os testes

# Desenvolvimento
make dev-up                   # Iniciar sistema
make dev-down                 # Parar sistema
make logs                     # Ver logs

# Produção
make deploy                   # Deploy (se configurado)
make health-check            # Verificar saúde
```

---

## **💡 DICAS DE SUCESSO**

### **🎯 Para Conversão:**

```bash
✅ Trial de 7 dias reduz fricção
💰 Preço R$ 39 competitivo
🎁 Value prop clara (1 agente + Whisper + GPT)
📱 Interface simples (apenas 1 plano)
```

### **🔧 Para Operação:**

```bash
📊 Monitore métricas no Stripe Dashboard
🔔 Configure alertas de falhas
📧 Automatize emails de trial
🔄 Processe webhooks rapidamente
```

### **💼 Para Negócio:**

```bash
📈 Acompanhe MRR (Monthly Recurring Revenue)
👥 Analise churn rate
💎 Otimize funnel de conversão
🎯 A/B teste copy e preços
```

---

## **🎉 RESULTADO FINAL**

Após seguir este guia, você terá:

- ✅ **Integração Stripe funcional** com Plano Essential
- ✅ **Pagamentos automatizados** (cartão + PIX)
- ✅ **Trial de 7 dias** configurado
- ✅ **Webhooks processando** eventos em tempo real
- ✅ **Dashboard completo** para monitoramento
- ✅ **Sistema pronto** para escalar

**🚀 SEU CAREAI ESTÁ PRONTO PARA MONETIZAR!**

---

## **📞 SUPORTE**

Problemas na integração?

1. **Execute diagnóstico**: `node setup-stripe-integration.js`
2. **Verifique logs**: `docker logs careai-api-gateway-1`
3. **Teste endpoints**: `make test-all`
4. **Consulte docs Stripe**: https://stripe.com/docs

**Status após integração**: ✅ **PRODUÇÃO READY**
