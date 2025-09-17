param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("start", "stop", "restart", "logs", "clean", "test", "status")]
    [string]$Command,
    
    [Parameter(Mandatory = $false)]
    [ValidateSet("basic", "mobile", "tools", "ai-services", "monitoring", "dev", "all")]
    [string]$Profile = "basic",
    
    [Parameter(Mandatory = $false)]
    [string]$Service = ""
)

# Configurações
$ComposeFile = "docker-compose.dev.yml"
$ProjectName = "careai"

# Função para mostrar header
function Show-Header {
    Write-Host "CareAI Docker Development Helper" -ForegroundColor Cyan
    Write-Host "=================================" -ForegroundColor Cyan
    Write-Host ""
}

# Função para construir o comando docker-compose baseado no profile
function Get-DockerComposeCommand {
    param([string]$Profile)
    
    $baseCmd = "docker-compose -f $ComposeFile -p $ProjectName"
    
    switch ($Profile) {
        "basic" { return $baseCmd }
        "mobile" { return "$baseCmd --profile mobile" }
        "tools" { return "$baseCmd --profile tools" }
        "ai-services" { return "$baseCmd --profile ai-services" }
        "monitoring" { return "$baseCmd --profile monitoring" }
        "dev" { return "$baseCmd --profile mobile --profile tools" }
        "all" { return "$baseCmd --profile mobile --profile tools --profile ai-services --profile monitoring" }
        default { return $baseCmd }
    }
}

# Função para verificar se Docker está rodando
function Test-DockerRunning {
    try {
        docker version | Out-Null
        return $true
    }
    catch {
        Write-Host "Docker não está rodando! Por favor, inicie o Docker Desktop." -ForegroundColor Red
        return $false
    }
}

# Função para mostrar status dos serviços
function Show-ServiceStatus {
    Write-Host "Status dos Serviços:" -ForegroundColor Yellow
    Write-Host ""
    
    $cmd = Get-DockerComposeCommand $Profile
    Invoke-Expression "$cmd ps"
    
    Write-Host ""
    Write-Host "URLs de Acesso:" -ForegroundColor Green
    Write-Host "  Web Frontend:   http://localhost:3000" -ForegroundColor White
    Write-Host "  API Gateway:    http://localhost:8080" -ForegroundColor White
    Write-Host "  Health Check:   http://localhost:8080/health" -ForegroundColor White
    
    if ($Profile -eq "mobile" -or $Profile -eq "dev" -or $Profile -eq "all") {
        Write-Host ""
        Write-Host "Mobile App (Expo):" -ForegroundColor Magenta
        Write-Host "  DevTools:       http://localhost:19000" -ForegroundColor White
        Write-Host "  Metro Bundler:  http://localhost:8081" -ForegroundColor White
        Write-Host "  Tunnel:         http://localhost:19001" -ForegroundColor White
    }
    
    if ($Profile -eq "tools" -or $Profile -eq "dev" -or $Profile -eq "all") {
        Write-Host ""
        Write-Host "Ferramentas:" -ForegroundColor Yellow
        Write-Host "  Adminer (DB):   http://localhost:8888" -ForegroundColor White
        Write-Host "  Redis Web:      http://localhost:8082" -ForegroundColor White
    }
    
    if ($Profile -eq "monitoring" -or $Profile -eq "all") {
        Write-Host ""
        Write-Host "Monitoramento:" -ForegroundColor Blue
        Write-Host "  Prometheus:     http://localhost:9090" -ForegroundColor White
        Write-Host "  Grafana:        http://localhost:3001" -ForegroundColor White
    }
    
    if ($Profile -eq "ai-services" -or $Profile -eq "all") {
        Write-Host ""
        Write-Host "Serviços IA:" -ForegroundColor Cyan
        Write-Host "  NLU Pipeline:   http://localhost:8000" -ForegroundColor White
        Write-Host "  Chat Gateway:   http://localhost:4000" -ForegroundColor White
    }
}

# Função principal
function Main {
    Show-Header
    
    if (-not (Test-DockerRunning)) {
        exit 1
    }
    
    $cmd = Get-DockerComposeCommand $Profile
    
    switch ($Command) {
        "start" {
            Write-Host "Iniciando CareAI com profile '$Profile'..." -ForegroundColor Green
            Write-Host "Comando: $cmd up -d" -ForegroundColor Gray
            Write-Host ""
            
            Invoke-Expression "$cmd up -d"
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host ""
                Write-Host "CareAI iniciado com sucesso!" -ForegroundColor Green
                Start-Sleep -Seconds 3
                Show-ServiceStatus
            } else {
                Write-Host "Erro ao iniciar os serviços!" -ForegroundColor Red
            }
        }
        
        "stop" {
            Write-Host "Parando CareAI..." -ForegroundColor Yellow
            Invoke-Expression "$cmd down"
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host "CareAI parado com sucesso!" -ForegroundColor Green
            }
        }
        
        "restart" {
            Write-Host "Reiniciando CareAI..." -ForegroundColor Yellow
            Invoke-Expression "$cmd restart"
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host "CareAI reiniciado!" -ForegroundColor Green
                Show-ServiceStatus
            }
        }
        
        "logs" {
            if ($Service) {
                Write-Host "Logs do serviço '$Service':" -ForegroundColor Blue
                Invoke-Expression "$cmd logs -f $Service"
            } else {
                Write-Host "Logs de todos os serviços:" -ForegroundColor Blue
                Invoke-Expression "$cmd logs -f"
            }
        }
        
        "clean" {
            Write-Host "Limpando containers, imagens e volumes..." -ForegroundColor Red
            Write-Host "ATENÇÃO: Isso irá remover todos os dados!" -ForegroundColor Yellow
            
            $confirm = Read-Host "Tem certeza? (digite 'sim' para confirmar)"
            if ($confirm -eq "sim") {
                Invoke-Expression "$cmd down -v --rmi all"
                docker system prune -f
                Write-Host "Limpeza concluída!" -ForegroundColor Green
            } else {
                Write-Host "Limpeza cancelada." -ForegroundColor Yellow
            }
        }
        
        "test" {
            Write-Host "Testando integração..." -ForegroundColor Blue
            
            # Verificar se os serviços estão rodando
            $running = docker-compose -f $ComposeFile -p $ProjectName ps -q api-gateway
            if (-not $running) {
                Write-Host "Serviços não estão rodando! Execute: .\scripts\docker-dev.ps1 start" -ForegroundColor Red
                exit 1
            }
            
            # Executar teste de integração
            node test-integration.js
        }
        
        "status" {
            Show-ServiceStatus
        }
    }
}

# Executar função principal
Main
