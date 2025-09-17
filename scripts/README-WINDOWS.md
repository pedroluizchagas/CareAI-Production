# 🪟 CareAI - Guia para Windows

Guia específico para usuários Windows que não possuem o `make` instalado.

## 🚀 Como Iniciar o Projeto

### **Opção 1: Scripts PowerShell (Recomendado)**

```powershell
# Comando principal para subir todos os serviços
.\scripts\dev-commands.ps1 dev-up-services

# Outros comandos disponíveis
.\scripts\dev-commands.ps1 help
.\scripts\dev-commands.ps1 dev-status
.\scripts\dev-commands.ps1 test-api
.\scripts\dev-commands.ps1 dev-down
```

### **Opção 2: Scripts Batch (Simples)**

```cmd
# Comando principal
scripts\dev-commands.bat dev-up-services

# Outros comandos
scripts\dev-commands.bat help
scripts\dev-commands.bat dev-status
scripts\dev-commands.bat dev-down
```

### **Opção 3: Comandos Docker Diretos**

```powershell
# Subir todos os serviços
docker-compose -f docker-compose.dev.yml --profile services --profile monitoring up -d

# Ver status
docker-compose -f docker-compose.dev.yml ps

# Ver logs
docker-compose -f docker-compose.dev.yml logs -f api-gateway

# Parar tudo
docker-compose -f docker-compose.dev.yml --profile services --profile monitoring down
```

## 🔧 Instalar Make no Windows (Opcional)

Se preferir usar os comandos `make` originais:

### **Via Chocolatey:**

```powershell
# Instalar Chocolatey
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Instalar Make
choco install make

# Agora pode usar
make dev-up-services
```

### **Via Scoop:**

```powershell
# Instalar Scoop
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
irm get.scoop.sh | iex

# Instalar Make
scoop install make

# Agora pode usar
make dev-up-services
```

## 📋 Comandos Disponíveis

| Comando                 | PowerShell                                   | Batch                                      | Descrição                     |
| ----------------------- | -------------------------------------------- | ------------------------------------------ | ----------------------------- |
| Ajuda                   | `.\scripts\dev-commands.ps1 help`            | `scripts\dev-commands.bat help`            | Lista todos os comandos       |
| Subir ambiente completo | `.\scripts\dev-commands.ps1 dev-up-services` | `scripts\dev-commands.bat dev-up-services` | Inicia todos os serviços      |
| Subir apenas básico     | `.\scripts\dev-commands.ps1 dev-up`          | `scripts\dev-commands.bat dev-up`          | Só PostgreSQL e Redis         |
| Ver status              | `.\scripts\dev-commands.ps1 dev-status`      | `scripts\dev-commands.bat dev-status`      | Status dos containers         |
| Testar API              | `.\scripts\dev-commands.ps1 test-api`        | `scripts\dev-commands.bat test-api`        | Testa se API está funcionando |
| Parar ambiente          | `.\scripts\dev-commands.ps1 dev-down`        | -                                          | Para todos os serviços        |
| Ver logs                | `.\scripts\dev-commands.ps1 dev-logs`        | -                                          | Mostra logs em tempo real     |
| Limpar tudo             | `.\scripts\dev-commands.ps1 dev-clean`       | -                                          | Remove containers e volumes   |

## 🧪 Testando o API Gateway

Após subir os serviços, você pode testar:

```powershell
# Testar health check
curl http://localhost:8080/health

# Ou usando PowerShell
Invoke-RestMethod -Uri "http://localhost:8080/health"

# Testar registro de usuário
curl -X POST http://localhost:8080/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{
    "name": "Usuario Teste",
    "email": "teste@example.com",
    "password": "123456789"
  }'
```

## 📊 URLs dos Serviços

Após executar `dev-up-services`, estes serviços estarão disponíveis:

| Serviço         | URL                   | Credenciais |
| --------------- | --------------------- | ----------- |
| **API Gateway** | http://localhost:8080 | -           |
| Chat Gateway    | http://localhost:4000 | -           |
| NLU Pipeline    | http://localhost:8000 | -           |
| Grafana         | http://localhost:3001 | admin/admin |
| Prometheus      | http://localhost:9090 | -           |
| Adminer (DB)    | http://localhost:8888 | -           |
| Redis Commander | http://localhost:8081 | admin/admin |

## 🆘 Problemas Comuns

### **PowerShell Execution Policy**

```powershell
# Se der erro de política de execução
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### **Docker não encontrado**

```powershell
# Verificar se Docker está rodando
docker --version
docker-compose --version
```

### **Porta 8080 ocupada**

```powershell
# Ver o que está usando a porta
netstat -ano | findstr :8080

# Matar processo (substitua PID)
taskkill /PID <PID> /F
```

### **Containers não sobem**

```powershell
# Ver logs detalhados
docker-compose -f docker-compose.dev.yml logs api-gateway

# Reconstruir containers
docker-compose -f docker-compose.dev.yml build --no-cache api-gateway
```

## 💡 Dicas

1. **Use PowerShell ISE ou VS Code** para melhor experiência
2. **Mantenha Docker Desktop atualizado**
3. **Configure WSL2** para melhor performance
4. **Use Windows Terminal** para múltiplas abas

---

**Precisa de ajuda?** Abra uma issue no repositório com detalhes do seu ambiente Windows!
