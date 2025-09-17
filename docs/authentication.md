# Sistema de Autenticacao CareAI

## Visao Geral

O sistema de autenticacao do CareAI implementa um fluxo completo e seguro de registro, login e gerenciamento de sessoes, seguindo as melhores praticas de seguranca de 2025.

### Caracteristicas Principais

- **Arquitetura Clean**: Separacao clara entre camadas de dominio, aplicacao e infraestrutura
- **Seguranca Robusta**: Hash Argon2id, rate limiting, validacao de senha forte
- **JWT Tokens**: Access tokens de curta duracao + refresh tokens seguros
- **Rate Limiting**: Protecao contra ataques de forca bruta
- **Validacao Completa**: Frontend (Zod + zxcvbn) e Backend (Go validator)
- **Internacionalizacao**: Suporte a multiplos idiomas (pt-BR, en-US)
- **Testes Abrangentes**: Unitarios, integracao e E2E com cobertura >= 85%

---

## Arquitetura

### Backend (Go)

```
services/api-gateway/
├── internal/
│   ├── handlers/
│   │   └── auth_enhanced.go      # Handlers de autenticacao
│   ├── auth/
│   │   ├── password.go           # Servico de hash de senhas (Argon2id)
│   │   ├── session.go            # Gerenciamento de sessoes/refresh tokens
│   │   ├── rate_limiter.go       # Rate limiting por IP/usuario
│   │   └── jwt.go               # Servico JWT (existente)
│   └── models/
│       └── models.go            # Modelos de dados
├── migrations/
│   └── 001_create_users_fixed.* # Schema unificado
└── cmd/server/main.go
```

### Frontend (React + TypeScript)

```
web-mobile/web-app/src/
├── app/auth/
│   └── page.tsx                 # Pagina unificada de auth (login/registro)
├── shared/
│   ├── validation/
│   │   └── auth-schemas.ts      # Schemas Zod + validacao de senha
│   └── i18n/
│       └── config.ts            # Configuracao i18next
├── presentation/
│   ├── components/auth/
│   │   └── PasswordStrengthIndicator.tsx
│   └── hooks/
│       └── useAuth.ts           # Hook de autenticacao
└── infrastructure/services/
    └── AuthService.ts           # Servico de comunicacao com API
```

---

## Fluxo de Autenticacao

### 1. Registro de Usuario

```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend
    participant DB as Database

    U->>F: Preenche formulario de registro
    F->>F: Validacao client-side (Zod + zxcvbn)
    F->>B: POST /api/auth/register
    B->>B: Rate limiting check
    B->>B: Validacao server-side
    B->>B: Hash senha (Argon2id)
    B->>DB: Criar usuario
    B->>DB: Criar sessao
    B->>F: Access + Refresh tokens
    F->>F: Armazenar tokens
    F->>U: Redirecionar para dashboard
```

### 2. Login de Usuario

```mermaid
sequenceDiagram
    participant U as Usuario
    participant F as Frontend
    participant B as Backend
    participant DB as Database

    U->>F: Insere credenciais
    F->>F: Validacao basica
    F->>B: POST /api/auth/login
    B->>B: Rate limiting check
    B->>DB: Buscar usuario
    B->>B: Verificar senha (Argon2id/bcrypt)
    B->>DB: Criar sessao
    B->>F: Access + Refresh tokens
    F->>F: Armazenar tokens
    F->>U: Redirecionar para dashboard
```

### 3. Refresh Token

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    participant DB as Database

    F->>F: Access token expira
    F->>B: POST /api/auth/refresh
    B->>DB: Validar refresh token
    B->>DB: Atualizar sessao
    B->>F: Novo access token
    F->>F: Atualizar token armazenado
```

---

## Seguranca

### Hash de Senhas

**Argon2id** (recomendacao OWASP 2025):
- Memory: 64 MB
- Iterations: 3
- Parallelism: 4 threads
- Salt: 16 bytes aleatorios
- Output: 32 bytes

**Compatibilidade bcrypt**: Suporte a hashes legados com migracao gradual.

### Rate Limiting

**Configuracao padrao**:
- Max tentativas: 5
- Janela de tempo: 5 minutos
- Bloqueio: 15 minutos
- Chave: IP + User-Agent

**Implementacao**: Database-based com limpeza automatica.

### Validacao de Senha Forte

**Frontend (zxcvbn)**:
- Score minimo: 3 (de 0-4)
- Feedback em tempo real
- Estimativa de tempo para quebrar

**Backend**:
- Minimo 8 caracteres
- Maximo 128 caracteres
- Pelo menos: maiuscula, minuscula, numero, simbolo
- Blacklist de senhas comuns

### JWT Tokens

**Access Token**:
- Duracao: 15 minutos
- Payload: user_id, email, name
- Algoritmo: HS256

**Refresh Token**:
- Duracao: 30 dias
- Armazenamento: Hash SHA-256 no banco
- Rotacao: A cada uso (opcional)

---

## API Endpoints

### POST /api/auth/register

Registra um novo usuario.

**Request Body**:
```json
{
  "name": "João Silva",
  "email": "joao@example.com",
  "password": "MinhaSenh@Forte123!",
  "phone": "11999887766",
  "locale": "pt-BR",
  "timezone": "America/Sao_Paulo"
}
```

**Response (201)**:
```json
{
  "user": {
    "id": "uuid",
    "name": "João Silva",
    "email": "joao@example.com",
    "locale": "pt-BR",
    "timezone": "America/Sao_Paulo",
    "created_at": "2025-01-20T10:00:00Z"
  },
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "abc123def456..."
}
```

**Errors**:
- `400`: Dados invalidos ou senha fraca
- `409`: Email ja existe
- `429`: Rate limit excedido

### POST /api/auth/login

Autentica um usuario existente.

**Request Body**:
```json
{
  "email": "joao@example.com",
  "password": "MinhaSenh@Forte123!"
}
```

**Response (200)**:
```json
{
  "user": { /* dados do usuario */ },
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "abc123def456..."
}
```

**Errors**:
- `400`: Dados invalidos
- `401`: Credenciais incorretas
- `429`: Rate limit excedido

### POST /api/auth/refresh

Renova o access token usando refresh token.

**Request Body**:
```json
{
  "refresh_token": "abc123def456..."
}
```

**Response (200)**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors**:
- `400`: Dados invalidos
- `401`: Refresh token invalido ou expirado

### DELETE /api/auth/logout

Revoga a sessao atual.

**Request Body**:
```json
{
  "refresh_token": "abc123def456..."
}
```

**Response (200)**:
```json
{
  "message": "Logged out successfully"
}
```

---

## Configuracao

### Variaveis de Ambiente

**Backend**:
```bash
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/careai

# JWT
JWT_SECRET=your-super-secret-jwt-key-here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=720h

# Rate Limiting
RATE_LIMIT_MAX_ATTEMPTS=5
RATE_LIMIT_WINDOW=5m
RATE_LIMIT_BLOCK_DURATION=15m

# Server
PORT=8080
GIN_MODE=release
```

**Frontend**:
```bash
# API
NEXT_PUBLIC_API_URL=http://localhost:8080

# Features
NEXT_PUBLIC_ENABLE_REGISTRATION=true
NEXT_PUBLIC_ENABLE_SOCIAL_AUTH=false
NEXT_PUBLIC_DEFAULT_LOCALE=pt-BR
```

### Schema do Banco

**Tabela `users`**:
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    locale VARCHAR(10) DEFAULT 'pt-BR',
    timezone VARCHAR(50) DEFAULT 'UTC',
    email_verified_at TIMESTAMP WITH TIME ZONE,
    phone_verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Tabela `user_sessions`**:
```sql
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash VARCHAR(255) NOT NULL,
    device_info JSONB,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Tabela `rate_limits`**:
```sql
CREATE TABLE rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(255) NOT NULL UNIQUE,
    attempts INTEGER DEFAULT 0,
    blocked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## Testes

### Executar Testes

**Backend**:
```bash
cd services/api-gateway
go test ./internal/handlers -v
go test ./internal/auth -v
```

**Frontend**:
```bash
cd web-mobile/web-app
npm test                    # Testes unitarios
npm run test:e2e           # Testes E2E
npm run test:coverage      # Cobertura
```

### Cobertura de Testes

**Meta**: >= 85% de cobertura

**Areas cobertas**:
- ✅ Validacao de schemas (frontend)
- ✅ Handlers de autenticacao (backend)
- ✅ Servicos de seguranca (backend)
- ✅ Fluxos E2E completos
- ✅ Rate limiting
- ✅ Casos edge e erro

---

## Deployment

### 1. Aplicar Migrations

```powershell
# Windows PowerShell
.\scripts\apply-auth-migrations.ps1 -Environment prod
```

### 2. Testar Endpoints

```powershell
# Testar localmente
.\scripts\test-auth-endpoints.ps1 -BaseUrl http://localhost:8080
```

### 3. Deploy

**Backend (ECS/Fargate)**:
```bash
cd services/api-gateway
docker build -t careai/api-gateway .
# Push para ECR e deploy via SST
```

**Frontend (Vercel/Netlify)**:
```bash
cd web-mobile/web-app
npm run build
# Deploy automatico via Git push
```

---

## Monitoramento

### Metricas de Seguranca

**Alertas recomendados**:
- Taxa de tentativas de login falhadas > 10%
- Rate limiting ativado > 100x/hora
- Sessoes criadas > 1000/hora
- Tempo de resposta auth > 2s

**Logs estruturados**:
```json
{
  "level": "warn",
  "msg": "Invalid password attempt",
  "user_id": "uuid",
  "email": "user@example.com",
  "ip": "192.168.1.1",
  "timestamp": "2025-01-20T10:00:00Z"
}
```

### Dashboard

**Metricas importantes**:
- Registros por dia
- Logins por dia
- Taxa de sucesso de auth
- Sessoes ativas
- Rate limits ativados

---

## Roadmap Futuro

### Curto Prazo (1-2 meses)

- [ ] Verificacao de email
- [ ] Reset de senha por email
- [ ] Autenticacao de dois fatores (2FA)
- [ ] OAuth (Google, Apple, GitHub)

### Medio Prazo (3-6 meses)

- [ ] Auditoria de sessoes
- [ ] Deteccao de login suspeito
- [ ] Notificacoes de seguranca
- [ ] WebAuthn/Passkeys

### Longo Prazo (6+ meses)

- [ ] Single Sign-On (SSO)
- [ ] Federacao de identidade
- [ ] Compliance LGPD/GDPR
- [ ] Biometria mobile

---

## Troubleshooting

### Problemas Comuns

**1. Migrations falhando**:
```bash
# Verificar conexao com banco
psql $DATABASE_URL -c "SELECT version();"

# Reverter migration
migrate -path migrations -database $DATABASE_URL down 1
```

**2. Rate limiting muito agressivo**:
```sql
-- Limpar rate limits
DELETE FROM rate_limits WHERE blocked_until < NOW();
```

**3. JWT tokens invalidos**:
```bash
# Verificar secret
echo $JWT_SECRET | base64

# Regenerar secret
openssl rand -base64 32
```

**4. Senhas nao validando**:
```go
// Testar hash localmente
passwordService := auth.NewPasswordService()
hash, _ := passwordService.HashPassword("senha_teste")
valid, _ := passwordService.VerifyPassword("senha_teste", hash)
```

### Logs de Debug

**Habilitar logs detalhados**:
```bash
export LOG_LEVEL=debug
export GIN_MODE=debug
```

**Verificar logs de auth**:
```bash
# Backend
tail -f logs/api-gateway.log | grep "auth"

# Frontend
# Abrir DevTools > Console
localStorage.setItem('debug', 'auth:*')
```

---

## Suporte

Para duvidas ou problemas:

1. **Documentacao**: Consulte este arquivo primeiro
2. **Issues**: Abra issue no repositorio
3. **Logs**: Inclua logs relevantes
4. **Ambiente**: Especifique ambiente (dev/staging/prod)

**Contatos**:
- Tech Lead: [email]
- DevOps: [email]
- Seguranca: [email]
