# CareAI Platform - Script de Deploy Local (Windows PowerShell)
# Versão 3.0 - Atualizado para estado atual do projeto

param(
    [string]$Environment = "local",
    [switch]$BuildImages,
    [switch]$SkipTests,
    [switch]$Force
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
Write-Host "   CareAI Platform - Deploy Local (v3.0)      " -ForegroundColor Blue  
Write-Host "   Docker Compose + Integração                " -ForegroundColor Blue
Write-Host "================================================" -ForegroundColor Blue
Write-Host ""

# Verificar ambiente
$ValidEnvironments = @("local", "dev", "staging")
if ($Environment -notin $ValidEnvironments) {
    Write-Error "Ambiente inválido: $Environment"
    Write-Info "Ambientes válidos: $($ValidEnvironments -join ', ')"
    exit 1
}

Write-Info "Ambiente selecionado: $Environment"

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
Write-Step "Verificando pré-requisitos para deploy..."

if (!(Test-Command "docker")) {
    Write-Error "Docker não encontrado. Instale: https://docs.docker.com/desktop/windows/"
    exit 1
}

if (!(Test-Command "docker-compose")) {
    Write-Error "Docker Compose não encontrado"
    exit 1
}

if (!(Test-Path "docker-compose.dev.yml")) {
    Write-Error "Arquivo docker-compose.dev.yml não encontrado"
    exit 1
}

# Verificar se Docker está rodando
try {
    docker ps | Out-Null
    Write-Success "Docker está rodando"
}
catch {
    Write-Error "Docker não está rodando. Inicie o Docker Desktop."
    exit 1
}

# Verificar se estamos no diretório correto
if (!(Test-Path "web-mobile") -or !(Test-Path "services")) {
    Write-Error "Execute este script na raiz do projeto CareAI"
    exit 1
}

Write-Success "Pré-requisitos verificados!"

# 1. EXECUTAR TESTES (se não foi pulado)
if (!$SkipTests) {
    Write-Step "1. Executando testes..."
    
    # Testar frontend
    if (Test-Path "web-mobile/web-app/package.json") {
        Push-Location "web-mobile/web-app"
        try {
            Write-Info "Executando testes do frontend..."
            if (Test-Path "jest.config.js") {
                npm test -- --passWithNoTests --watchAll=false
            } else {
                Write-Info "Nenhum teste configurado para frontend"
            }
        }
        catch {
            if (!$Force) {
                Write-Error "Testes do frontend falharam. Use -Force para ignorar."
                exit 1
            } else {
                Write-Warning "Testes falharam mas continuando devido a -Force"
            }
        }
        finally {
            Pop-Location
        }
    }
    
    Write-Success "Testes concluídos"
} else {
    Write-Info "Pulando testes (-SkipTests)"
}

# 2. BUILD DAS IMAGENS (se solicitado)
if ($BuildImages) {
    Write-Step "2. Construindo imagens Docker..."
    
    try {
        Write-Info "Parando containers existentes..."
        docker-compose -f docker-compose.dev.yml down
        
        Write-Info "Construindo imagens..."
        docker-compose -f docker-compose.dev.yml build --no-cache
        
        Write-Success "Imagens construídas com sucesso"
    }
    catch {
        Write-Error "Erro ao construir imagens: $_"
        exit 1
    }
} else {
    Write-Info "Pulando build de imagens (use -BuildImages para construir)"
}

# 3. CONFIGURAR VARIÁVEIS DE AMBIENTE
Write-Step "3. Configurando variáveis de ambiente para $Environment..."

$EnvFile = ".env.$Environment"
if ($Environment -eq "local") {
    $EnvFile = ".env.local"
}

if (!(Test-Path $EnvFile)) {
    Write-Warning "Arquivo $EnvFile não encontrado. Criando arquivo padrão..."
    
    $envContent = @"
# CareAI Environment - $Environment
NODE_ENV=$Environment
ENVIRONMENT=$Environment

# Database
DATABASE_URL=postgresql://careai:careai_dev_password@postgres:5432/careai_dev

# OpenAI API
OPENAI_API_KEY=

# Services
CHAT_GATEWAY_URL=http://chat-gateway:4000
NLU_PIPELINE_URL=http://nlu-pipeline:8000

# Frontend
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_CHAT_GATEWAY_URL=ws://localhost:4000/ws
NEXT_PUBLIC_NLU_PIPELINE_URL=http://localhost:8000
NEXT_PUBLIC_ENV=$Environment
NEXT_PUBLIC_ENABLE_API_INTEGRATION=true

# Ports
API_PORT=4000
WEB_APP_PORT=3000
NLU_PIPELINE_PORT=8000

# Logs
LOG_LEVEL=info
"@
    
    Set-Content -Path $EnvFile -Value $envContent -Encoding UTF8
    Write-Success "Arquivo $EnvFile criado"
    Write-Warning "IMPORTANTE: Configure OPENAI_API_KEY no arquivo $EnvFile"
}

# 4. PARAR SERVIÇOS EXISTENTES
Write-Step "4. Parando serviços existentes..."

try {
    docker-compose -f docker-compose.dev.yml down
    Write-Success "Serviços parados"
}
catch {
    Write-Warning "Erro ao parar serviços: $_"
}

# 5. INICIAR SERVIÇOS
Write-Step "5. Iniciando serviços Docker..."

try {
    # Copiar arquivo de ambiente
    Copy-Item $EnvFile ".env" -Force
    
    Write-Info "Iniciando infraestrutura (PostgreSQL)..."
    docker-compose -f docker-compose.dev.yml up -d postgres
    
    # Aguardar PostgreSQL ficar pronto
    Write-Info "Aguardando PostgreSQL ficar pronto..."
    $attempts = 0
    $maxAttempts = 30
    
    do {
        Start-Sleep -Seconds 2
        $attempts++
        $pgReady = docker-compose -f docker-compose.dev.yml exec -T postgres pg_isready -U careai 2>$null
    } while ($LASTEXITCODE -ne 0 -and $attempts -lt $maxAttempts)
    
    if ($attempts -ge $maxAttempts) {
        Write-Error "PostgreSQL não ficou pronto em tempo hábil"
        exit 1
    }
    
    Write-Success "PostgreSQL está pronto"
    
    # Executar migrações se existirem
    if (Test-Path "services/database/migrations") {
        Write-Info "Executando migrações de banco..."
        # TODO: Implementar migrações quando necessário
    }
    
    Write-Success "Deploy local concluído!"
    
}
catch {
    Write-Error "Erro no deploy: $_"
    exit 1
}

# 6. VERIFICAR STATUS DOS SERVIÇOS
Write-Step "6. Verificando status dos serviços..."

try {
    $containers = docker-compose -f docker-compose.dev.yml ps
    Write-Info "Status dos containers:"
    Write-Host $containers
    
    # Verificar se PostgreSQL está saudável
    $pgStatus = docker-compose -f docker-compose.dev.yml ps postgres | Select-String "Up"
    if ($pgStatus) {
        Write-Success "PostgreSQL: Funcionando"
    } else {
        Write-Warning "PostgreSQL: Problema detectado"
    }
    
}
catch {
    Write-Warning "Erro ao verificar status: $_"
}

# 7. INSTRUÇÕES FINAIS
Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "           DEPLOY CONCLUÍDO COM SUCESSO!        " -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""

Write-Success "Serviços Docker iniciados para ambiente: $Environment"
Write-Host ""

Write-Info "Para completar o setup, inicie os serviços backend:"
Write-Host ""

Write-Info "Terminal 1 - Chat Gateway (Go):"
Write-Host "   cd services/chat-gateway" -ForegroundColor Gray
Write-Host "   go run main.go" -ForegroundColor Gray
Write-Host ""

Write-Info "Terminal 2 - NLU Pipeline (Python):"
Write-Host "   cd services/nlu-pipeline" -ForegroundColor Gray
Write-Host "   python main.py" -ForegroundColor Gray
Write-Host ""

Write-Info "Terminal 3 - Frontend (Next.js):"
Write-Host "   cd web-mobile/web-app" -ForegroundColor Gray
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""

Write-Info "URLs importantes:"
Write-Host "   - Frontend: http://localhost:3000" -ForegroundColor Gray
Write-Host "   - Demo: http://localhost:3000/integration-demo" -ForegroundColor Gray
Write-Host "   - Adminer (DB): http://localhost:8080" -ForegroundColor Gray
Write-Host "     * Servidor: postgres" -ForegroundColor Gray
Write-Host "     * Usuário: careai" -ForegroundColor Gray
Write-Host "     * Senha: careai_dev_password" -ForegroundColor Gray
Write-Host "     * Base: careai_dev" -ForegroundColor Gray
Write-Host ""

Write-Info "Comandos úteis:"
Write-Host "   # Ver logs:" -ForegroundColor Gray
Write-Host "   docker-compose -f docker-compose.dev.yml logs -f" -ForegroundColor Gray
Write-Host ""
Write-Host "   # Parar serviços:" -ForegroundColor Gray
Write-Host "   docker-compose -f docker-compose.dev.yml down" -ForegroundColor Gray
Write-Host ""
Write-Host "   # Rebuild:" -ForegroundColor Gray
Write-Host "   .\scripts\deploy.ps1 -Environment $Environment -BuildImages" -ForegroundColor Gray
Write-Host ""

if (!(Get-Content $EnvFile | Select-String "OPENAI_API_KEY=sk-")) {
    Write-Warning "IMPORTANTE: Configure sua OPENAI_API_KEY no arquivo $EnvFile"
}

Write-Success "Deploy local do CareAI concluído com sucesso!" 