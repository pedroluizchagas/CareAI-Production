# CareAI Platform - Setup de Desenvolvimento (Windows PowerShell)
# Versão 3.0 - Atualizado para refletir estado real do projeto

param(
    [switch]$SkipDocker,
    [switch]$SkipDependencies,
    [switch]$SkipBackend
)

# Configurar política de execução se necessário
if ((Get-ExecutionPolicy) -eq 'Restricted') {
    Write-Warning "Política de execução restrita detectada. Execute como Admin e rode:"
    Write-Warning "Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser"
    exit 1
}

# Funções para output colorido
function Write-Info($Message) { Write-Host "[INFO] $Message" -ForegroundColor Cyan }
function Write-Success($Message) { Write-Host "[SUCCESS] $Message" -ForegroundColor Green }
function Write-Warning($Message) { Write-Host "[WARNING] $Message" -ForegroundColor Yellow }
function Write-Error($Message) { Write-Host "[ERROR] $Message" -ForegroundColor Red }
function Write-Step($Message) { Write-Host "[STEP] $Message" -ForegroundColor Magenta }

# Banner
Write-Host "================================================" -ForegroundColor Blue
Write-Host "   CareAI Platform - Setup Windows (v3.0)     " -ForegroundColor Blue  
Write-Host "   Protótipo Local + Integração Frontend       " -ForegroundColor Blue
Write-Host "================================================" -ForegroundColor Blue
Write-Host ""

# Função para verificar se comando existe
function Test-Command {
    param([string]$Command)
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

# Verificar pré-requisitos
Write-Step "Verificando pré-requisitos essenciais..."

$MissingDeps = $false

# Node.js (obrigatório para frontend)
if (!(Test-Command "node")) {
    Write-Error "Node.js não encontrado. Instale: https://nodejs.org/"
    $MissingDeps = $true
} else {
    $nodeVersion = node --version
    $majorVersion = [int]($nodeVersion.Replace("v", "").Split(".")[0])
    if ($majorVersion -lt 18) {
        Write-Error "Node.js v18+ requerido. Versão atual: $nodeVersion"
        $MissingDeps = $true
    } else {
        Write-Success "Node.js: $nodeVersion"
    }
}

# NPM
if (!(Test-Command "npm")) {
    Write-Error "NPM não encontrado"
    $MissingDeps = $true
} else {
    $npmVersion = npm --version
    Write-Success "NPM: v$npmVersion"
}

# Docker (recomendado para database)
if (!(Test-Command "docker") -and !$SkipDocker) {
    Write-Warning "Docker não encontrado. Recomendado para PostgreSQL local"
    Write-Info "Instale: https://docs.docker.com/desktop/windows/"
} else {
    if (Test-Command "docker") {
        try {
            $dockerVersion = docker --version
            Write-Success "Docker: $dockerVersion"
            
            # Verificar se Docker está rodando
            docker ps 2>$null | Out-Null
            if ($LASTEXITCODE -ne 0) {
                Write-Warning "Docker não está rodando. Inicie o Docker Desktop."
            } else {
                Write-Success "Docker está rodando"
            }
        }
        catch {
            Write-Warning "Erro ao verificar Docker"
        }
    }
}

# Go (para backend chat-gateway)
if (!(Test-Command "go") -and !$SkipBackend) {
    Write-Warning "Go não encontrado. Necessário para chat-gateway backend"
    Write-Info "Instale em: https://golang.org/dl/"
} else {
    if (Test-Command "go") {
        $goVersion = go version
        Write-Success "Go: $goVersion"
    }
}

# Python (para NLU pipeline) - Usando Python 3.12
$pythonCmd = ""
$pythonVersion = ""

# Verificar se Python 3.12 está disponível via Python Launcher
if (Test-Command "py") {
    try {
        $pythonVersion = py -3.12 --version 2>$null
        if ($pythonVersion) {
            $pythonCmd = "py -3.12"
            Write-Success "Python 3.12: $pythonVersion"
        } else {
            Write-Warning "Python 3.12 não encontrado via Python Launcher"
        }
    } catch {
        Write-Warning "Erro ao verificar Python 3.12"
    }
}

# Fallback para versões genéricas (menos preferível)
if ($pythonCmd -eq "") {
    if (Test-Command "python") {
        $pythonCmd = "python"
        $pythonVersion = & $pythonCmd --version
        Write-Warning "Usando Python genérico: $pythonVersion (Python 3.12 recomendado)"
    } elseif (Test-Command "python3") {
        $pythonCmd = "python3"
        $pythonVersion = & $pythonCmd --version
        Write-Warning "Usando Python3 genérico: $pythonVersion (Python 3.12 recomendado)"
    }
}

if ($pythonCmd -eq "" -and !$SkipBackend) {
    Write-Error "Python não encontrado. Instale Python 3.12 em: https://www.python.org/downloads/"
    Write-Info "Após instalar, execute: py -3.12 --version para verificar"
}

if ($MissingDeps) {
    Write-Error "Dependências obrigatórias não encontradas. Instale-as e execute novamente."
    exit 1
}

# Verificar se estamos no diretório correto
if (!(Test-Path "web-mobile") -and !(Test-Path "services")) {
    Write-Error "Execute este script na raiz do projeto CareAI"
    exit 1
}

Write-Success "Pré-requisitos verificados com sucesso!"

# 1. INSTALAR DEPENDÊNCIAS FRONTEND
Write-Step "1. Instalando dependências do Frontend (Next.js)..."

if (Test-Path "web-mobile/web-app/package.json") {
    Push-Location "web-mobile/web-app"
    try {
        Write-Info "Instalando dependências do frontend..."
        npm install
        Write-Success "Dependências do frontend instaladas com sucesso!"
    }
    catch {
        Write-Error "Erro ao instalar dependências do frontend: $_"
    }
    finally {
        Pop-Location
    }
} else {
    Write-Warning "web-mobile/web-app/package.json não encontrado"
}

# 2. INSTALAR DEPENDÊNCIAS GO BACKEND
if ((Test-Command "go") -and !$SkipBackend) {
    Write-Step "2. Instalando dependências dos serviços Go..."
    
    $goServices = Get-ChildItem -Path "services" -Directory | Where-Object { Test-Path "$($_.FullName)/go.mod" }
    
    foreach ($service in $goServices) {
        Write-Info "Instalando dependências Go para $($service.Name)..."
        Push-Location $service.FullName
        try {
            go mod download
            go mod tidy
            Write-Success "Dependências Go instaladas para $($service.Name)"
        }
        catch {
            Write-Warning "Erro ao instalar dependências Go para $($service.Name): $_"
        }
        finally {
            Pop-Location
        }
    }
} else {
    Write-Info "Go não encontrado ou backend pulado"
}

# 3. INSTALAR DEPENDÊNCIAS PYTHON BACKEND
if (($pythonCmd -ne "") -and !$SkipBackend) {
    Write-Step "3. Instalando dependências dos serviços Python..."
    
    $pythonServices = Get-ChildItem -Path "services" -Directory | Where-Object { Test-Path "$($_.FullName)/requirements.txt" }
    
    foreach ($service in $pythonServices) {
        Write-Info "Instalando dependências Python para $($service.Name)..."
        Push-Location $service.FullName
        try {
            # Criar virtual environment se não existir
            if (!(Test-Path "venv")) {
                Write-Info "Criando virtual environment com Python 3.12..."
                & $pythonCmd -m venv venv
            }
            
            # Ativar virtual environment
            if (Test-Path "venv/Scripts/Activate.ps1") {
                . "venv/Scripts/Activate.ps1"
                Write-Info "Virtual environment ativado"
                
                # Verificar se está usando a versão correta do Python
                $venvPythonVersion = python --version
                Write-Info "Python no venv: $venvPythonVersion"
            }
            
            # Instalar dependências (usar python diretamente no venv ativo)
            python -m pip install --upgrade pip
            python -m pip install -r requirements.txt
            Write-Success "Dependências Python instaladas para $($service.Name)"
        }
        catch {
            Write-Warning "Erro ao instalar dependências Python para $($service.Name): $_"
        }
        finally {
            Pop-Location
        }
    }
} else {
    Write-Info "Python não encontrado ou backend pulado"
}

# 4. CONFIGURAR VARIÁVEIS DE AMBIENTE
Write-Step "4. Configurando variáveis de ambiente..."

# 4a. Arquivo .env principal
if (!(Test-Path ".env.local")) {
    Write-Info "Criando .env.local para desenvolvimento..."
    
    $envContent = @"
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

# Windows specific
COMPOSE_CONVERT_WINDOWS_PATHS=1
"@
    
    Set-Content -Path ".env.local" -Value $envContent -Encoding UTF8
    Write-Success ".env.local criado"
} else {
    Write-Info ".env.local já existe"
}

# 4b. Arquivo .env para frontend
$frontendEnvPath = "web-mobile/web-app/.env.local"
if (!(Test-Path $frontendEnvPath)) {
    Write-Info "Criando .env.local para frontend..."
    
    $frontendEnvContent = @"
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
"@
    
    Set-Content -Path $frontendEnvPath -Value $frontendEnvContent -Encoding UTF8
    Write-Success "Frontend .env.local criado"
} else {
    Write-Info "Frontend .env.local já existe"
}

# 5. CONFIGURAR DOCKER COMPOSE (se Docker disponível)
if ((Test-Command "docker") -and !$SkipDocker) {
    Write-Step "5. Iniciando serviços Docker (PostgreSQL)..."
    
    try {
        docker ps > $null 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Info "Iniciando PostgreSQL via Docker Compose..."
            docker-compose -f docker-compose.dev.yml up -d postgres
            
            # Aguardar PostgreSQL ficar pronto
            Write-Info "Aguardando PostgreSQL ficar pronto..."
            Start-Sleep -Seconds 5
            
            # Verificar se PostgreSQL está rodando
            $pgContainer = docker ps --filter "name=postgres" --format "{{.Names}}"
            if ($pgContainer) {
                Write-Success "PostgreSQL está rodando: $pgContainer"
            } else {
                Write-Warning "PostgreSQL pode não ter iniciado corretamente"
            }
        } else {
            Write-Warning "Docker não está rodando"
        }
    }
    catch {
        Write-Warning "Erro ao iniciar serviços Docker: $_"
    }
} else {
    Write-Info "Docker não disponível, usando configurações locais"
}

# 6. CRIAR ESTRUTURA DE DIRETÓRIOS
Write-Step "6. Criando estrutura de diretórios..."

$directories = @(
    "data/postgres",
    "logs",
    "tmp"
)

foreach ($dir in $directories) {
    if (!(Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
}

Write-Success "Estrutura de diretórios criada"

# 7. EXECUTAR SETUP DE INTEGRAÇÃO FRONTEND
Write-Step "7. Executando setup de integração frontend..."

if (Test-Path "web-mobile/web-app/setup-integration.js") {
    Push-Location "web-mobile/web-app"
    try {
        Write-Info "Executando setup de integração..."
        node setup-integration.js
        Write-Success "Setup de integração executado"
    }
    catch {
        Write-Warning "Erro no setup de integração: $_"
    }
    finally {
        Pop-Location
    }
} else {
    Write-Warning "Script de integração não encontrado"
}

# INSTRUÇÕES FINAIS
Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "           SETUP CONCLUÍDO COM SUCESSO!        " -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""

Write-Success "Próximos passos para começar o desenvolvimento:"
Write-Host ""

Write-Info "1. Configure sua chave OpenAI:"
Write-Host "   notepad .env.local" -ForegroundColor Gray
Write-Host "   # Edite OPENAI_API_KEY=sua-chave-aqui" -ForegroundColor Gray
Write-Host ""

Write-Info "2. Inicie os serviços backend (3 terminais):"
Write-Host "   # Terminal 1: Chat Gateway (Go)" -ForegroundColor Gray
Write-Host "   cd services/chat-gateway && go run main.go" -ForegroundColor Gray
Write-Host ""
Write-Host "   # Terminal 2: NLU Pipeline (Python)" -ForegroundColor Gray
Write-Host "   cd services/nlu-pipeline && python main.py" -ForegroundColor Gray
Write-Host ""
Write-Host "   # Terminal 3: Frontend (Next.js)" -ForegroundColor Gray
Write-Host "   cd web-mobile/web-app && npm run dev" -ForegroundColor Gray
Write-Host ""

Write-Info "3. URLs importantes:"
Write-Host "   - Frontend: http://localhost:3000" -ForegroundColor Gray
Write-Host "   - Demo Integração: http://localhost:3000/integration-demo" -ForegroundColor Gray
Write-Host "   - Chat Gateway: http://localhost:4000/health" -ForegroundColor Gray
Write-Host "   - NLU Pipeline: http://localhost:8000/health" -ForegroundColor Gray
Write-Host "   - Adminer (DB): http://localhost:8080" -ForegroundColor Gray
Write-Host ""

Write-Info "4. Testar integração:"
Write-Host "   curl http://localhost:4000/health" -ForegroundColor Gray
Write-Host "   curl http://localhost:8000/health" -ForegroundColor Gray
Write-Host ""

Write-Warning "IMPORTANTE:"
Write-Host "   - Adicione sua OPENAI_API_KEY no .env.local" -ForegroundColor Yellow
Write-Host "   - Verifique se PostgreSQL está rodando (Docker)" -ForegroundColor Yellow
Write-Host "   - Teste a página de demo para validar integração" -ForegroundColor Yellow
Write-Host ""

Write-Info "Para mais informações:"
Write-Host "   - Guia rápido: GETTING-STARTED.md" -ForegroundColor Gray
Write-Host "   - Roadmap: ROADMAP.md" -ForegroundColor Gray
Write-Host "   - Documentação: docs/" -ForegroundColor Gray
Write-Host ""

Write-Success "Ambiente de desenvolvimento CareAI configurado com sucesso!"
