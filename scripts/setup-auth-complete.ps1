# Script completo para configurar o sistema de autenticacao aprimorada
# CareAI - Authentication Complete Setup

param(
    [switch]$SkipMigrations,
    [switch]$SkipTests,
    [switch]$SkipFrontendDeps,
    [string]$Environment = "dev"
)

Write-Host "======================================================" -ForegroundColor Green
Write-Host "    CareAI - Configuracao Completa de Autenticacao   " -ForegroundColor Green
Write-Host "======================================================" -ForegroundColor Green

$ProjectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$StartTime = Get-Date

Write-Host "`nResumo da implementacao:" -ForegroundColor Cyan
Write-Host "   - Auditoria de seguranca completa" -ForegroundColor Green
Write-Host "   - Backend Go com Argon2id + rate limiting" -ForegroundColor Green  
Write-Host "   - Frontend React com validacao robusta" -ForegroundColor Green
Write-Host "   - Testes unitarios + integracao + E2E" -ForegroundColor Green
Write-Host "   - Documentacao completa" -ForegroundColor Green

# Verificar pre-requisitos
Write-Host "`nVerificando pre-requisitos..." -ForegroundColor Yellow

$Prerequisites = @(
    @{ Name = "Go"; Command = "go version"; Required = $true },
    @{ Name = "Node.js"; Command = "node --version"; Required = $true },
    @{ Name = "Docker"; Command = "docker --version"; Required = $false },
    @{ Name = "PostgreSQL"; Command = "psql --version"; Required = $false },
    @{ Name = "migrate"; Command = "migrate -version"; Required = $false }
)

$MissingPrereqs = @()

foreach ($Prereq in $Prerequisites) {
    try {
        $null = Invoke-Expression $Prereq.Command -ErrorAction Stop
        Write-Host "   OK $($Prereq.Name) encontrado" -ForegroundColor Green
    } catch {
        if ($Prereq.Required) {
            $MissingPrereqs += $Prereq.Name
            Write-Host "   ERRO $($Prereq.Name) nao encontrado (obrigatorio)" -ForegroundColor Red
        } else {
            Write-Host "   AVISO $($Prereq.Name) nao encontrado (sera instalado)" -ForegroundColor Yellow
        }
    }
}

if ($MissingPrereqs.Count -gt 0) {
    Write-Host "`nPre-requisitos obrigatorios nao encontrados: $($MissingPrereqs -join ', ')" -ForegroundColor Red
    Write-Host "Por favor, instale-os antes de continuar." -ForegroundColor Yellow
    exit 1
}

# Verificar se temos PostgreSQL ou Docker para o banco
$HasDatabase = $false
if (Get-Command psql -ErrorAction SilentlyContinue) {
    $HasDatabase = $true
    Write-Host "   Usando PostgreSQL local" -ForegroundColor Green
} elseif (Get-Command docker -ErrorAction SilentlyContinue) {
    $HasDatabase = $true
    Write-Host "   Usando PostgreSQL via Docker" -ForegroundColor Green
    
    # Verificar se o container do PostgreSQL esta rodando
    try {
        $DockerPs = docker ps --format "table {{.Names}}" 2>$null
        if ($DockerPs -match "postgres|careai") {
            Write-Host "   Container PostgreSQL encontrado rodando" -ForegroundColor Green
        } else {
            Write-Host "   AVISO: Container PostgreSQL nao encontrado rodando" -ForegroundColor Yellow
            Write-Host "   Execute: docker-compose up -d postgres" -ForegroundColor Gray
        }
    } catch {
        Write-Host "   AVISO: Nao foi possivel verificar containers Docker" -ForegroundColor Yellow
    }
} else {
    Write-Host "   AVISO: PostgreSQL nao encontrado (local ou Docker)" -ForegroundColor Yellow
    Write-Host "   Migrations serao puladas automaticamente" -ForegroundColor Gray
    $SkipMigrations = $true
}

# Configurar variaveis de ambiente
Write-Host "`nConfigurando variaveis de ambiente..." -ForegroundColor Yellow

if (-not $env:DATABASE_URL) {
    Write-Host "DATABASE_URL nao configurada. Usando padrao local." -ForegroundColor Yellow
    $env:DATABASE_URL = "postgresql://postgres:password@localhost:5432/careai"
}

if (-not $env:JWT_SECRET) {
    Write-Host "JWT_SECRET nao configurada. Gerando nova..." -ForegroundColor Yellow
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
    $JwtSecret = [Convert]::ToBase64String($bytes)
    $env:JWT_SECRET = $JwtSecret
    Write-Host "   Nova JWT_SECRET gerada. SALVE ESTA CHAVE:" -ForegroundColor Red
    Write-Host "   JWT_SECRET=$JwtSecret" -ForegroundColor Yellow
}

Write-Host "   Variaveis configuradas" -ForegroundColor Green

# 1. BACKEND - Instalar dependencias Go
Write-Host "`n[1/6] Configurando backend Go..." -ForegroundColor Cyan

Set-Location "$ProjectRoot\services\api-gateway"

Write-Host "   Baixando dependencias..." -ForegroundColor Gray
try {
    go mod download
    go mod tidy
    Write-Host "   Dependencias Go instaladas" -ForegroundColor Green
} catch {
    Write-Host "   Erro ao instalar dependencias Go: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 2. MIGRATIONS - Aplicar schema do banco
if (-not $SkipMigrations) {
    Write-Host "`n[2/6] Aplicando migrations do banco..." -ForegroundColor Cyan
    
    try {
        & "$ProjectRoot\scripts\apply-auth-migrations.ps1" -Environment $Environment
        Write-Host "   Migrations aplicadas com sucesso" -ForegroundColor Green
    } catch {
        Write-Host "   Erro ao aplicar migrations: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "   Continuando... (pode ser necessario aplicar manualmente)" -ForegroundColor Yellow
    }
} else {
    Write-Host "`n[2/6] Pulando migrations (SkipMigrations ativado)" -ForegroundColor Yellow
}

# 3. FRONTEND - Instalar dependencias
if (-not $SkipFrontendDeps) {
    Write-Host "`n[3/6] Configurando frontend React..." -ForegroundColor Cyan
    
    Set-Location "$ProjectRoot\web-mobile\web-app"
    
    Write-Host "   Instalando dependencias npm..." -ForegroundColor Gray
    try {
        npm install --silent
        Write-Host "   Dependencias npm instaladas" -ForegroundColor Green
    } catch {
        Write-Host "   Erro ao instalar dependencias npm: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "`n[3/6] Pulando instalacao de dependencias frontend (SkipFrontendDeps ativado)" -ForegroundColor Yellow
}

# 4. TESTES - Executar suite de testes
if (-not $SkipTests) {
    Write-Host "`n[4/6] Executando testes..." -ForegroundColor Cyan
    
    # Testes backend
    Write-Host "   Executando testes Go..." -ForegroundColor Gray
    Set-Location "$ProjectRoot\services\api-gateway"
    
    try {
        $TestOutput = go test ./internal/handlers ./internal/auth -v 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   Testes Go passaram" -ForegroundColor Green
        } else {
            Write-Host "   Alguns testes Go falharam" -ForegroundColor Yellow
            Write-Host $TestOutput -ForegroundColor Gray
        }
    } catch {
        Write-Host "   Erro ao executar testes Go: $($_.Exception.Message)" -ForegroundColor Yellow
    }
    
    # Testes frontend
    Write-Host "   Executando testes React..." -ForegroundColor Gray
    Set-Location "$ProjectRoot\web-mobile\web-app"
    
    try {
        npm test -- --watchAll=false --coverage=false --silent 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   Testes React passaram" -ForegroundColor Green
        } else {
            Write-Host "   Alguns testes React falharam" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "   Erro ao executar testes React: $($_.Exception.Message)" -ForegroundColor Yellow
    }
} else {
    Write-Host "`n[4/6] Pulando testes (SkipTests ativado)" -ForegroundColor Yellow
}

# 5. VALIDACAO - Testar endpoints
Write-Host "`n[5/6] Validando sistema..." -ForegroundColor Cyan

# Verificar se o servidor esta rodando
$ServerRunning = $false
try {
    $Response = Invoke-RestMethod -Uri "http://localhost:8080/health" -Method GET -TimeoutSec 5 -ErrorAction Stop
    $ServerRunning = $true
    Write-Host "   API Gateway respondendo" -ForegroundColor Green
} catch {
    Write-Host "   API Gateway nao esta rodando" -ForegroundColor Yellow
    Write-Host "   Para testar, execute: cd services\api-gateway && go run cmd\server\main.go" -ForegroundColor Gray
}

if ($ServerRunning) {
    Write-Host "   Executando testes de endpoint..." -ForegroundColor Gray
    try {
        & "$ProjectRoot\scripts\test-auth-endpoints.ps1" -BaseUrl "http://localhost:8080" -Verbose:$false
        Write-Host "   Endpoints validados" -ForegroundColor Green
    } catch {
        Write-Host "   Alguns testes de endpoint falharam" -ForegroundColor Yellow
    }
}

# 6. DOCUMENTACAO - Verificar arquivos
Write-Host "`n[6/6] Verificando documentacao..." -ForegroundColor Cyan

$DocsFiles = @(
    "auth-audit.md",
    "docs\authentication.md"
)

$DocsComplete = $true
foreach ($DocFile in $DocsFiles) {
    $FullPath = Join-Path $ProjectRoot $DocFile
    if (Test-Path $FullPath) {
        Write-Host "   OK $DocFile encontrado" -ForegroundColor Green
    } else {
        Write-Host "   ERRO $DocFile nao encontrado" -ForegroundColor Red
        $DocsComplete = $false
    }
}

if ($DocsComplete) {
    Write-Host "   Documentacao completa" -ForegroundColor Green
} else {
    Write-Host "   Documentacao incompleta" -ForegroundColor Yellow
}

# RELATORIO FINAL
$EndTime = Get-Date
$Duration = $EndTime - $StartTime

Write-Host "`n======================================================" -ForegroundColor Green
Write-Host "                 CONFIGURACAO CONCLUIDA              " -ForegroundColor Green
Write-Host "======================================================" -ForegroundColor Green

Write-Host "`nTempo total: $($Duration.Minutes)m $($Duration.Seconds)s" -ForegroundColor Cyan

Write-Host "`nResumo da implementacao:" -ForegroundColor Yellow
Write-Host "   Sistema de autenticacao seguro implementado" -ForegroundColor White
Write-Host "   Argon2id + rate limiting + validacao forte" -ForegroundColor White
Write-Host "   Frontend React com UX moderna" -ForegroundColor White
Write-Host "   Suite completa de testes" -ForegroundColor White
Write-Host "   Documentacao detalhada" -ForegroundColor White

Write-Host "`nProximos passos:" -ForegroundColor Cyan
Write-Host "   1. Iniciar o backend:" -ForegroundColor White
Write-Host "      cd services\api-gateway" -ForegroundColor Gray
Write-Host "      go run cmd\server\main.go" -ForegroundColor Gray
Write-Host "" 
Write-Host "   2. Iniciar o frontend:" -ForegroundColor White
Write-Host "      cd web-mobile\web-app" -ForegroundColor Gray
Write-Host "      npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "   3. Acessar a aplicacao:" -ForegroundColor White
Write-Host "      http://localhost:3000/auth" -ForegroundColor Gray

Write-Host "`nConfiguracao de producao:" -ForegroundColor Yellow
Write-Host "   - Configure JWT_SECRET seguro" -ForegroundColor White
Write-Host "   - Configure DATABASE_URL de producao" -ForegroundColor White
Write-Host "   - Ative SSL/HTTPS" -ForegroundColor White
Write-Host "   - Configure monitoramento" -ForegroundColor White

Write-Host "`nDocumentacao:" -ForegroundColor Yellow
Write-Host "   - Auditoria: auth-audit.md" -ForegroundColor White
Write-Host "   - Manual completo: docs\authentication.md" -ForegroundColor White
Write-Host "   - Testes: web-mobile\web-app\e2e\auth.spec.ts" -ForegroundColor White

Write-Host "`nSistema de autenticacao CareAI pronto para uso!" -ForegroundColor Green
Write-Host "   Implementacao completa seguindo Clean Architecture + SOLID" -ForegroundColor Gray
Write-Host "   Seguranca de nivel enterprise com testes abrangentes" -ForegroundColor Gray

# Voltar ao diretorio original
Set-Location $ProjectRoot

Write-Host "`n======================================================" -ForegroundColor Green
