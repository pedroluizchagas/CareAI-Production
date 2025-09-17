# PowerShell script para build robusto do API Gateway
# Resolve problemas de conectividade TLS com proxies Go

param(
    [string]$ImageName = "careai-api-gateway",
    [string]$Tag = "latest"
)

Write-Host "Iniciando build robusto do API Gateway..." -ForegroundColor Green

# Parar container existente
Write-Host "Parando container existente..." -ForegroundColor Yellow
docker-compose -f ../../docker-compose.dev.yml stop api-gateway

# Remover imagem antiga se existir
Write-Host "Removendo imagem antiga..." -ForegroundColor Yellow
docker rmi $ImageName`:$Tag -f 2>$null

# Tentar build com Dockerfile robusto primeiro
Write-Host "Tentativa 1: Build com Dockerfile robusto..." -ForegroundColor Cyan
$buildResult = docker build -f Dockerfile.robust -t $ImageName`:$Tag . 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "Build bem-sucedido com Dockerfile robusto!" -ForegroundColor Green
} else {
    Write-Host "Build com Dockerfile robusto falhou. Tentando abordagem alternativa..." -ForegroundColor Red
    
    # Tentar com proxy chinês
    Write-Host "Tentativa 2: Build com proxy chinês..." -ForegroundColor Cyan
    $env:DOCKER_BUILDKIT = "1"
    $buildResult = docker build `
        --build-arg GOPROXY="https://goproxy.cn,direct" `
        --build-arg GOSUMDB="sum.golang.google.cn" `
        -f Dockerfile.robust -t $ImageName`:$Tag . 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Build bem-sucedido com proxy chinês!" -ForegroundColor Green
    } else {
        Write-Host "Build com proxy chinês falhou. Tentando sem cache..." -ForegroundColor Red
        
        # Tentar sem cache
        Write-Host "Tentativa 3: Build sem cache..." -ForegroundColor Cyan
        $buildResult = docker build --no-cache `
            --build-arg GOPROXY="direct" `
            -f Dockerfile.robust -t $ImageName`:$Tag . 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "Build bem-sucedido sem cache!" -ForegroundColor Green
        } else {
            Write-Host "Todas as tentativas de build falharam." -ForegroundColor Red
            Write-Host "Log do último erro:" -ForegroundColor Yellow
            Write-Host $buildResult -ForegroundColor Red
            exit 1
        }
    }
}

# Atualizar docker-compose para usar a nova imagem
Write-Host "Atualizando configuração do docker-compose..." -ForegroundColor Cyan

# Iniciar container com nova imagem
Write-Host "Iniciando container atualizado..." -ForegroundColor Green
docker-compose -f ../../docker-compose.dev.yml up -d api-gateway

# Verificar status
Start-Sleep -Seconds 5
$containerStatus = docker-compose -f ../../docker-compose.dev.yml ps api-gateway
Write-Host "Status do container:" -ForegroundColor Cyan
Write-Host $containerStatus

# Testar health check
Write-Host "Testando health check..." -ForegroundColor Cyan
try {
    $healthResponse = Invoke-RestMethod -Uri "http://localhost:8080/health" -TimeoutSec 10
    Write-Host "API Gateway está saudável!" -ForegroundColor Green
    Write-Host ($healthResponse | ConvertTo-Json -Depth 2) -ForegroundColor Gray
} catch {
    Write-Host "Health check falhou, mas container pode ainda estar inicializando..." -ForegroundColor Yellow
    Write-Host "Logs do container:" -ForegroundColor Cyan
    docker-compose -f ../../docker-compose.dev.yml logs api-gateway --tail=10
}

Write-Host "Build concluído! Verifique os logs para mais detalhes." -ForegroundColor Green