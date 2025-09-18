# Auditoria de Seguranca e Autenticacao - CareAI

## Status Atual da Auditoria
**Data**: Janeiro 2025  
**Escopo**: Sistema completo de autenticacao (Backend Go + Frontend React)  
**Objetivo**: Identificar problemas de seguranca, inconsistencias e gaps funcionais

---

## RESUMO EXECUTIVO

O sistema CareAI possui uma implementacao funcional de autenticacao com JWT, mas apresenta varios problemas criticos de seguranca e inconsistencias arquiteturais que requerem atencao imediata.

### Status Geral
- **Backend Go**: Funcional mas com gaps de seguranca
- **Frontend React**: Implementado mas sem validacao robusta
- **Database**: Schema inconsistente entre migrations
- **Testes**: Ausentes para fluxos criticos

---

## PROBLEMAS IDENTIFICADOS

### CRITICOS (Quebram producao)

#### 1. Schema de Database Inconsistente
- **Problema**: Duas definicoes conflitantes de tabela `users`
  - `services/database/migrations/001_initial_schema.sql`: usa `encrypted_name` + `user_auth` separada
  - `services/api-gateway/migrations/001_create_users.up.sql`: usa `password_hash` direto
- **Impacto**: Falha na criacao/migracao do banco
- **Solucao**: Unificar schema em uma unica fonte

#### 2. Uso de bcrypt com DefaultCost
- **Problema**: `bcrypt.DefaultCost` (10 rounds) eh insuficiente para 2025
- **Localizacao**: `services/api-gateway/internal/handlers/auth.go:66`
- **Solucao**: Migrar para argon2id ou bcrypt com 12+ rounds

### ALTOS (Vulnerabilidades de seguranca)

#### 3. Ausencia de Rate Limiting
- **Problema**: Endpoints de login/registro sem protecao contra ataques de forca bruta
- **Impacto**: Vulneravel a ataques de credenciais
- **Solucao**: Implementar rate limiting com Redis

#### 4. JWT Secret Hardcoded
- **Problema**: JWT secret pode estar hardcoded ou em variavel de ambiente simples
- **Localizacao**: `services/api-gateway/internal/config/config.go`
- **Solucao**: Usar AWS Secrets Manager

#### 5. Senha sem Validacao de Forca
- **Frontend**: Validacao minima (6 caracteres)
- **Backend**: Nenhuma validacao de complexidade
- **Solucao**: Implementar zxcvbn com score >= 3

#### 6. Ausencia de Refresh Token Storage
- **Problema**: Refresh tokens nao sao armazenados/invalidados no backend
- **Impacto**: Tokens comprometidos nao podem ser revogados
- **Solucao**: Implementar blacklist/whitelist de tokens

### MEDIOS (Bugs funcionais)

#### 7. Validacao Frontend Inconsistente
- **Problema**: Validacao manual sem biblioteca robusta
- **Localizacao**: `web-mobile/web-app/src/app/auth/register/page.tsx`
- **Solucao**: Migrar para react-hook-form + Zod

#### 8. Tratamento de Erro Generico
- **Problema**: Mensagens de erro nao especificas para o usuario
- **Impacto**: UX ruim e dificuldade de debug
- **Solucao**: Implementar sistema de erros estruturado

#### 9. Ausencia de Internacionalizacao
- **Problema**: Mensagens hardcoded em portugues
- **Solucao**: Implementar react-i18next

### BAIXOS (Debito tecnico)

#### 10. Multiplas Dependencias de Validacao
- **Frontend**: Validacao manual + sem biblioteca
- **Backend**: validator/v10 sem configuracao customizada
- **Solucao**: Padronizar validacao

#### 11. Logs de Seguranca Insuficientes
- **Problema**: Falta de logs para tentativas de login falhadas
- **Solucao**: Implementar audit logging

---

## DEPENDENCIAS ATUAIS

### Backend (Go)
```go
// Seguranca
golang.org/x/crypto v0.15.0  // OK - versao recente
github.com/golang-jwt/jwt/v5 v5.0.0  // OK
github.com/go-playground/validator/v10 v10.15.5  // OK

// Faltantes
// - Rate limiting (redis)
// - Argon2 (golang.org/x/crypto/argon2)
// - AWS SDK para Secrets Manager
```

### Frontend (React)
```json
// Presentes
"react-hook-form": "^7.49.3"  // OK
"zod": "^3.22.4"  // OK - mas nao usado

// Faltantes para auth
// - zxcvbn (validacao de senha)
// - react-i18next (internacionalizacao)
// - js-cookie (gerenciamento seguro de cookies)
```

---

## ROADMAP DE CORRECOES

### FASE 1 - Correcoes Criticas (1-2 dias)
1. **Unificar Schema de Database**
   - Escolher uma versao (recomendado: api-gateway)
   - Remover migrations conflitantes
   - Testar migracao limpa

2. **Upgrade de Hash de Senha**
   - Implementar argon2id
   - Migrar senhas existentes gradualmente

### FASE 2 - Seguranca (2-3 dias)
3. **Rate Limiting**
   - Redis para controle de tentativas
   - Lockout progressivo (1min, 5min, 15min)

4. **JWT Security**
   - AWS Secrets Manager para chaves
   - Implementar refresh token storage

5. **Validacao de Senha Forte**
   - zxcvbn no frontend
   - Validacao backend correspondente

### FASE 3 - UX e Robustez (2 dias)
6. **Frontend Robusto**
   - react-hook-form + Zod
   - Tratamento de erro estruturado
   - Internacionalizacao basica

### FASE 4 - Testes e Monitoramento (2 dias)
7. **Suite de Testes**
   - Testes unitarios (auth handlers)
   - Testes de integracao (database)
   - Testes E2E (fluxo completo)

8. **Audit e Monitoring**
   - Logs estruturados
   - Metricas de seguranca

---

## ESTIMATIVAS

| Fase | Tempo | Complexidade | Prioridade |
|------|-------|-------------|-----------|
| Fase 1 | 1-2 dias | Media | Critica |
| Fase 2 | 2-3 dias | Alta | Alta |
| Fase 3 | 2 dias | Media | Media |
| Fase 4 | 2 dias | Alta | Media |
| **Total** | **7-9 dias** | - | - |

---

## PROXIMOS PASSOS

1. **Imediato**: Corrigir schema de database
2. **Curto prazo**: Implementar rate limiting e upgrade de hash
3. **Medio prazo**: Refatorar frontend com validacao robusta
4. **Longo prazo**: Suite completa de testes

---

## OBSERVACOES TECNICAS

### Pontos Positivos Encontrados
- Arquitetura Clean Architecture bem estruturada
- Separacao clara entre camadas
- Uso de JWT moderno (v5)
- Frontend com hooks bem organizados

### Pontos de Atencao
- Falta de padronizacao entre migrations
- Ausencia de testes automatizados
- Configuracao de ambiente nao documentada
- Falta de documentacao de API

---

**Auditoria realizada por**: Sistema automatizado  
**Revisao necessaria**: Sim, por especialista em seguranca  
**Proxima auditoria**: Apos implementacao das correcoes criticas
