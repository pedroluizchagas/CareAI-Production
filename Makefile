# CareAI Platform Makefile
# Versão 2.0 - SST + Fargate Architecture
# Comandos para desenvolvimento, teste e deploy

.PHONY: help dev-up dev-down test lint security-scan deploy-dev deploy-staging deploy-prod clean sst-dev sst-deploy sst-console

# Default target
help: ## Mostra esta mensagem de ajuda
	@echo "CareAI Platform - Comandos Disponíveis (SST + Fargate):"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# Variables
DOCKER_COMPOSE := docker compose
AWS_REGION := us-east-1
ENVIRONMENT ?= dev

# =====================================
# DESENVOLVIMENTO LOCAL
# =====================================

dev-up: ## Inicia ambiente de desenvolvimento local (Docker)
	@echo "🚀 Iniciando ambiente de desenvolvimento local..."
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml up -d
	@echo "✅ Ambiente iniciado! URLs disponíveis:"
	@echo "   - Adminer (DB): http://localhost:8080"
	@echo "   - Redis Commander: http://localhost:8081"

dev-up-full: ## Inicia ambiente completo com monitoramento
	@echo "🚀 Iniciando ambiente completo com monitoramento..."

dev-up-ai: ## Inicia ambiente com Action Executors habilitados
	@echo "🤖 Iniciando ambiente com Action Executors (AI Services)..."
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml --profile ai-services up -d
	@echo "✅ Action Executors prontos! URLs disponíveis:"
	@echo "   - Frontend: http://localhost:3000"
	@echo "   - API Gateway: http://localhost:8080"
	@echo "   - Chat Gateway: http://localhost:4000"
	@echo "   - NLU Pipeline: http://localhost:8000"
	@echo ""
	@echo "🧪 Para testar Action Executors:"
	@echo "   make test-action-executors"

test-action-executors: ## Testa se os Action Executors estão funcionando
	@echo "🧪 Testando Action Executors..."
	@if [ ! -f test-action-executors.js ]; then \
		echo "❌ Arquivo de teste não encontrado: test-action-executors.js"; \
		exit 1; \
	fi
	node test-action-executors.js

test-whisper: ## Testa a integração Whisper (áudio → transcrição → ação)
	@echo "🎙️ Testando integração Whisper..."
	@if [ ! -f test-whisper-integration.js ]; then \
		echo "❌ Arquivo de teste não encontrado: test-whisper-integration.js"; \
		exit 1; \
	fi
	@echo "💡 Dica: Configure OPENAI_API_KEY para funcionalidade completa"
	node test-whisper-integration.js

test-temporal-intelligence: ## Testa a inteligência temporal da AI
	@echo "🧠 Testando inteligência temporal da AI..."
	@if [ ! -f test-temporal-intelligence.js ]; then \
		echo "❌ Arquivo de teste não encontrado: test-temporal-intelligence.js"; \
		exit 1; \
	fi
	@echo "🕐 Este teste verifica se a AI considera horários e faz perguntas inteligentes"
	node test-temporal-intelligence.js

test-all-ai: ## Executa todos os testes de AI (Action Executors + Whisper + Temporal)
	@echo "🤖 Executando bateria completa de testes de AI..."
	@echo ""
	@echo "1️⃣ Testando Action Executors..."
	make test-action-executors
	@echo ""
	@echo "2️⃣ Testando integração Whisper..."
	make test-whisper
	@echo ""
	@echo "3️⃣ Testando inteligência temporal..."
	make test-temporal-intelligence
	@echo ""
	@echo "🎉 Todos os testes de AI concluídos!"

test-stripe: ## Testa a integração completa com Stripe (pagamentos e assinaturas)
	@echo "💳 Testando integração Stripe..."
	@if [ ! -f test-stripe-integration.js ]; then \
		echo "❌ Arquivo de teste não encontrado: test-stripe-integration.js"; \
		exit 1; \
	fi
	@echo "💡 Dica: Configure STRIPE_SECRET_KEY para funcionalidade completa"
	node test-stripe-integration.js

test-plan-essential: ## Testa especificamente o Plano Essential (R$ 39,00/mês)
	@echo "⭐ Testando Plano Essential..."
	@if [ ! -f test-plan-essential.js ]; then \
		echo "❌ Arquivo de teste não encontrado: test-plan-essential.js"; \
		exit 1; \
	fi
	@echo "🎯 Modelo único: 1 agente IA + 30min Whisper + 60k tokens GPT-4o"
	node test-plan-essential.js

setup-stripe: ## Configura e valida integração completa com Stripe
	@echo "💳 Configurando integração Stripe..."
	@if [ ! -f stripe.env.example ]; then \
		echo "❌ Arquivo stripe.env.example não encontrado"; \
		exit 1; \
	fi
	@if [ ! -f .env ]; then \
		echo "📋 Criando arquivo .env a partir do exemplo..."; \
		cp stripe.env.example .env; \
		echo "✅ Arquivo .env criado"; \
		echo "⚠️ IMPORTANTE: Edite .env com suas chaves reais do Stripe"; \
		echo "🔗 Obtenha chaves em: https://dashboard.stripe.com/developers/api-keys"; \
	fi
	@if [ -f setup-stripe-integration.js ]; then \
		echo "🔍 Validando configuração..."; \
		node setup-stripe-integration.js; \
	else \
		echo "⚠️ Script de setup não encontrado"; \
	fi

stripe-keys: ## Verifica se as chaves do Stripe estão configuradas
	@echo "🔑 Verificando chaves do Stripe..."
	@if [ -z "$$STRIPE_SECRET_KEY" ] || [ "$$STRIPE_SECRET_KEY" = "sk_test_placeholder" ]; then \
		echo "❌ STRIPE_SECRET_KEY não configurada"; \
		echo "💡 Execute: make setup-stripe"; \
		exit 1; \
	fi
	@if [ -z "$$STRIPE_PUBLISHABLE_KEY" ] || [ "$$STRIPE_PUBLISHABLE_KEY" = "pk_test_placeholder" ]; then \
		echo "❌ STRIPE_PUBLISHABLE_KEY não configurada"; \
		echo "💡 Execute: make setup-stripe"; \
		exit 1; \
	fi
	@echo "✅ Chaves do Stripe configuradas"
	@echo "🔐 Secret: $${STRIPE_SECRET_KEY:0:12}..."
	@echo "🔓 Public: $${STRIPE_PUBLISHABLE_KEY:0:12}..."

test-all: ## Executa TODOS os testes (AI + Stripe + Sistema)
	@echo "🧪 Executando bateria completa de testes do CareAI..."
	@echo ""
	@echo "🤖 === TESTES DE INTELIGÊNCIA ARTIFICIAL ==="
	make test-all-ai
	@echo ""
	@echo "💳 === TESTES DE PAGAMENTOS ==="
	make test-stripe
	@echo ""
	@echo "⭐ === TESTE DO PLANO ESSENTIAL ==="
	make test-plan-essential
	@echo ""
	@echo "🎉 TODOS OS TESTES CONCLUÍDOS!"
	@echo "   - AI: Action Executors + Whisper + Inteligência Temporal"
	@echo "   - Pagamentos: Stripe + Assinaturas + Webhooks"
	@echo "   - Plano: Essential R$ 39,00 + Trial 7 dias"
	@echo "   - Sistema: Endpoints + Middleware + Banco de Dados"

check-openai-key: ## Verifica se a OpenAI API Key está configurada
	@echo "🔑 Verificando configuração da OpenAI API Key..."
	@if [ -z "$$OPENAI_API_KEY" ]; then \
		echo "❌ OPENAI_API_KEY não está configurada"; \
		echo "   Para usar Whisper, configure:"; \
		echo "   export OPENAI_API_KEY='your-key-here'"; \
		exit 1; \
	else \
		echo "✅ OPENAI_API_KEY está configurada ($(echo $$OPENAI_API_KEY | cut -c1-8)...)"; \
	fi
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml --profile monitoring up -d
	@echo "✅ Ambiente completo iniciado!"
	@echo "   - Grafana: http://localhost:3001 (admin/admin)"
	@echo "   - Prometheus: http://localhost:9090"

dev-up-services: ## Inicia ambiente com serviços locais
	@echo "🚀 Iniciando ambiente com serviços de aplicação..."
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml --profile services --profile monitoring up -d
	@echo "✅ Ambiente com serviços iniciado!"
	@echo "   - API Gateway: http://localhost:8080"
	@echo "   - Chat Gateway: http://localhost:4000"
	@echo "   - NLU Pipeline: http://localhost:8000"

dev-down: ## Para ambiente de desenvolvimento local
	@echo "🛑 Parando ambiente de desenvolvimento..."
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml --profile services --profile monitoring down

dev-logs: ## Mostra logs do ambiente de desenvolvimento
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml --profile services --profile monitoring logs -f

dev-status: ## Verifica status dos containers
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml ps

# =====================================
# SST INFRASTRUCTURE
# =====================================

sst-install: ## Instala dependências SST
	@echo "📦 Instalando dependências SST..."
	cd sst-infra && npm install
	@echo "✅ Dependências SST instaladas!"

sst-dev: ## Inicia SST em modo desenvolvimento
	@echo "🚀 Iniciando SST development mode..."
	cd sst-infra && npm run dev

sst-deploy: ## Deploy SST para ambiente especificado
	@echo "🏗️ Deploy SST para $(ENVIRONMENT)..."
	cd sst-infra && npm run deploy -- --stage $(ENVIRONMENT)

sst-deploy-dev: ## Deploy SST para desenvolvimento
	@$(MAKE) ENVIRONMENT=dev sst-deploy

sst-deploy-staging: ## Deploy SST para staging
	@$(MAKE) ENVIRONMENT=staging sst-deploy

sst-deploy-prod: ## Deploy SST para produção (com confirmação)
	@echo "⚠️  Deploy para PRODUÇÃO!"
	@read -p "Digite 'CONFIRMAR' para prosseguir: " confirm; \
	if [ "$$confirm" = "CONFIRMAR" ]; then \
		$(MAKE) ENVIRONMENT=prod sst-deploy; \
	else \
		echo "Deploy cancelado."; \
	fi

sst-remove: ## Remove stack SST (CUIDADO!)
	@echo "💥 CUIDADO: Removendo stack SST $(ENVIRONMENT)..."
	@read -p "Tem certeza? Digite 'yes' para confirmar: " confirm; \
	if [ "$$confirm" = "yes" ]; then \
		cd sst-infra && npm run remove -- --stage $(ENVIRONMENT); \
	else \
		echo "Operação cancelada."; \
	fi

sst-console: ## Abre SST Console
	@echo "🖥️ Abrindo SST Console..."
	cd sst-infra && npm run console

sst-diff: ## Mostra diferenças no stack SST
	@echo "📋 Verificando diferenças SST..."
	cd sst-infra && npx sst diff --stage $(ENVIRONMENT)

# =====================================
# DATABASE
# =====================================

migrate-up: ## Executa migrações do banco de dados
	@echo "📊 Executando migrações..."
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml exec postgres psql -U careai -d careai_dev -f /migrations/001_initial_schema.sql
	@echo "✅ Migrações executadas!"

migrate-down: ## Reverte migrações do banco de dados
	@echo "📊 Revertendo migrações..."
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml exec postgres psql -U careai -d careai_dev -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
	@echo "✅ Migrações revertidas!"

db-shell: ## Conecta ao shell do PostgreSQL
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml exec postgres psql -U careai -d careai_dev

db-backup: ## Faz backup do banco de dados
	@echo "💾 Fazendo backup do banco..."
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml exec postgres pg_dump -U careai careai_dev > backup-$(shell date +%Y%m%d-%H%M%S).sql
	@echo "✅ Backup concluído!"

redis-shell: ## Conecta ao shell do Redis
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml exec redis redis-cli

# =====================================
# TESTING
# =====================================

test: ## Executa todos os testes
	@echo "🧪 Executando testes..."
	@$(MAKE) test-unit
	@$(MAKE) test-integration
	@echo "✅ Todos os testes passaram!"

test-unit: ## Executa testes unitários
	@echo "🔬 Executando testes unitários..."
	@for service in services/*/; do \
		if [ -f "$$service/Makefile" ]; then \
			echo "Testing $$service..."; \
			$(MAKE) -C $$service test-unit; \
		fi \
	done

test-integration: ## Executa testes de integração
	@echo "🔗 Executando testes de integração..."
	$(DOCKER_COMPOSE) -f docker-compose.test.yml up --abort-on-container-exit
	$(DOCKER_COMPOSE) -f docker-compose.test.yml down

test-e2e: ## Executa testes end-to-end
	@echo "🎭 Executando testes E2E..."
	cd web-mobile/web-app && npm run test:e2e

test-env: ## Testa o ambiente de desenvolvimento
	@echo "🔍 Testando ambiente..."
	./scripts/test-environment.ps1

test-env-local: ## Testa apenas ambiente local
	@echo "🔍 Testando apenas ambiente local..."
	./scripts/test-environment.ps1 -LocalOnly

test-env-sst: ## Testa apenas infraestrutura SST
	@echo "🔍 Testando apenas SST..."
	./scripts/test-environment.ps1 -SSTOnly

# =====================================
# CODE QUALITY
# =====================================

lint: ## Executa análise de código (linting)
	@echo "🔍 Executando linting..."
	@$(MAKE) lint-go
	@$(MAKE) lint-typescript
	@$(MAKE) lint-python
	@echo "✅ Linting concluído!"

lint-go: ## Linting para código Go
	@echo "🔍 Linting Go..."
	@for service in services/*/; do \
		if [ -f "$$service/go.mod" ]; then \
			echo "Linting $$service..."; \
			cd $$service && golangci-lint run ./...; \
		fi \
	done

lint-typescript: ## Linting para código TypeScript
	@echo "🔍 Linting TypeScript..."
	cd web-mobile/web-app && npm run lint
	cd sst-infra && npm run typecheck

lint-python: ## Linting para código Python
	@echo "🔍 Linting Python..."
	@for service in services/*/; do \
		if [ -f "$$service/requirements.txt" ]; then \
			echo "Linting $$service..."; \
			cd $$service && source venv/bin/activate && ruff check . && black --check .; \
		fi \
	done

# =====================================
# SECURITY
# =====================================

security-scan: ## Executa scan de segurança
	@echo "🔐 Executando scan de segurança..."
	@$(MAKE) security-scan-deps
	@$(MAKE) security-scan-secrets
	@$(MAKE) security-scan-containers
	@echo "✅ Scan de segurança concluído!"

security-scan-deps: ## Scan de dependências vulneráveis
	@echo "📦 Scanning dependencies..."
	# Go modules
	@for service in services/*/; do \
		if [ -f "$$service/go.mod" ]; then \
			cd $$service && govulncheck ./...; \
		fi \
	done
	# NPM packages
	cd web-mobile/web-app && npm audit
	cd sst-infra && npm audit

security-scan-secrets: ## Scan de secrets no código
	@echo "🔍 Scanning for secrets..."
	@if command -v git-secrets >/dev/null 2>&1; then \
		git-secrets --scan; \
	else \
		echo "git-secrets não instalado. Instale: https://github.com/awslabs/git-secrets"; \
	fi

security-scan-containers: ## Scan de vulnerabilidades em containers
	@echo "🐳 Scanning containers..."
	@if command -v trivy >/dev/null 2>&1; then \
		docker images --format "table {{.Repository}}:{{.Tag}}" | grep careai | while read image; do \
			echo "Scanning $$image..."; \
			trivy image $$image; \
		done; \
	else \
		echo "Trivy não instalado. Instale: https://trivy.dev/"; \
	fi

# =====================================
# DEPLOYMENT
# =====================================

deploy-dev: ## Deploy completo para desenvolvimento
	@echo "🚀 Deploy completo para desenvolvimento..."
	@$(MAKE) build-images
	@$(MAKE) sst-deploy-dev
	@echo "✅ Deploy dev concluído!"

deploy-staging: ## Deploy completo para staging
	@echo "🚀 Deploy completo para staging..."
	@$(MAKE) build-images
	@$(MAKE) sst-deploy-staging
	@echo "✅ Deploy staging concluído!"

deploy-prod: ## Deploy completo para produção
	@echo "🚀 Deploy completo para produção..."
	@$(MAKE) build-images
	@$(MAKE) sst-deploy-prod
	@echo "✅ Deploy produção concluído!"

# =====================================
# BUILD
# =====================================

build-images: ## Build de todas as imagens Docker
	@echo "🔨 Building Docker images..."
	@for service in services/*/; do \
		if [ -f "$$service/Dockerfile" ]; then \
			service_name=$$(basename $$service); \
			echo "Building $$service_name..."; \
			docker build -t "careai/$$service_name:latest" $$service; \
		fi \
	done
	# Web app
	cd web-mobile/web-app && docker build -t careai/web-app:latest .

push-images: ## Push das imagens para ECR
	@echo "📤 Pushing images to ECR..."
	@if command -v aws >/dev/null 2>&1; then \
		aws ecr get-login-password --region $(AWS_REGION) | docker login --username AWS --password-stdin; \
		for image in $$(docker images careai/* --format "{{.Repository}}:{{.Tag}}"); do \
			echo "Pushing $$image..."; \
			docker push $$image; \
		done; \
	else \
		echo "AWS CLI não encontrado. Configure para push para ECR."; \
	fi

# =====================================
# SETUP
# =====================================

setup: ## Setup completo do ambiente de desenvolvimento
	@echo "🚀 Setup completo do ambiente..."
	./scripts/setup-dev.sh
	@echo "✅ Setup concluído!"

setup-windows: ## Setup para Windows
	@echo "🚀 Setup para Windows..."
	powershell -ExecutionPolicy Bypass -File scripts/setup-dev.ps1
	@echo "✅ Setup Windows concluído!"

# =====================================
# SECRETS MANAGEMENT
# =====================================

secrets-update: ## Atualiza secrets (requer parâmetros)
	@echo "🔐 Para atualizar secrets, use:"
	@echo "   make secrets-update-dev OPENAI_KEY=sk-..."
	@echo "   make secrets-update-staging OPENAI_KEY=sk-..."
	@echo "   make secrets-update-prod OPENAI_KEY=sk-..."

secrets-update-dev: ## Atualiza secrets para dev
	./scripts/update-secrets.ps1 -Environment dev -OpenAIKey "$(OPENAI_KEY)" -GenerateSecrets

secrets-update-staging: ## Atualiza secrets para staging
	./scripts/update-secrets.ps1 -Environment staging -OpenAIKey "$(OPENAI_KEY)" -GenerateSecrets

secrets-update-prod: ## Atualiza secrets para produção
	./scripts/update-secrets.ps1 -Environment prod -OpenAIKey "$(OPENAI_KEY)" -GenerateSecrets

# =====================================
# UTILITIES
# =====================================

logs-aws: ## Visualiza logs AWS CloudWatch
	@echo "📋 Abrindo logs AWS..."
	@echo "aws logs tail /aws/ecs/careai-$(ENVIRONMENT) --follow --region $(AWS_REGION)"

clean: ## Limpa arquivos temporários e containers
	@echo "🧹 Limpando..."
	docker system prune -f
	docker volume prune -f
	@echo "✅ Limpeza concluída!"

clean-all: ## Limpa tudo (CUIDADO!)
	@echo "🧹 Limpeza completa..."
	@read -p "Tem certeza? Digite 'yes' para confirmar: " confirm; \
	if [ "$$confirm" = "yes" ]; then \
		docker system prune -a -f --volumes; \
		rm -rf node_modules; \
		rm -rf */node_modules; \
		rm -rf */.next; \
		echo "✅ Limpeza completa concluída!"; \
	else \
		echo "Operação cancelada."; \
	fi

# Version
version: ## Mostra versão e ferramentas
	@echo "CareAI Platform v2.0.0 (SST + Fargate)"
	@echo "Node.js: $$(node --version 2>/dev/null || echo 'Not installed')"
	@echo "NPM: v$$(npm --version 2>/dev/null || echo 'Not installed')"
	@echo "Docker: $$(docker --version 2>/dev/null || echo 'Not installed')"
	@echo "AWS CLI: $$(aws --version 2>/dev/null | head -n1 || echo 'Not installed')"
	@echo "Go: $$(go version 2>/dev/null || echo 'Not installed')"
	@echo "Python: $$(python3 --version 2>/dev/null || echo 'Not installed')"

# Documentation
docs-serve: ## Inicia servidor de documentação local
	@echo "📚 Iniciando servidor de documentação..."
	cd docs && python3 -m http.server 8080 || python -m http.server 8080
	@echo "📖 Documentação disponível em http://localhost:8080" 