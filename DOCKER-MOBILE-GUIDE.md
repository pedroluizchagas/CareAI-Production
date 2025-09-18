# 🐳 CareAI Docker - Guia Mobile

Guia completo para desenvolvimento com Docker incluindo o mobile app React Native + Expo.

## 🚀 Quick Start

### Básico (Web + Backend)

```powershell
.\scripts\docker-dev.ps1 start
```

- ✅ PostgreSQL + Redis
- ✅ API Gateway (Go)
- ✅ Web App (Next.js)
- 🌐 http://localhost:3000

### Mobile + Web (Recomendado para desenvolvimento)

```powershell
.\scripts\docker-dev.ps1 start -Profile dev
```

- ✅ Tudo do básico
- ✅ Mobile App (React Native + Expo)
- ✅ Ferramentas de desenvolvimento
- 📱 http://localhost:19000 (Expo DevTools)
- 🛠️ http://localhost:8888 (Adminer)

## 📱 Profiles Disponíveis

| Profile       | Descrição       | Serviços                              | Comando                      |
| ------------- | --------------- | ------------------------------------- | ---------------------------- |
| `basic`       | Web + Backend   | postgres, redis, api-gateway, web-app | `start`                      |
| `mobile`      | + Mobile App    | + mobile-app (Expo)                   | `start -Profile mobile`      |
| `tools`       | + Dev Tools     | + adminer, redis-commander            | `start -Profile tools`       |
| `dev`         | Mobile + Tools  | mobile + tools                        | `start -Profile dev`         |
| `ai-services` | + Serviços IA   | + nlu-pipeline, chat-gateway          | `start -Profile ai-services` |
| `monitoring`  | + Monitoramento | + prometheus, grafana                 | `start -Profile monitoring`  |
| `all`         | Tudo            | Todos os serviços                     | `start -Profile all`         |

## 🌐 URLs de Acesso

### Core Services

- **Web App**: http://localhost:3000
- **API Gateway**: http://localhost:8080
- **Health Check**: http://localhost:8080/health

### Mobile Development

- **Expo DevTools**: http://localhost:19000
- **Metro Bundler**: http://localhost:8081
- **Expo Tunnel**: http://localhost:19001

### Development Tools

- **Adminer (Database)**: http://localhost:8888
- **Redis Commander**: http://localhost:8081

### Monitoring

- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001

### AI Services

- **NLU Pipeline**: http://localhost:8000
- **Chat Gateway**: http://localhost:4000

## 📱 Conectar Dispositivo Mobile

### 1. Preparação

```powershell
# Iniciar com profile mobile
.\scripts\docker-dev.ps1 start -Profile mobile

# Verificar status
.\scripts\docker-dev.ps1 status -Profile mobile
```

### 2. Conectar Dispositivo Físico

1. **Instalar Expo Go** no seu dispositivo
2. **Conectar na mesma rede Wi-Fi** que o computador
3. **Descobrir seu IP local**:
   ```powershell
   ipconfig | findstr "IPv4"
   ```
4. **Acessar** `http://SEU_IP:19000` no navegador
5. **Escanear QR Code** com o Expo Go

### 3. Emulador Android/iOS

- O emulador deve conseguir acessar `http://localhost:19000` diretamente
- Configure o emulador para usar a mesma rede

## 🔧 Comandos Úteis

### Gestão de Serviços

```powershell
# Iniciar desenvolvimento completo
.\scripts\docker-dev.ps1 start -Profile dev

# Ver logs do mobile app
.\scripts\docker-dev.ps1 logs -Service mobile-app

# Reiniciar apenas mobile app
docker-compose -f docker-compose.dev.yml restart mobile-app

# Status de todos os serviços
.\scripts\docker-dev.ps1 status -Profile dev
```

### Mobile Specific

```powershell
# Resetar cache do Expo
docker-compose -f docker-compose.dev.yml exec mobile-app npx expo r -c

# Instalar dependências
docker-compose -f docker-compose.dev.yml exec mobile-app npm install

# Rebuild mobile app
docker-compose -f docker-compose.dev.yml build mobile-app

# Shell no container mobile
docker-compose -f docker-compose.dev.yml exec mobile-app sh
```

### Limpeza

```powershell
# Parar todos os serviços
.\scripts\docker-dev.ps1 stop -Profile all

# Limpeza completa (cuidado!)
.\scripts\docker-dev.ps1 clean -Profile all
```

## 🐛 Troubleshooting

### Mobile App não conecta

1. **Verificar rede**: Dispositivo e computador na mesma Wi-Fi
2. **Verificar IP**: Use IP real, não localhost
3. **Verificar portas**: 19000, 8081, 19001, 19002 devem estar livres
4. **Resetar cache**: `npx expo r -c`

### Erro de build

```powershell
# Rebuild com cache limpo
docker-compose -f docker-compose.dev.yml build --no-cache mobile-app

# Verificar logs
.\scripts\docker-dev.ps1 logs -Service mobile-app
```

### Performance lenta

- **Windows**: Usar WSL2 para melhor performance
- **Volumes**: Os volumes podem ser lentos, considerar bind mounts
- **Resources**: Aumentar memória/CPU do Docker Desktop

## 📊 Monitoramento

### Health Checks

```powershell
# Verificar saúde dos serviços
docker-compose -f docker-compose.dev.yml ps

# Health check específico
curl http://localhost:8080/health
curl http://localhost:19000/
```

### Logs

```powershell
# Todos os logs
.\scripts\docker-dev.ps1 logs

# Logs específicos
.\scripts\docker-dev.ps1 logs -Service mobile-app
.\scripts\docker-dev.ps1 logs -Service api-gateway
```

## 🔐 Variáveis de Ambiente

### Mobile App

```yaml
# No docker-compose.dev.yml
environment:
  - NODE_ENV=development
  - EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0
  - REACT_NATIVE_PACKAGER_HOSTNAME=0.0.0.0
  - API_BASE_URL=http://host.docker.internal:8080/api
  - EXPO_DEBUG=true
```

### Personalização

Crie um `.env` file na raiz do projeto:

```bash
# API Keys (opcional)
OPENAI_API_KEY=your_key_here
GROQ_API_KEY=your_key_here

# Stripe (opcional)
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
```

## 🚀 Deployment

### Preparação para Produção

```powershell
# Build de produção
docker-compose -f docker-compose.dev.yml build mobile-app

# Test de integração
.\scripts\docker-dev.ps1 test
```

### CI/CD

- Os Dockerfiles estão otimizados para multi-stage builds
- Use `target: development` para dev, `target: build` para produção
- Cache de dependências está configurado

---

## 📞 Suporte

- **Logs**: Sempre verifique os logs primeiro
- **Issues**: Documente o erro com logs completos
- **Performance**: Use profiles mínimos para desenvolvimento rápido

**Happy coding! 🚀**
