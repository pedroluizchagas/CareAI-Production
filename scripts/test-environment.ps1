# CareAI Platform - Script de Teste de Ambiente Local (Windows PowerShell)
# Versão 3.0 - Testes para ambiente Docker local

param(
    [string]$Environment = "local",
    [switch]$Verbose,
    [switch]$HealthOnly,
    [switch]$ContinueOnError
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
Write-Host "   CareAI Platform - Teste de Ambiente (v3.0)  " -ForegroundColor Blue  
Write-Host "   Testes para Ambiente Local Docker           " -ForegroundColor Blue
Write-Host "================================================" -ForegroundColor Blue
Write-Host ""

Write-Info "Ambiente selecionado: $Environment"

# Variáveis globais para contadores
$TestResults = @{
    Passed = 0
    Failed = 0
    Warnings = 0
    Total = 0
}

# Função para executar teste
function Test-Component {
    param(
        [string]$TestName,
        [scriptblock]$TestCode,
        [switch]$Critical
    )
    
    $TestResults.Total++
    Write-Step "Testando: $TestName"
    
    try {
        $result = & $TestCode
        if ($result) {
                    Write-Success "OK - $TestName"
        $TestResults.Passed++
        return $true
    } else {
        Write-Warning "FALHOU - $TestName"
        $TestResults.Failed++
        if ($Critical -and !$ContinueOnError) {
            Write-Error "Teste crítico falhou. Use -ContinueOnError para ignorar."
            exit 1
        }
        return $false
    }
    }
    catch {
        Write-Error "ERRO - $TestName : $_"
        $TestResults.Failed++
        if ($Critical -and !$ContinueOnError) {
            Write-Error "Teste crítico falhou com erro. Use -ContinueOnError para ignorar."
            exit 1
        }
        return $false
    }
}

# 1. TESTES DE PRÉ-REQUISITOS
Write-Step "1. Verificando pré-requisitos do sistema..."

Test-Component "Docker instalado" -Critical {
    Get-Command docker -ErrorAction SilentlyContinue | Out-Null
    return $?
}

Test-Component "Docker Compose disponível" -Critical {
    Get-Command docker-compose -ErrorAction SilentlyContinue | Out-Null
    return $?
}

Test-Component "Docker daemon rodando" -Critical {
    try {
        docker ps | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

Test-Component "Node.js instalado" {
    Get-Command node -ErrorAction SilentlyContinue | Out-Null
    return $?
}

Test-Component "Go instalado" {
    Get-Command go -ErrorAction SilentlyContinue | Out-Null
    return $?
}

Test-Component "Python instalado" {
    (Get-Command python -ErrorAction SilentlyContinue) -or 
    (Get-Command python3 -ErrorAction SilentlyContinue) -or 
    (Get-Command py -ErrorAction SilentlyContinue) | Out-Null
    return $?
}

# 2. TESTES DE ESTRUTURA DO PROJETO
Write-Step "2. Verificando estrutura do projeto..."

Test-Component "Arquivo docker-compose.dev.yml existe" -Critical {
    Test-Path "docker-compose.dev.yml"
}

Test-Component "Diretório web-mobile/web-app existe" -Critical {
    Test-Path "web-mobile/web-app"
}

Test-Component "Diretório services existe" -Critical {
    Test-Path "services"
}

Test-Component "Arquivo package.json do frontend existe" {
    Test-Path "web-mobile/web-app/package.json"
}

Test-Component "Go module do chat-gateway existe" {
    Test-Path "services/chat-gateway/go.mod"
}

Test-Component "Requirements do NLU pipeline existe" {
    Test-Path "services/nlu-pipeline/requirements.txt"
}

# 3. TESTES DE CONFIGURAÇÃO
Write-Step "3. Verificando configuração de ambiente..."

$envFile = if ($Environment -eq "local") { ".env.local" } else { ".env.$Environment" }

Test-Component "Arquivo de ambiente $envFile existe" {
    Test-Path $envFile
}

if (Test-Path $envFile) {
    Test-Component "OPENAI_API_KEY configurada" {
        $envContent = Get-Content $envFile -Raw
        $hasApiKey = $envContent -match "OPENAI_API_KEY=sk-"
        if (!$hasApiKey) {
            Write-Warning "OPENAI_API_KEY não está configurada no arquivo $envFile"
        }
        return $hasApiKey
    }
    
    Test-Component "DATABASE_URL configurada" {
        $envContent = Get-Content $envFile -Raw
        return $envContent -match "DATABASE_URL="
    }
}

# 4. TESTES DE CONTAINERS DOCKER
Write-Step "4. Verificando containers Docker..."

Test-Component "Container PostgreSQL está rodando" {
    $pgContainer = docker ps --filter "name=postgres" --format "{{.Names}}"
    if ($pgContainer) {
        if ($Verbose) { Write-Info "Container encontrado: $pgContainer" }
        return $true
    } else {
        Write-Warning "Container PostgreSQL não está rodando. Execute: docker-compose -f docker-compose.dev.yml up -d postgres"
        return $false
    }
}

Test-Component "PostgreSQL está aceitando conexões" {
    try {
        $pgReady = docker-compose -f docker-compose.dev.yml exec -T postgres pg_isready -U careai 2>$null
        return $LASTEXITCODE -eq 0
    }
    catch {
        return $false
    }
}

# 5. TESTES DE CONECTIVIDADE DE SERVIÇOS
if (!$HealthOnly) {
    Write-Step "5. Testando conectividade dos serviços backend..."
    
    Test-Component "Chat Gateway (porta 4000) responde" {
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:4000/health" -TimeoutSec 5 -ErrorAction Stop
            if ($Verbose) { Write-Info "Status: $($response.StatusCode)" }
            return $response.StatusCode -eq 200
        }
        catch {
            Write-Warning "Chat Gateway não está respondendo. Inicie com: cd services/chat-gateway && go run main.go"
            return $false
        }
    }
    
    Test-Component "NLU Pipeline (porta 8000) responde" {
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:8000/health" -TimeoutSec 5 -ErrorAction Stop
            if ($Verbose) { Write-Info "Status: $($response.StatusCode)" }
            return $response.StatusCode -eq 200
        }
        catch {
            Write-Warning "NLU Pipeline não está respondendo. Inicie com: cd services/nlu-pipeline && python main.py"
            return $false
        }
    }
    
    Test-Component "Frontend (porta 3000) responde" {
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 5 -ErrorAction Stop
            if ($Verbose) { Write-Info "Status: $($response.StatusCode)" }
            return $response.StatusCode -eq 200
        }
        catch {
            Write-Warning "Frontend não está respondindo. Inicie com: cd web-mobile/web-app && npm run dev"
            return $false
        }
    }
}

# 6. TESTES DE INTEGRAÇÃO BÁSICA
if (!$HealthOnly) {
    Write-Step "6. Testando integração frontend-backend..."
    
    Test-Component "Demo page de integração carrega" {
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:3000/integration-demo" -TimeoutSec 10 -ErrorAction Stop
            return $response.StatusCode -eq 200
        }
        catch {
            Write-Warning "Página de demo não carrega. Verifique se frontend está rodando."
            return $false
        }
    }
    
    Test-Component "API de tasks responde" {
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:4000/api/tasks" -TimeoutSec 5 -ErrorAction Stop
            return $response.StatusCode -in @(200, 404)  # 404 é OK se endpoint não existe ainda
        }
        catch {
            Write-Warning "API de tasks não responde"
            return $false
        }
    }
}

# 7. TESTES DE RECURSOS DO SISTEMA
Write-Step "7. Verificando recursos do sistema..."

Test-Component "Espaço em disco suficiente" {
    $drive = Get-WmiObject -Class Win32_LogicalDisk | Where-Object { $_.DeviceID -eq "C:" }
    $freeSpaceGB = [math]::Round($drive.FreeSpace / 1GB, 2)
    if ($Verbose) { Write-Info "Espaço livre: ${freeSpaceGB}GB" }
    return $freeSpaceGB -gt 5  # Pelo menos 5GB livres
}

Test-Component "Memória RAM suficiente" {
    $totalRAM = [math]::Round((Get-WmiObject -Class Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 2)
    if ($Verbose) { Write-Info "RAM total: ${totalRAM}GB" }
    return $totalRAM -gt 4  # Pelo menos 4GB RAM
}

Test-Component "Portas necessárias estão livres ou em uso pelo projeto" {
    $ports = @(3000, 4000, 8000, 5432)
    $conflicts = @()
    
    foreach ($port in $ports) {
        $connection = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
        if ($connection) {
            $process = Get-Process -Id $connection.OwningProcess -ErrorAction SilentlyContinue
            if ($process -and $process.ProcessName -notin @("node", "go", "python", "postgres")) {
                $conflicts += "$port (usado por $($process.ProcessName))"
            }
        }
    }
    
    if ($conflicts.Count -gt 0) {
        Write-Warning "Conflitos de porta detectados: $($conflicts -join ', ')"
        return $false
    }
    return $true
}

# 8. RELATÓRIO FINAL
Write-Host ""
Write-Host "================================================" -ForegroundColor Blue
Write-Host "           RELATÓRIO DE TESTES                 " -ForegroundColor Blue
Write-Host "================================================" -ForegroundColor Blue
Write-Host ""

Write-Info "Resumo dos testes:"
Write-Host "   Passou: $($TestResults.Passed)" -ForegroundColor Green
Write-Host "   Falhou: $($TestResults.Failed)" -ForegroundColor Red
Write-Host "   Total: $($TestResults.Total)" -ForegroundColor Cyan

$successRate = [math]::Round(($TestResults.Passed / $TestResults.Total) * 100, 1)
Write-Host "   Taxa de sucesso: $successRate%" -ForegroundColor $(if ($successRate -gt 80) { "Green" } elseif ($successRate -gt 60) { "Yellow" } else { "Red" })

Write-Host ""

if ($TestResults.Failed -eq 0) {
    Write-Success "Todos os testes passaram! Ambiente está funcionando corretamente."
} elseif ($TestResults.Failed -le 2) {
    Write-Warning "Ambiente está majoritariamente funcionando, mas há alguns problemas."
} else {
    Write-Error "Muitos testes falharam. Ambiente precisa de atenção."
}

Write-Host ""
Write-Info "Próximos passos sugeridos:"

if ($TestResults.Failed -gt 0) {
    Write-Host "   1. Corrigir problemas identificados nos testes" -ForegroundColor Gray
    Write-Host "   2. Re-executar testes: .\scripts\test-environment.ps1" -ForegroundColor Gray
}

Write-Host "   3. Para desenvolvimento completo:" -ForegroundColor Gray
Write-Host "      - Inicie PostgreSQL: docker-compose -f docker-compose.dev.yml up -d" -ForegroundColor Gray
Write-Host "      - Inicie Chat Gateway: cd services/chat-gateway && go run main.go" -ForegroundColor Gray
Write-Host "      - Inicie NLU Pipeline: cd services/nlu-pipeline && python main.py" -ForegroundColor Gray
Write-Host "      - Inicie Frontend: cd web-mobile/web-app && npm run dev" -ForegroundColor Gray

Write-Host ""
Write-Info "Comandos úteis:"
Write-Host "   # Ver logs Docker: docker-compose -f docker-compose.dev.yml logs -f" -ForegroundColor Gray
Write-Host "   # Reiniciar ambiente: .\scripts\deploy.ps1 -Environment $Environment" -ForegroundColor Gray
Write-Host "   # Testes detalhados: .\scripts\test-environment.ps1 -Verbose" -ForegroundColor Gray

# Exit com código baseado nos resultados
if ($TestResults.Failed -eq 0) {
    exit 0
} elseif ($TestResults.Failed -le 2) {
    exit 1
} else {
    exit 2
} 