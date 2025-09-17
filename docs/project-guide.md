# CareAI – Guia Completo do Projeto (Visão BigTech)

> **Objetivo:** Fornecer um roteiro exaustivo – do zero ao scale‑up global – cobrindo arquitetura, processos, equipes, segurança, custos e boas‑práticas para o desenvolvimento, implantação e operação do CareAI.

---

## Índice

1. [Visão Geral do Produto](#1-visão-geral-do-produto)
2. [Fases do Projeto e Marcos](#2-fases-do-projeto-e-marcos)
3. [Organização & Governança](#3-organização--governança)
4. [Estratégia de Conta & Networking AWS](#4-estratégia-de-conta--networking-aws)
5. [Arquitetura Lógica](#5-arquitetura-lógica)
6. [Arquitetura Física](#6-arquitetura-física-aws--kubernetes)
7. [Linguagens, Frameworks & Padrões](#7-linguagens-frameworks--padrões-de-código)
8. [Processo de Desenvolvimento](#8-processo-de-desenvolvimento)
9. [CI/CD](#9-cicd-detalhado)
10. [Observabilidade](#10-observabilidade-completa)
11. [Segurança & Compliance](#11-segurança-end‑to‑end--compliance)
12. [Dados, AI & ML](#12-dados-ai--machine-learning)
13. [Gestão de Custos](#13-gestão-de-custos--otimização)
14. [Operações & SRE](#14-operações--sre)
15. [Cronograma](#15-cronograma-de-execução-sugerido)
16. [Apêndices](#16-apêndices)

---

## 1. Visão Geral do Produto

- **Nome:** CareAI
- **Proposta de Valor:** Agente digital proativo que ajuda pessoas a gerenciarem tarefas, metas, notas, agenda e finanças por chat de texto/voz, integrado a Open Finance.
- **Mercado‑alvo:** Profissionais multitarefa, empreendedores e empresas que buscam produtividade.
- **Requisitos Principais:**

  - Chat inteligente (voz + texto)
  - Gerenciamento completo de rotinas, metas, tarefas
  - Integração Open Finance com categorização automática
  - Dashboards analíticos
  - Apps mobile (iOS/Android) & web PWA
  - Escalabilidade para milhões de usuários
  - Conformidade LGPD/GDPR

---

## 2. Fases do Projeto e Marcos

| Fase       | Escopo                             | KPIs                                        | Custo/Mês | Breakeven    |
| ---------- | ---------------------------------- | ------------------------------------------- | --------- | ------------ |
| **MVP**    | Core features, 500 usuários ativos | P95 latência < 150ms, 125 usuários pagantes | R$ 6k     | 125 usuários |
| **Growth** | Finance Engine, 2k usuários ativos | Uptime 99.9%, 190 usuários pagantes         | R$ 9k     | 190 usuários |
| **Scale**  | Multi‑região, 5k+ usuários         | Uptime 99.95%, 270 usuários pagantes        | R$ 13k    | 270 usuários |

### **Justificativa Econômica**

- **Margem alta:** 70% permite custo inicial elevado
- **Solo founder:** Tempo > Dinheiro (evitar refatoração)
- **Premium positioning:** Clientes esperam reliability
- **Breakeven viável:** 125-270 usuários (0.03% do mercado)

Milestone‑gates regidos por OKRs trimestrais e revisões de arquitetura.

---

## 3. Organização & Governança

- **Times "2‑pizza" (8±2 devs):**

  - **Core Experience:** Front‑end web/mobile + BFF
  - **Chat & Voice:** Go services, NLU pipeline
  - **Finance:** Kotlin microservices + ML
  - **Platform & SRE:** Infra, observabilidade, IaC

- **Modelo DORA/Accelerate:** trunk‑based, four key metrics.
- **Ritos:** PI‑Planning (SAFe‑lite), RFCs por mudança arquitetural.

---

## 4. Estratégia de Conta & Networking AWS

1. **Landing Zone multi‑conta** (AWS Control Tower)

   - **Org Units:** sandbox, dev, staging, prod, shared‑services, log‑archive, security.

2. **VPC‑per‑ambiente** (CIDR /16) + sub‑redes públicas/privadas por AZ.
3. **Transit Gateway** conectando VPCs + VPN para escritórios.
4. **Service Endpoints** (S3, DynamoDB) privados; recursos expostos apenas via ALB interno.
5. **AWS IAM Identity Center** + SSO com MFA obrigatória.

---

## 5. Arquitetura Lógica

### 5.1 Domínios & Microserviços

| Domínio        | Descrição                    | Tecnologia‑core             |
| -------------- | ---------------------------- | --------------------------- |
| Identity       | AuthN, AuthZ, quotas         | AWS Cognito, Go, PostgreSQL |
| Chat Gateway   | WebSocket ↔ NLU              | Go, gRPC, Redis             |
| NLU Pipeline   | Intent parsing, RAG          | Python, FastAPI, LangChain  |
| Tasks & Notes  | CRUD + reminders             | Go, PostgreSQL              |
| Finance Engine | Ingest OF, ML categorization | Kotlin, Spring Boot, Kafka  |
| Analytics Lake | Events → insights            | Kinesis → S3 → Glue         |
| Notification   | Push/Email/SMS               | Node.js, SNS/SES            |
| Billing        | Assinaturas, limites tokens  | Node.js, Stripe / Asaas     |

Comunicação assíncrona via Kafka, síncrona via gRPC. Contratos versionados em repo `careai‑proto`.

### 5.2 Padrão de Observabilidade

- Correlation‑ID (UUID‑v7) propagado por gRPC/HTTP headers.
- Prometheus metrics, OpenTelemetry traces, Fluent Bit logs (JSON).

---

## 6. Arquitetura Física (AWS + SST + Fargate)

```
[ Route 53 → CloudFront (WAF+Shield) ]
        ↓
  [ AWS Global Accelerator ]
        ↓
  ┌─────────────────────────────────────────────────┐
  │  API Gateway + ALB → ECS Fargate Services       │
  │   ◇ Chat Service (Go + WebSocket)               │
  │   ◇ Tasks API (Go + gRPC)                       │
  │   ◇ NLU Pipeline (Python + FastAPI)             │
  │   ◇ Auth Service (Go + JWT)                     │
  │   ◇ Finance Engine (Kotlin + Spring)            │
  └─────────────────────────────────────────────────┘
        ↓
  RDS Aurora Serverless v2 (PostgreSQL)
        ↓
  ElastiCache Serverless (Redis) + OpenSearch Serverless
        ↓
  Lambda Functions (Notifications, Jobs, Analytics)
        ↓
  S3 + CloudWatch + X-Ray (Observability)
```

- **Fargate:** Serverless containers, pay-per-use scaling
- **Auto-scaling:** Native ECS scaling, no cluster management
- **SST Infrastructure:** Type-safe TypeScript IaC

---

## 7. Linguagens, Frameworks & Padrões de Código

| Camada      | Linguagem    | Framework          | Guideline            |
| ----------- | ------------ | ------------------ | -------------------- |
| Edge/BFF    | TypeScript   | API Gateway + ALB  | ESLint, strict TS    |
| Realtime    | Go           | gRPC + WebSocket   | GolangCI‑Lint, Fx DI |
| Finance svc | Kotlin       | Spring Boot 3 AOT  | ktlint, Hexagonal    |
| ML          | Python       | FastAPI, LangChain | Ruff, Black          |
| Web         | TypeScript   | Next.js 15         | TurboRepo, ISR       |
| Mobile      | TS           | React Native, Expo | EAS OTA              |
| IaC         | SST + CDK/TS | AWS CDK            | ESLint, type-safe    |

_Monorepo_ (Nx) para front/mobile; polyrepo para microserviços.

---

## 8. Processo de Desenvolvimento

1. **Branching:** trunk + feature flags (LaunchDarkly).
2. **PR checks:** lint → unit → sonar → SBOM.
3. **Code Owners** pelo domínio.
4. **RFC template** para mudanças cross‑domain.

---

## 9. CI/CD Detalhado

- **GitHub Actions** → Build & Test → Docker → Trivy → Push ECR.
- **SST Deploy** via GitHub Actions com environment promotion.
- **ECS Rolling Deployments** com health checks automáticos.
- **CloudFormation** stack updates com rollback automático.
- **Multi-stage deployments**: dev → staging → prod com gates.

---

## 10. Observabilidade Completa

| Aspecto    | Stack                      | Procedimento                                      |
| ---------- | -------------------------- | ------------------------------------------------- |
| Metrics    | CloudWatch + X-Ray         | CloudWatch Alarms → SNS, P95 latência, error rate |
| Logs       | CloudWatch Logs + Insights | Structured JSON logs, correlation IDs             |
| Tracing    | AWS X-Ray                  | Distributed tracing, service maps                 |
| Dashboards | CloudWatch Dashboards      | Business + technical metrics, SLO tracking        |
| Traces     | OpenTelemetry OTLP → X‑Ray | 100 % sampling em staging, 10 % em prod           |
| Logs       | Fluent Bit → Loki          | Retenção 30 d padrão, 1 a em S3 Glacier           |
| Synthetic  | k6 Cloud                   | Testes horário das 02:00‑04:00 UTC                |
| Chaos      | Litmus Chaos               | Fault injection semanal                           |

---

## 11. Segurança End‑to‑End & Compliance

- **Shift‑left:** SAST (CodeQL), secret‑scan, Dependabot.
- **IAM:** least‑privilege, SCP bloqueando "_:_".
- **K8s:** OPA‑Gatekeeper, Falco runtime.
- **Data:** encryption‑at‑rest (KMS), column‑level encryption PII.
- **AI:** Prompt filtering, usage quotas, audit logs.
- **LGPD/GDPR:** Data subject request workflow via portal.

---

## 12. Dados, AI & Machine Learning

- **Feature Store:** Feast on DynamoDB/S3.
- **Model Lifecycle:** SageMaker pipelines (train → eval → register → deploy).
- **RAG:** Vector DB (OpenSearch → k‑NN) alimentado por documentos do usuário.
- **Offline Analytics:** Glue ETL → Athena.

---

## 13. Gestão de Custos & Otimização

### **Projeção de Custos Realista**

- **MVP (0-500 usuários):** R$ 6k/mês - Infraestrutura essencial
- **Growth (500-2k usuários):** R$ 9k/mês - + Kafka, observabilidade
- **Scale (2k+ usuários):** R$ 13k/mês - + OpenSearch, multi-region

### **Unit Economics**

- **Ticket médio:** R$ 69/mês (tier Pro)
- **Breakeven:** 125 usuários pagantes (meta viável)
- **Margem bruta:** 70% (R$ 48/usuário após custos)
- **Payback:** 2.6 meses (LTV/CAC = 7.7x)

### **Otimizações Possíveis**

| Técnica                | Potencial Economia |
| ---------------------- | ------------------ |
| Spot Instances (70 %)  | R$ ‑3k/mês         |
| Reserved Instances     | R$ ‑1.2k/mês       |
| Graviton3 nodes (20 %) | R$ ‑400/mês        |
| S3 Intelligent‑Tiering | R$ ‑200/mês        |
| Rightsizing inicial    | R$ ‑1.8k/mês       |

Relatórios AWS Cost Explorer + dashboards Grafana FinOps.

---

## 14. Operações & SRE

- **SLI/SLOs:** latência P95, error rate, uptime.
- **Runbook Exemplo:** tempo‑fora regional – failover Aurora Global, alterar DNS (G‑Accelerator).
- **DR:** RPO 5 min (binlog), RTO 1 h.
- **Incident Mgmt:** PagerDuty, rota do engenheiro de plantão.

---

## 15. Cronograma de Execução Sugerido

```text
Mês 1‑3: MVP – chat, tasks, notas, auth, CI/CD, observabilidade
  - Custo: R$ 6k/mês
  - Meta: 125 usuários pagantes (breakeven)
  - Foco: Product-market fit

Mês 4‑9: Growth – Finance Engine, Kafka, Open Finance, mobile polishing
  - Custo: R$ 9k/mês
  - Meta: 190 usuários pagantes (breakeven)
  - Foco: Retention e expansão

Mês 10‑14: Scale – multi‑região, edge inference, compliance internacional
  - Custo: R$ 13k/mês
  - Meta: 270 usuários pagantes (breakeven)
  - Foco: Market leadership
```

---

## 16. Apêndices

### A. Comandos Terraform Init

```bash
aws sso login --profile careai-org
cd infra/landing-zone
terraform init && terraform apply
```

### B. Makefile padrão Go Service

```make
lint:
	golangci-lint run ./...

build:
	CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o bin/chat ./cmd/server

docker: build
	docker build -t ghcr.io/careai/chat:$(VERSION) .
```

### C. k6 Script Smoke Test

```js
import http from 'k6/http'
export default () => {
  http.post('https://api.careai.com/chat', JSON.stringify({ msg: 'ping' }))
}
```

---

> **Próximos Passos Recomenda‑se:**
>
> 1. Assinar este documento como "Fonte de Verdade" v1.0.
> 2. Abrir tickets JIRA para cada seção do cronograma.
> 3. Iniciar POC de Landing Zone + EKS dev.
