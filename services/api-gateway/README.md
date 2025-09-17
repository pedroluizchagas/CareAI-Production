# CareAI API Gateway

API Gateway principal para o CareAI, construído em Go com Gin framework.

## 🚀 Funcionalidades

- **Autenticação JWT** completa (register, login, refresh)
- **CRUD APIs** para todas as entidades do sistema
- **Middleware** de segurança (CORS, Rate Limiting, Logging)
- **Migrações** automáticas de banco de dados
- **Validação** robusta de dados
- **Documentação** OpenAPI/Swagger (em desenvolvimento)

## 📋 Pré-requisitos

- Go 1.21+
- PostgreSQL 15+
- Docker e Docker Compose (opcional)

## 🛠️ Desenvolvimento Local

### Opção 1: Docker Compose (Recomendado)

```bash
# Subir todo o ambiente (da raiz do projeto)
make dev-up-services

# Ou apenas o API Gateway
docker-compose -f docker-compose.dev.yml up api-gateway
```

### Opção 2: Desenvolvimento Nativo

```bash
cd services/api-gateway

# Instalar dependências
go mod download

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas configurações

# Executar migrações
go run cmd/server/main.go -migrate

# Iniciar servidor
go run cmd/server/main.go
```

## 📡 Endpoints Principais

### Autenticação

- `POST /api/auth/register` - Registrar novo usuário
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Renovar token
- `DELETE /api/auth/logout` - Logout

### Usuários

- `GET /api/users/profile` - Perfil do usuário
- `PUT /api/users/profile` - Atualizar perfil
- `GET /api/users/stats` - Estatísticas do usuário

### Tarefas

- `GET /api/tasks` - Listar tarefas
- `POST /api/tasks` - Criar tarefa
- `PUT /api/tasks/:id` - Atualizar tarefa
- `DELETE /api/tasks/:id` - Deletar tarefa
- `PATCH /api/tasks/:id/complete` - Marcar como completa

### Notas

- `GET /api/notes` - Listar notas
- `POST /api/notes` - Criar nota
- `PUT /api/notes/:id` - Atualizar nota
- `DELETE /api/notes/:id` - Deletar nota
- `PATCH /api/notes/:id/favorite` - Favoritar/desfavoritar

### Metas

- `GET /api/goals` - Listar metas
- `POST /api/goals` - Criar meta
- `PUT /api/goals/:id` - Atualizar meta
- `DELETE /api/goals/:id` - Deletar meta
- `PATCH /api/goals/:id/progress` - Atualizar progresso

### Eventos

- `GET /api/events` - Listar eventos
- `POST /api/events` - Criar evento
- `PUT /api/events/:id` - Atualizar evento
- `DELETE /api/events/:id` - Deletar evento

### Finanças

- `GET /api/finances/transactions` - Listar transações
- `POST /api/finances/transactions` - Criar transação
- `PUT /api/finances/transactions/:id` - Atualizar transação
- `DELETE /api/finances/transactions/:id` - Deletar transação
- `GET /api/finances/budgets` - Listar orçamentos
- `POST /api/finances/budgets` - Criar orçamento
- `GET /api/finances/summary` - Resumo financeiro

### Chat

- `GET /api/chat/conversations` - Listar conversas
- `POST /api/chat/conversations` - Criar conversa
- `POST /api/chat/conversations/:id/messages` - Enviar mensagem
- `GET /api/chat/conversations/:id/messages` - Listar mensagens

### Configurações

- `GET /api/settings` - Obter configurações
- `PUT /api/settings` - Atualizar configurações

## 🔒 Autenticação

Todas as rotas (exceto register/login) requerem autenticação JWT.

### Exemplo de Registro:

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "email": "joao@example.com",
    "password": "123456789"
  }'
```

### Exemplo de Login:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "joao@example.com",
    "password": "123456789"
  }'
```

### Usando o Token:

```bash
curl -X GET http://localhost:8080/api/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🗄️ Banco de Dados

O sistema usa PostgreSQL com migrações automáticas. As migrações são executadas automaticamente na inicialização.

### Estrutura das Tabelas:

- `users` - Usuários do sistema
- `tasks` - Tarefas
- `notes` - Notas
- `goals` - Metas
- `events` - Eventos/compromissos
- `transactions` - Transações financeiras
- `budgets` - Orçamentos
- `conversations` - Conversas de chat
- `messages` - Mensagens de chat
- `settings` - Configurações do usuário

## 🧪 Testes

```bash
# Executar testes
go test ./...

# Testes com coverage
go test -cover ./...

# Testes de integração
go test -tags=integration ./...
```

## 📦 Build e Deploy

### Build Local

```bash
go build -o api-gateway ./cmd/server
```

### Docker Build

```bash
docker build -t careai-api-gateway .
```

### Deploy

```bash
# Via SST (recomendado)
sst deploy --stage production

# Via Docker
docker run -p 8080:8080 careai-api-gateway
```

## 🔧 Configuração

### Variáveis de Ambiente

| Variável           | Descrição                         | Padrão                  |
| ------------------ | --------------------------------- | ----------------------- |
| `PORT`             | Porta do servidor                 | `8080`                  |
| `ENVIRONMENT`      | Ambiente (development/production) | `development`           |
| `DATABASE_URL`     | URL de conexão PostgreSQL         | -                       |
| `JWT_SECRET`       | Chave secreta para JWT            | -                       |
| `NLU_SERVICE_URL`  | URL do serviço NLU                | `http://localhost:5000` |
| `CHAT_SERVICE_URL` | URL do serviço Chat               | `http://localhost:8081` |

## 📊 Monitoramento

- **Health Check**: `GET /health`
- **Debug Info**: `GET /debug/routes` (apenas desenvolvimento)
- **Logs**: Structured JSON logging com Zerolog
- **Metrics**: Prometheus metrics (planejado)

## 🤝 Contribuição

1. Faça fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/amazing-feature`)
3. Commit suas mudanças (`git commit -m 'Add amazing feature'`)
4. Push para a branch (`git push origin feature/amazing-feature`)
5. Abra um Pull Request

## 📝 TODO

- [ ] Implementar todos os handlers CRUD
- [ ] Adicionar documentação Swagger
- [ ] Implementar rate limiting
- [ ] Adicionar métricas Prometheus
- [ ] Implementar cache Redis
- [ ] Adicionar testes de integração
- [ ] WebSocket support para chat
- [ ] Implementar upload de arquivos
