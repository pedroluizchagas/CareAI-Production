# 🪟 CareAI - Início Rápido Windows

**Problema resolvido!** Como você não tem o `make` instalado, criei scripts alternativos para Windows.

## 🚀 Execute Agora (PowerShell)

```powershell
# 1. Subir todos os serviços (API Gateway + Chat + NLU + Banco + Monitoramento)
.\scripts\dev-commands.ps1 dev-up-services

# 2. Aguardar alguns minutos para todos os containers subirem...

# 3. Testar se está funcionando
.\scripts\dev-commands.ps1 test-api
```

## 🎯 URLs Disponíveis

Após executar o comando acima, estes serviços estarão rodando:

| 🌐 Serviço         | 📍 URL                | 🔑 Login    |
| ------------------ | --------------------- | ----------- |
| **🚀 API Gateway** | http://localhost:8080 | -           |
| 💬 Chat Gateway    | http://localhost:4000 | -           |
| 🧠 NLU Pipeline    | http://localhost:8000 | -           |
| 📊 Grafana         | http://localhost:3001 | admin/admin |
| 📈 Prometheus      | http://localhost:9090 | -           |
| 🗄️ Adminer (DB)    | http://localhost:8888 | -           |
| 📝 Redis Commander | http://localhost:8081 | admin/admin |

## 🧪 Testar o API Gateway

```powershell
# Health check
curl http://localhost:8080/health

# Registrar usuário de teste
curl -X POST http://localhost:8080/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{
    "name": "Pedro Teste",
    "email": "pedro@example.com",
    "password": "123456789"
  }'

# Login
curl -X POST http://localhost:8080/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{
    "email": "pedro@example.com",
    "password": "123456789"
  }'
```

## 📋 Comandos Úteis

```powershell
# Ver ajuda
.\scripts\dev-commands.ps1 help

# Ver status dos containers
.\scripts\dev-commands.ps1 dev-status

# Ver logs do API Gateway
docker-compose -f docker-compose.dev.yml logs -f api-gateway

# Parar tudo
.\scripts\dev-commands.ps1 dev-down

# Limpar tudo (remove containers e dados)
.\scripts\dev-commands.ps1 dev-clean
```

## 🚨 Se der problema:

### **Política de Execução PowerShell**

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### **Porta ocupada (8080)**

```powershell
# Ver o que está usando a porta
netstat -ano | findstr :8080

# Matar processo específico
taskkill /PID 1234 /F
```

### **Usar comandos Docker diretos**

```powershell
# Subir manualmente
docker-compose -f docker-compose.dev.yml --profile services --profile monitoring up -d

# Ver status
docker-compose -f docker-compose.dev.yml ps
```

---

## 🎉 Próximos Passos

1. **✅ Backend está rodando!** - API Gateway com autenticação JWT
2. **🔄 Implementar handlers** - Completar CRUDs das entidades
3. **🔗 Integrar frontend** - Conectar React com as APIs
4. **💬 Melhorar chat** - WebSocket em tempo real

**O backend já tem:**

- ✅ Autenticação JWT (register/login/refresh)
- ✅ Banco PostgreSQL com migrações
- ✅ Middleware de segurança
- ✅ Estrutura para todas as APIs
- ✅ Monitoramento e logs

**Quer continuar?** Posso implementar os handlers CRUD para conectar com o frontend React!
