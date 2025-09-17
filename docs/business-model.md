# CareAI - Modelo de Negócio e Unit Economics

**Status:** Aprovado  
**Data:** 2024-12-28  
**Responsável:** Product & Business Strategy

## 🎯 Visão Geral

O CareAI é um **SaaS premium B2C** que combina assistência pessoal com IA, gestão de produtividade e Open Finance, focado no mercado brasileiro de profissionais e empreendedores.

## 💰 Modelo de Receita

### **Estratégia de Pricing**

```yaml
# Tiers de Assinatura (estimativa baseada no mercado):
Básico: R$ 39/mês
  - Chat básico + tarefas
  - Até 1000 mensagens/mês
  - Backup em nuvem

Pro: R$ 69/mês (tier principal)
  - + Open Finance (3 contas)
  - + Analytics avançado
  - + Unlimited mensagens
  - + API básica

Business: R$ 129/mês
  - + Features empresariais
  - + White-label parcial
  - + Integrações premium
  - + Suporte prioritário

Enterprise: R$ 299/mês
  - + Multi-usuários (5 seats)
  - + APIs avançadas
  - + Compliance total
  - + Suporte dedicado
```

### **Benchmarks de Mercado**

| Concorrente  | Preço          | Features                 | Posicionamento           |
| ------------ | -------------- | ------------------------ | ------------------------ |
| Notion       | R$ 40/mês      | Produtividade            | Similar básico           |
| ChatGPT Plus | R$ 100/mês     | IA                       | Só conversa              |
| Zapier       | R$ 100-300/mês | Automação                | Business                 |
| Monday.com   | R$ 40-80/mês   | Gestão                   | Empresarial              |
| **CareAI**   | **R$ 69/mês**  | **All-in-one + Finance** | **Premium diferenciado** |

## 📊 Unit Economics Detalhados

### **Custos por Usuário/Mês (Nova Arquitetura SST + Fargate)**

```yaml
# Infraestrutura (baseada em 1000 usuários):
- AWS Fargate + RDS Serverless: R$ 3.5/usuário (36% redução)
- OpenAI tokens: R$ 12/usuário (estimativa conservadora)
- Processamento pagamentos: R$ 3.5/usuário (5%)
- Custos variáveis total: R$ 19/usuário (economia de R$ 2/usuário)

# Receita (tier médio Pro):
- Receita bruta: R$ 69/usuário
- Margem bruta: R$ 48/usuário (69.6%)
```

### **Breakeven Analysis (Atualizado)**

```yaml
# Custos por fase:
MVP (Protótipo local):
  - Infraestrutura: R$ 1.500/mês (Docker local + serviços básicos)
  - Ferramentas e domínios: R$ 500/mês
  - Total: R$ 2.000/mês
  - Breakeven: 50 usuários pagantes

Growth (AWS básico):
  - Infraestrutura AWS: R$ 5.000/mês
  - Ferramentas e serviços: R$ 1.000/mês
  - Total: R$ 6.000/mês
  - Breakeven: 125 usuários pagantes

Scale (Multi-região):
  - Infraestrutura completa: R$ 8.000/mês
  - Compliance e ferramentas: R$ 1.000/mês
  - Total: R$ 9.000/mês
  - Breakeven: 190 usuários pagantes
```

### **Projeções de Crescimento**

```yaml
# Cenário Conservador:
Mês 3: 50 usuários × R$ 69 = R$ 3.5k MRR
Mês 6: 150 usuários × R$ 69 = R$ 10.4k MRR (breakeven!)
Mês 12: 500 usuários × R$ 69 = R$ 34.5k MRR
Ano 2: 1.500 usuários × R$ 69 = R$ 103.5k MRR

# Cenário Otimista:
Mês 6: 300 usuários = R$ 20.7k MRR
Mês 12: 1.000 usuários = R$ 69k MRR
Ano 2: 3.000 usuários = R$ 207k MRR
Ano 3: 8.000 usuários = R$ 552k MRR
```

## 🎯 Estratégia Go-to-Market

### **Mercado Alvo**

```yaml
# Mercado Total Brasileiro:
- Profissionais de tecnologia: ~800k
- Empreendedores/freelancers: ~1.2M
- Profissionais liberais: ~2M
- Total TAM: ~4M profissionais

# Segmentação primária:
- Tech workers (25-40 anos): 300k
- Startuppers/founders: 50k
- Consultores/coaches: 100k
- Total SAM: 450k profissionais

# Penetração necessária:
- Para 1000 usuários: 0.22% do SAM
- Para 5000 usuários: 1.1% do SAM
- Metas muito realistas!
```

### **Customer Acquisition**

```yaml
# Estratégias de aquisição:
1. Product-led growth (freemium)
2. Content marketing (produtividade + finance)
3. LinkedIn Ads (profissionais)
4. Partnerships (fintechs, contadores)
5. Influencer marketing (tech/business)

# Métricas alvo:
- CAC: R$ 180/cliente
- LTV: R$ 1.380 (20 meses retention)
- LTV/CAC: 7.7x (excelente)
- Payback: 2.6 meses
```

## 🚀 Estratégia de Escalabilidade

### **Justificativa da Arquitetura Premium**

```yaml
# Por que começar "grande":
1. Solo founder: Tempo > Dinheiro
2. Premium positioning: Clientes esperam uptime
3. Open Finance: Compliance obrigatório
4. Viral potential: Não quebrar se explodir
5. Margem alta: Suporta custo inicial

# Economics fazem sentido:
- Breakeven: 125 usuários (viável)
- Margem: 70% (sustentável)
- Payback: 2.6 meses (rápido)
```

### **Fases de Scaling**

```yaml
# Fase 1: MVP (0-500 usuários)
- Custo: R$ 6k/mês
- Features: Core + Chat + Tasks
- Foco: Product-market fit

# Fase 2: Growth (500-2000 usuários)
- Custo: R$ 9k/mês
- +Kafka, +Observabilidade
- Foco: Retention + expansion

# Fase 3: Scale (2000+ usuários)
- Custo: R$ 13k/mês
- +OpenSearch, +Multi-region
- Foco: Market leadership
```

## 📈 KPIs e Métricas

### **Product Metrics**

```yaml
# Engagement:
- DAU/MAU ratio: >30%
- Messages per user/day: >5
- Session duration: >15min
- Feature adoption: >60%

# Revenue:
- MRR growth: >15%/mês
- Churn rate: <5%/mês
- Revenue per user: R$ 69/mês
- Gross margin: >65%
```

### **Acquisition Metrics**

```yaml
# Funnel:
- Visitors → Signups: >3%
- Signups → Trial: >80%
- Trial → Paid: >15%
- Overall conversion: >0.4%

# Economics:
- CAC: <R$ 200
- LTV: >R$ 1200
- Payback: <3 meses
- LTV/CAC: >6x
```

## 🎯 Conclusão

O modelo de negócio do CareAI é **economicamente viável** e **estrategicamente sólido**:

- **Breakeven baixo**: 125 usuários pagantes
- **Margem alta**: 70% margem bruta
- **Mercado grande**: 450k profissionais no SAM
- **Diferenciação forte**: Open Finance + IA no Brasil
- **Arquitetura justificada**: Premium positioning sustenta custos

A estratégia de "começar escalável" faz sentido considerando:

1. Solo founder (tempo limitado)
2. Margem alta (sustenta custo inicial)
3. Breakeven viável (125 usuários)
4. Potencial viral (não quebrar se explodir)

---

**Próxima Revisão:** Trimestral baseada em métricas reais  
**Responsável:** Product & Growth team
