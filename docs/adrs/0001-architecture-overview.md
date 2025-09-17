# ADR-0001: Arquitetura Geral da Plataforma CareAI

**Status:** Aprovado  
**Data:** 2024-01-15  
**Decisores:** Arquitetura, Product, Engineering

## Contexto

Precisamos definir a arquitetura base da plataforma CareAI que seja:

- Escalável para milhões de usuários
- Resiliente a falhas regionais
- Segura para dados financeiros sensíveis
- Eficiente em custos operacionais
- Compatível com práticas de desenvolvimento modernas

## Decisão

### Arquitetura de Microserviços em Kubernetes

Adotaremos uma arquitetura baseada em microserviços executando em Kubernetes (EKS) com as seguintes características:

#### **1. Domínios de Negócio**

- **Identity Service**: Autenticação, autorização, gestão de usuários
- **Chat Gateway**: Processamento de mensagens em tempo real
- **NLU Pipeline**: Processamento de linguagem natural e IA
- **Tasks Service**: Gerenciamento de tarefas e notas
- **Finance Engine**: Integração Open Finance e categorização
- **Analytics**: Coleta e processamento de eventos
- **Notifications**: Envio de notificações multicanal

#### **2. Stack Tecnológico**

- **Orquestração**: Kubernetes (EKS) com Istio service mesh
- **Backend**: Go (real-time), Kotlin (finance), Python (ML)
- **Frontend**: Next.js (web), React Native (mobile)
- **Dados**: PostgreSQL (transacional), DynamoDB (NoSQL), Redis (cache)
- **Mensageria**: Apache Kafka (MSK)
- **Observabilidade**: Prometheus, Grafana, OpenTelemetry

#### **3. Padrões de Comunicação**

- **Síncrona**: gRPC para comunicação inter-serviços
- **Assíncrona**: Apache Kafka para eventos de domínio
- **Externa**: REST APIs com versioning semântico

## Rationale

### **Vantagens**

- **Escalabilidade independente**: Cada serviço pode escalar conforme demanda
- **Deployment independente**: Times podem deployar sem dependências
- **Tecnologia por domínio**: Escolha da melhor ferramenta para cada problema
- **Resiliência**: Falha de um serviço não afeta todo o sistema
- **Observabilidade**: Visibilidade granular de performance e erros

### **Desvantagens**

- **Complexidade operacional**: Mais componentes para monitorar
- **Consistência eventual**: Transações distribuídas complexas
- **Latência de rede**: Comunicação inter-serviços adiciona overhead
- **Debugging distribuído**: Rastreamento de bugs mais complexo
- **Custo inicial**: R$ 5.5k/mês antes da receita (breakeven em 92 usuários)

### **Alternativas Consideradas**

#### **Monolito Modular**

- ✅ Simplicidade operacional inicial
- ❌ Acoplamento técnico entre domínios
- ❌ Escalabilidade limitada
- ❌ Deployment em bloco

#### **Serverless-First (Lambda)**

- ✅ Custo eficiente para workloads esporádicos
- ❌ Vendor lock-in AWS
- ❌ Cold start latency para chat em tempo real
- ❌ Limitações de runtime (15min)
- ❌ Complexidade para Open Finance (compliance/state)

## Implicações

### **Desenvolvimento**

- Times precisam dominar containerização e Kubernetes
- Necessário investimento em Service Mesh (Istio)
- Padrões de observabilidade distribuída obrigatórios
- Contratos de API versionados e documentados

### **Operações**

- Setup inicial mais complexo (EKS cluster, networking)
- Estratégia de backup distribuída
- Incident response para sistemas distribuídos
- Chaos engineering para validar resiliência

### **Custos**

- **MVP**: ~R$ 5.5k/mês (infraestrutura essencial, single region)
- **Growth**: ~R$ 9k/mês (multi-AZ, observabilidade, Kafka)
- **Scale**: ~R$ 13k/mês (multi-region, OpenSearch, edge computing)

### **Unit Economics**

- **Ticket médio estimado**: R$ 60/mês
- **Breakeven MVP**: 92 usuários pagantes
- **Margem por usuário**: R$ 54/mês (90% margem bruta)
- **ROI positivo**: Com 100+ usuários ativos

## Compliance

- **LGPD/GDPR**: Encryption at-rest/in-transit, audit logs
- **PCI-DSS**: Dados de cartão isolados, network segmentation
- **SOC2**: Access controls, change management

---

## Anexos

### Diagrama de Arquitetura

```mermaid
graph TB
    subgraph "Frontend"
        WEB[Web App - Next.js]
        MOB[Mobile - React Native]
    end

    subgraph "API Gateway"
        ALB[Application Load Balancer]
        ISTIO[Istio Gateway]
    end

    subgraph "Microservices"
        AUTH[Identity Service]
        CHAT[Chat Gateway]
        NLU[NLU Pipeline]
        TASKS[Tasks Service]
        FIN[Finance Engine]
        NOTIF[Notifications]
    end

    subgraph "Data Layer"
        PG[(PostgreSQL)]
        DYNAMO[(DynamoDB)]
        REDIS[(Redis)]
        KAFKA[Kafka MSK]
    end

    WEB --> ALB
    MOB --> ALB
    ALB --> ISTIO
    ISTIO --> AUTH
    ISTIO --> CHAT
    ISTIO --> TASKS
    ISTIO --> FIN

    CHAT --> NLU
    AUTH --> PG
    TASKS --> PG
    FIN --> DYNAMO
    CHAT --> REDIS

    FIN --> KAFKA
    NOTIF --> KAFKA
```

### Matriz de Responsabilidades

| Domínio  | Time Owner | Tech Lead | SLA Uptime |
| -------- | ---------- | --------- | ---------- |
| Identity | Platform   | @alice    | 99.9%      |
| Chat     | Experience | @bob      | 99.95%     |
| Finance  | Finance    | @carol    | 99.9%      |
| ML/NLU   | AI/ML      | @dave     | 99.5%      |

---

**Próxima Revisão:** Q2 2024 (pós-MVP)  
**Relacionados:** ADR-0002 (Data Strategy), ADR-0003 (Security Model)
