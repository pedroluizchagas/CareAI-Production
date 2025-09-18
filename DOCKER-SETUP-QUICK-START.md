# 🚀 CareAI - Docker Setup Completo

## 📋 Pré-requisitos

- ✅ Docker Desktop instalado e funcionando
- ✅ 8GB+ RAM disponível
- ✅ Chaves de API: OpenAI ou Groq

## ⚡ Setup Rápido (5 minutos)

### 1. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```bash
# Copie e cole no arquivo .env
OPENAI_API_KEY=sk-your-openai-api-key-here
GROQ_API_KEY=gsk_your-groq-api-key-here
```

### 2. Executar Stack Completa

```bash
# Construir e subir todos os serviços
docker-compose -f docker-compose.dev.yml up --build -d

# Ver logs em tempo real
docker-compose -f docker-compose.dev.yml logs -f
```

### 3. Verificar Serviços

```bash
# Status de todos os containers
docker-compose -f docker-compose.dev.yml ps
```

## 🌐 URLs dos Serviços

### 🚀 **Aplicação Principal**

- **Frontend**: http://localhost:3000
- **Chat Gateway**: http://localhost:4000
- **NLU Pipeline**: http://localhost:8000

### 🗃️ **Databases & Cache**

- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379
- **DynamoDB**: http://localhost:8000

### 📊 **Monitoring & Tools**

- **Grafana**: http://localhost:3001 (admin/admin)
- **Prometheus**: http://localhost:9090
- **Jaeger**: http://localhost:16686
- **Adminer**: http://localhost:8080
- **Redis Commander**: http://localhost:8081

### 💾 **Storage & Messaging**

- **MinIO Console**: http://localhost:9001 (careai/careai_dev_minio)
- **MailHog**: http://localhost:8025
- **OpenSearch**: http://localhost:9200

## 🔧 Comandos Úteis

### Logs específicos

```bash
# Chat Gateway
docker-compose -f docker-compose.dev.yml logs -f chat-gateway

# Frontend
docker-compose -f docker-compose.dev.yml logs -f frontend

# Database
docker-compose -f docker-compose.dev.yml logs -f postgres
```

### Restart serviços

```bash
# Reiniciar aplicação específica
docker-compose -f docker-compose.dev.yml restart chat-gateway

# Rebuild e restart
docker-compose -f docker-compose.dev.yml up --build chat-gateway
```

### Cleanup

```bash
# Parar todos os serviços
docker-compose -f docker-compose.dev.yml down

# Parar e remover volumes (CUIDADO: perde dados)
docker-compose -f docker-compose.dev.yml down -v
```

## 🏗️ Arquitetura dos Serviços

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │────│  Chat Gateway   │────│  NLU Pipeline   │
│   (Next.js)     │    │     (Go)        │    │   (Python)      │
│   Port: 3000    │    │   Port: 4000    │    │   Port: 8000    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                        │                        │
         └────────────────────────┼────────────────────────┘
                                  │
    ┌─────────────────────────────┼─────────────────────────────┐
    │                             │                             │
┌───▼────┐  ┌─────────┐  ┌───────▼───┐  ┌──────────┐  ┌──────────┐
│PostgreSQL│ │  Redis  │  │   Kafka   │  │OpenSearch│  │  MinIO   │
│Port: 5432│ │Port:6379│  │Port: 9092 │  │Port: 9200│  │Port: 9000│
└──────────┘ └─────────┘  └───────────┘  └──────────┘  └──────────┘
```

## 🎯 Teste Rápido

### 1. Health Checks

```bash
# Chat Gateway
curl http://localhost:4000/health

# NLU Pipeline
curl http://localhost:8000/health

# Frontend (após carregar)
curl http://localhost:3000/api/health
```

### 2. Database

```bash
# Testar PostgreSQL
docker exec -it careai-postgres psql -U careai -d careai_dev -c "\dt"
```

### 3. Redis

```bash
# Testar Redis
docker exec -it careai-redis redis-cli -a careai_dev_redis ping
```

## 🛠️ Desenvolvimento

### Hot Reload Habilitado

- ✅ **Frontend**: Mudanças em `/web-mobile/web-app` → Reload automático
- ✅ **Go**: Mudanças em `/services/chat-gateway` → Rebuild automático
- ✅ **Python**: Mudanças em `/services/nlu-pipeline` → Reload automático

### Debugging

```bash
# Acessar container para debug
docker exec -it careai-chat-gateway sh
docker exec -it careai-nlu-pipeline bash
docker exec -it careai-frontend sh
```

## 📈 Performance

### Recursos Recomendados

- **RAM**: 8GB+ (ideal: 16GB)
- **CPU**: 4+ cores
- **Disk**: 20GB+ espaço livre

### Otimização

```bash
# Aumentar limites do Docker Desktop
# Settings → Resources → Memory: 8GB+
# Settings → Resources → CPUs: 4+
```

## 🔐 Credenciais Padrão

### Databases

- **PostgreSQL**: `careai` / `careai_dev_password`
- **Redis**: Password: `careai_dev_redis`

### Tools

- **Grafana**: `admin` / `admin`
- **MinIO**: `careai` / `careai_dev_minio`

## 🚨 Troubleshooting

### Container não sobe

```bash
# Ver logs detalhados
docker-compose -f docker-compose.dev.yml logs [service-name]

# Rebuild do zero
docker-compose -f docker-compose.dev.yml build --no-cache [service-name]
```

### Porta ocupada

```bash
# Ver o que está usando a porta
netstat -tulpn | grep :3000
```

### Espaço em disco

```bash
# Limpar images não utilizadas
docker system prune -a
```

---

## ✅ Checklist de Sucesso

- [ ] `.env` criado com API keys
- [ ] `docker-compose -f docker-compose.dev.yml up -d` executado
- [ ] Frontend acessível em http://localhost:3000
- [ ] Chat Gateway respondendo em http://localhost:4000/health
- [ ] NLU Pipeline respondendo em http://localhost:8000/health
- [ ] Grafana acessível em http://localhost:3001

**🎉 Ambiente pronto para desenvolvimento!**
