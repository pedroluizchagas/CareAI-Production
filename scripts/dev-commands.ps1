# CareAI Development Commands for Windows PowerShell
# Equivalentes aos comandos do Makefile

param(
    [Parameter(Mandatory=$true)]
    [string]$Command
)

function Show-Help {
    Write-Host "CareAI Platform - Comandos Disponíveis (Windows PowerShell):" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "dev-up              Inicia ambiente de desenvolvimento básico" -ForegroundColor Green
    Write-Host "dev-up-full         Inicia ambiente completo com monitoramento" -ForegroundColor Green
    Write-Host "dev-up-services     Inicia ambiente com todos os serviços" -ForegroundColor Green
    Write-Host "dev-down            Para o ambiente de desenvolvimento" -ForegroundColor Green
    Write-Host "dev-logs            Mostra logs do ambiente" -ForegroundColor Green
    Write-Host "dev-status          Verifica status dos containers" -ForegroundColor Green
    Write-Host "dev-clean           Remove containers e volumes" -ForegroundColor Red
    Write-Host ""
    Write-Host "Exemplo de uso:" -ForegroundColor Yellow
    Write-Host ".\scripts\dev-commands.ps1 dev-up-services" -ForegroundColor Yellow
}

function Start-BasicEnvironment {
    Write-Host "🚀 Iniciando ambiente de desenvolvimento básico..." -ForegroundColor Green
    docker-compose -f docker-compose.dev.yml up -d
    Write-Host "✅ Ambiente básico iniciado! URLs disponíveis:" -ForegroundColor Green
    Write-Host "   - Adminer (DB): http://localhost:8888" -ForegroundColor Cyan
    Write-Host "   - Redis Commander: http://localhost:8081" -ForegroundColor Cyan
}

function Start-FullEnvironment {
    Write-Host "🚀 Iniciando ambiente completo com monitoramento..." -ForegroundColor Green
    docker-compose -f docker-compose.dev.yml --profile monitoring up -d
    Write-Host "✅ Ambiente completo iniciado!" -ForegroundColor Green
    Write-Host "   - Grafana: http://localhost:3001 (admin/admin)" -ForegroundColor Cyan
    Write-Host "   - Prometheus: http://localhost:9090" -ForegroundColor Cyan
    Write-Host "   - Adminer (DB): http://localhost:8888" -ForegroundColor Cyan
    Write-Host "   - Redis Commander: http://localhost:8081" -ForegroundColor Cyan
}

function Start-ServicesEnvironment {
    Write-Host "🚀 Iniciando ambiente com serviços de aplicação..." -ForegroundColor Green
    docker-compose -f docker-compose.dev.yml --profile services --profile monitoring up -d
    Write-Host "✅ Ambiente com serviços iniciado!" -ForegroundColor Green
    Write-Host "   - API Gateway: http://localhost:8080" -ForegroundColor Cyan
    Write-Host "   - Chat Gateway: http://localhost:4000" -ForegroundColor Cyan
    Write-Host "   - NLU Pipeline: http://localhost:8000" -ForegroundColor Cyan
    Write-Host "   - Grafana: http://localhost:3001 (admin/admin)" -ForegroundColor Cyan
    Write-Host "   - Prometheus: http://localhost:9090" -ForegroundColor Cyan
}

function Stop-Environment {
    Write-Host "🛑 Parando ambiente de desenvolvimento..." -ForegroundColor Yellow
    docker-compose -f docker-compose.dev.yml --profile services --profile monitoring down
    Write-Host "✅ Ambiente parado!" -ForegroundColor Green
}

function Show-Logs {
    Write-Host "📋 Mostrando logs do ambiente..." -ForegroundColor Blue
    docker-compose -f docker-compose.dev.yml --profile services --profile monitoring logs -f
}

function Show-Status {
    Write-Host "📊 Status dos containers:" -ForegroundColor Blue
    docker-compose -f docker-compose.dev.yml ps
}

function Clean-Environment {
    Write-Host "🧹 Removendo containers e volumes..." -ForegroundColor Red
    $response = Read-Host "Tem certeza que deseja remover todos os containers e volumes? (y/N)"
    if ($response -eq 'y' -or $response -eq 'Y') {
        docker-compose -f docker-compose.dev.yml --profile services --profile monitoring down -v
        docker system prune -f
        Write-Host "✅ Limpeza concluída!" -ForegroundColor Green
    } else {
        Write-Host "❌ Operação cancelada." -ForegroundColor Yellow
    }
}

function Test-APIGateway {
    Write-Host "🧪 Testando API Gateway..." -ForegroundColor Blue
    
    try {
        $response = Invoke-RestMethod -Uri "http://localhost:8080/health" -Method Get
        Write-Host "✅ API Gateway está funcionando!" -ForegroundColor Green
        Write-Host "Status: $($response.status)" -ForegroundColor Cyan
        Write-Host "Service: $($response.service)" -ForegroundColor Cyan
        Write-Host "Version: $($response.version)" -ForegroundColor Cyan
    }
    catch {
        Write-Host "❌ API Gateway não está respondendo." -ForegroundColor Red
        Write-Host "Verifique se os containers estão rodando: .\scripts\dev-commands.ps1 dev-status" -ForegroundColor Yellow
    }
}

# Main switch
switch ($Command.ToLower()) {
    "help" { Show-Help }
    "dev-up" { Start-BasicEnvironment }
    "dev-up-full" { Start-FullEnvironment }
    "dev-up-services" { Start-ServicesEnvironment }
    "dev-down" { Stop-Environment }
    "dev-logs" { Show-Logs }
    "dev-status" { Show-Status }
    "dev-clean" { Clean-Environment }
    "test-api" { Test-APIGateway }
    default { 
        Write-Host "❌ Comando desconhecido: $Command" -ForegroundColor Red
        Show-Help 
    }
} 