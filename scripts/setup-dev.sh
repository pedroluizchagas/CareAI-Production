#!/bin/bash

# CareAI Platform - Setup de Desenvolvimento (Linux/Mac)
# Versão 3.0 - Atualizado para refletir estado real do projeto

set -e

# Variáveis
SKIP_DOCKER=false
SKIP_BACKEND=false

# Parse argumentos
while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-docker)
            SKIP_DOCKER=true
            shift
            ;;
        --skip-backend)
            SKIP_BACKEND=true
            shift
            ;;
        *)
            echo "Uso: $0 [--skip-docker] [--skip-backend]"
            exit 1
            ;;
    esac
done

# Funções para output colorido
info() { echo -e "\033[36m[INFO]\033[0m $1"; }
success() { echo -e "\033[32m[SUCCESS]\033[0m $1"; }
warning() { echo -e "\033[33m[WARNING]\033[0m $1"; }
error() { echo -e "\033[31m[ERROR]\033[0m $1"; }
step() { echo -e "\033[35m[STEP]\033[0m $1"; }

# Banner
echo "================================================"
echo "   CareAI Platform - Setup Linux/Mac (v3.0)   "
echo "   Protótipo Local + Integração Frontend       "
echo "================================================"
echo ""

# Função para verificar se comando existe
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Verificar pré-requisitos
step "Verificando pré-requisitos essenciais..."

MISSING_DEPS=false

# Node.js (obrigatório para frontend)
if ! command_exists node; then
    error "Node.js não encontrado. Instale: https://nodejs.org/"
    MISSING_DEPS=true
else
    NODE_VERSION=$(node --version)
    MAJOR_VERSION=$(echo $NODE_VERSION | sed 's/v//' | cut -d. -f1)
    if [ "$MAJOR_VERSION" -lt 18 ]; then
        error "Node.js v18+ requerido. Versão atual: $NODE_VERSION"
        MISSING_DEPS=true
    else
        success "Node.js: $NODE_VERSION"
    fi
fi

# NPM
if ! command_exists npm; then
    error "NPM não encontrado"
    MISSING_DEPS=true
else
    NPM_VERSION=$(npm --version)
    success "NPM: v$NPM_VERSION"
fi

# Docker (recomendado para database)
if ! command_exists docker && [ "$SKIP_DOCKER" != true ]; then
    warning "Docker não encontrado. Recomendado para PostgreSQL local"
    info "Instale: https://docs.docker.com/get-docker/"
else
    if command_exists docker; then
        DOCKER_VERSION=$(docker --version)
        success "Docker: $DOCKER_VERSION"
        
        # Verificar se Docker está rodando
        if ! docker ps >/dev/null 2>&1; then
            warning "Docker não está rodando. Inicie o Docker daemon."
        else
            success "Docker está rodando"
        fi
    fi
fi

# Go (para backend chat-gateway)
if ! command_exists go && [ "$SKIP_BACKEND" != true ]; then
    warning "Go não encontrado. Necessário para chat-gateway backend"
    info "Instale em: https://golang.org/dl/"
else
    if command_exists go; then
        GO_VERSION=$(go version)
        success "Go: $GO_VERSION"
    fi
fi

# Python (para NLU pipeline)
PYTHON_CMD=""
if command_exists python3; then
    PYTHON_CMD="python3"
elif command_exists python; then
    PYTHON_CMD="python"
fi

if [ -z "$PYTHON_CMD" ] && [ "$SKIP_BACKEND" != true ]; then
    warning "Python não encontrado. Necessário para NLU Pipeline"
    info "Instale em: https://www.python.org/downloads/"
else
    if [ -n "$PYTHON_CMD" ]; then
        PYTHON_VERSION=$($PYTHON_CMD --version)
        success "Python: $PYTHON_VERSION"
    fi
fi

if [ "$MISSING_DEPS" = true ]; then
    error "Dependências obrigatórias não encontradas. Instale-as e execute novamente."
    exit 1
fi

# Verificar se estamos no diretório correto
if [ ! -d "web-mobile" ] && [ ! -d "services" ]; then
    error "Execute este script na raiz do projeto CareAI"
    exit 1
fi

success "Pré-requisitos verificados com sucesso!"

# 1. INSTALAR DEPENDÊNCIAS FRONTEND
step "1. Instalando dependências do Frontend (Next.js)..."

if [ -f "web-mobile/web-app/package.json" ]; then
    cd web-mobile/web-app
    info "Instalando dependências do frontend..."
    npm install
    success "Dependências do frontend instaladas com sucesso!"
    cd - >/dev/null
else
    warning "web-mobile/web-app/package.json não encontrado"
fi

# 2. INSTALAR DEPENDÊNCIAS GO BACKEND
if command_exists go && [ "$SKIP_BACKEND" != true ]; then
    step "2. Instalando dependências dos serviços Go..."
    
    for service_dir in services/*/; do
        if [ -f "$service_dir/go.mod" ]; then
            service_name=$(basename "$service_dir")
            info "Instalando dependências Go para $service_name..."
            cd "$service_dir"
            go mod download
            go mod tidy
            success "Dependências Go instaladas para $service_name"
            cd - >/dev/null
        fi
    done
else
    info "Go não encontrado ou backend pulado"
fi

# 3. INSTALAR DEPENDÊNCIAS PYTHON BACKEND
if [ -n "$PYTHON_CMD" ] && [ "$SKIP_BACKEND" != true ]; then
    step "3. Instalando dependências dos serviços Python..."
    
    for service_dir in services/*/; do
        if [ -f "$service_dir/requirements.txt" ]; then
            service_name=$(basename "$service_dir")
            info "Instalando dependências Python para $service_name..."
            cd "$service_dir"
            
            # Criar virtual environment se não existir
            if [ ! -d "venv" ]; then
                info "Criando virtual environment..."
                $PYTHON_CMD -m venv venv
            fi
            
            # Ativar virtual environment
            if [ -f "venv/bin/activate" ]; then
                source venv/bin/activate
                info "Virtual environment ativado"
            fi
            
            # Instalar dependências
            $PYTHON_CMD -m pip install --upgrade pip
            $PYTHON_CMD -m pip install -r requirements.txt
            success "Dependências Python instaladas para $service_name"
            cd - >/dev/null
        fi
    done
else
    info "Python não encontrado ou backend pulado"
fi

# 4. CONFIGURAR VARIÁVEIS DE AMBIENTE
step "4. Configurando variáveis de ambiente..."

# 4a. Arquivo .env principal
if [ ! -f ".env.local" ]; then
    info "Criando .env.local para desenvolvimento..."
    
    cat > .env.local << 'EOF'
# CareAI Development Environment (Local)
NODE_ENV=development
ENVIRONMENT=dev

# Database (PostgreSQL Local via Docker)
DATABASE_URL=postgresql://careai:careai_dev_password@localhost:5432/careai_dev

# OpenAI API (ADICIONE SUA CHAVE AQUI!)
OPENAI_API_KEY=

# Serviços Backend
CHAT_GATEWAY_URL=http://localhost:4000
NLU_PIPELINE_URL=http://localhost:8000

# Frontend
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_CHAT_GATEWAY_URL=ws://localhost:4000/ws
NEXT_PUBLIC_NLU_PIPELINE_URL=http://localhost:8000
NEXT_PUBLIC_ENV=development
NEXT_PUBLIC_ENABLE_API_INTEGRATION=true
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_DEBUG_API=true

# Ports
API_PORT=4000
WEB_APP_PORT=3000
NLU_PIPELINE_PORT=8000

# Development Features
LOG_LEVEL=debug
EOF
    
    success ".env.local criado"
else
    info ".env.local já existe"
fi

# 4b. Arquivo .env para frontend
FRONTEND_ENV_PATH="web-mobile/web-app/.env.local"
if [ ! -f "$FRONTEND_ENV_PATH" ]; then
    info "Criando .env.local para frontend..."
    
    cat > "$FRONTEND_ENV_PATH" << 'EOF'
# CareAI Frontend - Backend Integration
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_CHAT_GATEWAY_URL=ws://localhost:4000/ws
NEXT_PUBLIC_NLU_PIPELINE_URL=http://localhost:8000
NEXT_PUBLIC_ENV=development
NEXT_PUBLIC_ENABLE_API_INTEGRATION=true
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_ENABLE_MOCK_FALLBACK=true
NEXT_PUBLIC_API_TIMEOUT=10000
NEXT_PUBLIC_DEBUG_API=true
NEXT_PUBLIC_DEBUG_WEBSOCKET=true
NEXT_PUBLIC_AUTH_ENABLED=false
EOF
    
    success "Frontend .env.local criado"
else
    info "Frontend .env.local já existe"
fi

# 5. CONFIGURAR DOCKER COMPOSE (se Docker disponível)
if command_exists docker && [ "$SKIP_DOCKER" != true ]; then
    step "5. Iniciando serviços Docker (PostgreSQL)..."
    
    if docker ps >/dev/null 2>&1; then
        info "Iniciando PostgreSQL via Docker Compose..."
        docker-compose -f docker-compose.dev.yml up -d postgres
        
        # Aguardar PostgreSQL ficar pronto
        info "Aguardando PostgreSQL ficar pronto..."
        sleep 5
        
        # Verificar se PostgreSQL está rodando
        PG_CONTAINER=$(docker ps --filter "name=postgres" --format "{{.Names}}" | head -n1)
        if [ -n "$PG_CONTAINER" ]; then
            success "PostgreSQL está rodando: $PG_CONTAINER"
        else
            warning "PostgreSQL pode não ter iniciado corretamente"
        fi
    else
        warning "Docker não está rodando"
    fi
else
    info "Docker não disponível, usando configurações locais"
fi

# 6. CRIAR ESTRUTURA DE DIRETÓRIOS
step "6. Criando estrutura de diretórios..."

mkdir -p data/postgres logs tmp

success "Estrutura de diretórios criada"

# 7. EXECUTAR SETUP DE INTEGRAÇÃO FRONTEND
step "7. Executando setup de integração frontend..."

if [ -f "web-mobile/web-app/setup-integration.js" ]; then
    cd web-mobile/web-app
    info "Executando setup de integração..."
    node setup-integration.js
    success "Setup de integração executado"
    cd - >/dev/null
else
    warning "Script de integração não encontrado"
fi

# INSTRUÇÕES FINAIS
echo ""
echo "================================================"
echo "           SETUP CONCLUÍDO COM SUCESSO!        "
echo "================================================"
echo ""

success "Próximos passos para começar o desenvolvimento:"
echo ""

info "1. 🔑 Configure sua chave OpenAI:"
echo "   nano .env.local"
echo "   # Edite OPENAI_API_KEY=sua-chave-aqui"
echo ""

info "2. 🚀 Inicie os serviços backend (3 terminais):"
echo "   # Terminal 1: Chat Gateway (Go)"
echo "   cd services/chat-gateway && go run main.go"
echo ""
echo "   # Terminal 2: NLU Pipeline (Python)"
echo "   cd services/nlu-pipeline && python main.py"
echo ""
echo "   # Terminal 3: Frontend (Next.js)"
echo "   cd web-mobile/web-app && npm run dev"
echo ""

info "3. 🌐 URLs importantes:"
echo "   - Frontend: http://localhost:3000"
echo "   - Demo Integração: http://localhost:3000/integration-demo"
echo "   - Chat Gateway: http://localhost:4000/health"
echo "   - NLU Pipeline: http://localhost:8000/health"
echo "   - Adminer (DB): http://localhost:8080"
echo ""

info "4. 🧪 Testar integração:"
echo "   curl http://localhost:4000/health"
echo "   curl http://localhost:8000/health"
echo ""

warning "⚠️  IMPORTANTE:"
echo "   - Adicione sua OPENAI_API_KEY no .env.local"
echo "   - Verifique se PostgreSQL está rodando (Docker)"
echo "   - Teste a página de demo para validar integração"
echo ""

info "📚 Para mais informações:"
echo "   - Guia rápido: GETTING-STARTED.md"
echo "   - Roadmap: ROADMAP.md"
echo "   - Documentação: docs/"
echo ""

success "Ambiente de desenvolvimento CareAI configurado! 🎉" 