# 🐳 CareAI - Setup Docker Completo com Integração

## 📋 Visão Geral

O CareAI possui um ambiente Docker completamente configurado que permite executar toda a aplicação (frontend + backend + banco de dados) com um único comando. A integração frontend-backend funciona perfeitamente dentro do ambiente Docker.

---

## 🚀 Início Rápido

### **Opção 1: Comando Básico (Recomendado)**

```bash
# Subir Frontend + Backend + Banco de Dados
docker-compose -f docker-compose.dev.yml up -d

# Acessar a aplicação
# Frontend: http://localhost:3000
# API: http://localhost:8080
```

### **Opção 2: Script PowerShell (Windows)**

```powershell
# Iniciar aplicação completa
.\scripts\docker-dev.ps1 start

# Ver status dos serviços
.\scripts\docker-dev.ps1 status

# Ver logs
.\scripts\docker-dev.ps1 logs api-gateway

# Parar tudo
.\scripts\docker-dev.ps1 stop
```

---

## 🛠️ Profiles Disponíveis

O Docker Compose usa **profiles** para controlar quais serviços executar:

### **🔧 Profile: basic (padrão)**

```bash
docker-compose -f docker-compose.dev.yml up -d
```

**Inclui:**

- PostgreSQL (porta 5432)
- Redis (porta 6379)
- API Gateway Go (porta 8080)
- Frontend Next.js (porta 3000)

**URLs:**

- 🌐 **Aplicação:** http://localhost:3000
- 🔌 **API:** http://localhost:8080
- ❤️ **Health Check:** http://localhost:8080/health

### **🛠️ Profile: tools**

```bash
docker-compose -f docker-compose.dev.yml --profile tools up -d
```

**Adiciona:**

- Adminer - Interface para PostgreSQL (porta 8888)
- Redis Commander - Interface para Redis (porta 8081)

**URLs Extras:**

- 🗄️ **Adminer:** http://localhost:8888
- 📊 **Redis:** http://localhost:8081

### **🤖 Profile: ai-services**

```bash
docker-compose -f docker-compose.dev.yml --profile ai-services up -d
```

**Adiciona:**

- NLU Pipeline Python (porta 8000)
- Chat Gateway Go (porta 4000)

**Requer:** `OPENAI_API_KEY` ou `GROQ_API_KEY`

### **📊 Profile: monitoring**

```bash
docker-compose -f docker-compose.dev.yml --profile monitoring up -d
```

**Adiciona:**

- Prometheus (porta 9090)
- Grafana (porta 3001)

### **🔧 Profile: all (tudo)**

```bash
docker-compose -f docker-compose.dev.yml --profile tools --profile ai-services --profile monitoring up -d
```

---

## 🔧 Configuração e Uso

### **Pré-requisitos**

- Docker Desktop instalado e rodando
- Git (para clonar o repositório)
- PowerShell (Windows) ou Bash (Linux/Mac)

### **Variáveis de Ambiente**

Crie um arquivo `.env` na raiz do projeto (opcional):

```env
# APIs de IA (opcional, apenas para ai-services)
OPENAI_API_KEY=sua_chave_aqui
GROQ_API_KEY=sua_chave_aqui

# Configurações adicionais (já têm padrões)
POSTGRES_PASSWORD=careai_dev_password
JWT_SECRET=careai_dev_jwt_secret_very_secure_key_2024
```

### **Inicialização**

1. **Clone o repositório:**

   ```bash
   git clone <repo-url>
   cd CareAI
   ```

2. **Inicie os serviços:**

   ```bash
   # Básico (recomendado para desenvolvimento)
   docker-compose -f docker-compose.dev.yml up -d

   # Com ferramentas de desenvolvimento
   docker-compose -f docker-compose.dev.yml --profile tools up -d

   # Usando script PowerShell (Windows)
   .\scripts\docker-dev.ps1 start -Profile tools
   ```

3. **Aguarde a inicialização (~2-3 minutos)**
4. **Acesse a aplicação:**
   - **Frontend:** http://localhost:3000
   - **Login:** `admin@careai.com` / `password123`

---

## 🧪 Testando a Integração

### **Teste Automático**

```bash
# Com script PowerShell
.\scripts\docker-dev.ps1 test

# Ou diretamente
node test-integration.js
```

### **Teste Manual**

1. Acesse http://localhost:3000
2. Faça login com `admin@careai.com` / `password123`
3. Teste as funcionalidades:
   - ✅ **Tarefas:** Criar, editar, marcar como concluída
   - ✅ **Notas:** Criar, editar, favoritar
   - ✅ **Dashboard:** Ver estatísticas em tempo real

### **Health Checks**

```bash
# API Gateway
curl http://localhost:8080/health

# Frontend
curl http://localhost:3000/

# Database (via Adminer)
# http://localhost:8888 (se profile tools ativo)
```

---

## 📊 Monitoramento e Logs

### **Ver Status**

```bash
# Status dos containers
docker-compose -f docker-compose.dev.yml ps

# Usando script
.\scripts\docker-dev.ps1 status
```

### **Ver Logs**

```bash
# Todos os serviços
docker-compose -f docker-compose.dev.yml logs -f

# Serviço específico
docker-compose -f docker-compose.dev.yml logs -f api-gateway
docker-compose -f docker-compose.dev.yml logs -f web-app

# Usando script
.\scripts\docker-dev.ps1 logs api-gateway
```

### **Monitoramento Avançado**

```bash
# Com Prometheus + Grafana
docker-compose -f docker-compose.dev.yml --profile monitoring up -d

# Acessar:
# Prometheus: http://localhost:9090
# Grafana: http://localhost:3001 (admin/admin)
```

---

## 🔄 Comandos Úteis

### **Restart de Serviços**

```bash
# Reiniciar tudo
docker-compose -f docker-compose.dev.yml restart

# Reiniciar serviço específico
docker-compose -f docker-compose.dev.yml restart api-gateway

# Usando script
.\scripts\docker-dev.ps1 restart
```

### **Atualizar Código**

```bash
# Após mudanças no código, rebuild
docker-compose -f docker-compose.dev.yml up -d --build

# Rebuild serviço específico
docker-compose -f docker-compose.dev.yml up -d --build api-gateway
```

### **Limpar Ambiente**

```bash
# Parar e remover containers
docker-compose -f docker-compose.dev.yml down

# Remover volumes (⚠️ perde dados!)
docker-compose -f docker-compose.dev.yml down -v

# Limpeza completa usando script
.\scripts\docker-dev.ps1 clean
```

---

## 🐛 Troubleshooting

### **Problemas Comuns**

#### **❌ Erro: "port already in use"**

```bash
# Verificar portas em uso
netstat -an | findstr :3000
netstat -an | findstr :8080

# Parar outros serviços ou mudar portas no docker-compose.dev.yml
```

#### **❌ Erro: "database connection failed"**

```bash
# Aguardar inicialização do PostgreSQL
docker-compose -f docker-compose.dev.yml logs postgres

# Reiniciar serviços
docker-compose -f docker-compose.dev.yml restart api-gateway
```

#### **❌ Frontend não conecta com Backend**

```bash
# Verificar se API está respondendo
curl http://localhost:8080/health

# Verificar logs do API Gateway
docker-compose -f docker-compose.dev.yml logs api-gateway

# Verificar configuração do frontend
docker-compose -f docker-compose.dev.yml logs web-app
```

#### **❌ Performance lenta**

```bash
# Aumentar recursos do Docker Desktop
# Settings > Resources > Memory: 4GB+, CPU: 2+ cores

# Ou usar apenas serviços essenciais
docker-compose -f docker-compose.dev.yml up -d
# (sem profiles extras)
```

### **Logs Detalhados**

```bash
# Debug completo
docker-compose -f docker-compose.dev.yml logs -f --tail=100

# Específico por serviço
docker-compose -f docker-compose.dev.yml logs -f api-gateway | grep -i error
```

---

## 📁 Estrutura de Arquivos Docker

```
CareAI/
├── docker-compose.dev.yml          # Configuração principal
├── docker-compose.test.yml         # Para testes (CI/CD)
├── scripts/
│   └── docker-dev.ps1              # Helper script Windows
├── services/
│   ├── api-gateway/
│   │   └── Dockerfile              # Backend Go
│   ├── chat-gateway/
│   │   └── Dockerfile              # Chat service
│   └── nlu-pipeline/
│       └── Dockerfile              # Python AI service
└── web-mobile/web-app/
    └── Dockerfile                  # Frontend Next.js
```

---

## 🎯 Próximos Passos

Depois que o ambiente estiver funcionando:

1. **Desenvolvimento:**

   - Código é sincronizado via volumes
   - Hot reload ativo no frontend
   - Auto rebuild no backend Go

2. **Testes:**

   - Execute `.\scripts\docker-dev.ps1 test`
   - Acesse http://localhost:3000 e teste manualmente

3. **Personalização:**

   - Edite `docker-compose.dev.yml` conforme necessário
   - Adicione novos serviços ou profiles

4. **Deploy:**
   - Use `docker-compose.prod.yml` para produção
   - Configure CI/CD com `docker-compose.test.yml`

---

## 🎉 Sucesso!

Se tudo estiver funcionando, você verá:

- ✅ **Frontend:** http://localhost:3000 carregando
- ✅ **API:** http://localhost:8080/health retornando OK
- ✅ **Login:** `admin@careai.com` / `password123` funciona
- ✅ **Tarefas/Notas:** CRUD funcionando perfeitamente

**O CareAI está 100% funcional no Docker! 🎊**
