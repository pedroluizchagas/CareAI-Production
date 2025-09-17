@echo off
REM CareAI Development Commands for Windows Batch
REM Equivalentes aos comandos do Makefile

if "%1"=="" goto help
if "%1"=="help" goto help
if "%1"=="dev-up" goto dev-up
if "%1"=="dev-up-services" goto dev-up-services
if "%1"=="dev-down" goto dev-down
if "%1"=="dev-status" goto dev-status
if "%1"=="test-api" goto test-api

:help
echo.
echo CareAI Platform - Comandos Disponiveis (Windows Batch):
echo.
echo dev-up              Inicia ambiente basico
echo dev-up-services     Inicia ambiente com todos os servicos
echo dev-down            Para o ambiente de desenvolvimento
echo dev-status          Verifica status dos containers
echo test-api            Testa se o API Gateway esta funcionando
echo.
echo Exemplo de uso:
echo scripts\dev-commands.bat dev-up-services
echo.
goto end

:dev-up
echo.
echo 🚀 Iniciando ambiente de desenvolvimento basico...
docker-compose -f docker-compose.dev.yml up -d
echo.
echo ✅ Ambiente basico iniciado! URLs disponiveis:
echo    - Adminer (DB): http://localhost:8888
echo    - Redis Commander: http://localhost:8081
echo.
goto end

:dev-up-services
echo.
echo 🚀 Iniciando ambiente com servicos de aplicacao...
docker-compose -f docker-compose.dev.yml --profile services --profile monitoring up -d
echo.
echo ✅ Ambiente com servicos iniciado!
echo    - API Gateway: http://localhost:8080
echo    - Chat Gateway: http://localhost:4000
echo    - NLU Pipeline: http://localhost:8000
echo    - Grafana: http://localhost:3001 (admin/admin)
echo    - Prometheus: http://localhost:9090
echo.
goto end

:dev-down
echo.
echo 🛑 Parando ambiente de desenvolvimento...
docker-compose -f docker-compose.dev.yml --profile services --profile monitoring down
echo.
echo ✅ Ambiente parado!
echo.
goto end

:dev-status
echo.
echo 📊 Status dos containers:
docker-compose -f docker-compose.dev.yml ps
echo.
goto end

:test-api
echo.
echo 🧪 Testando API Gateway...
curl -s http://localhost:8080/health
echo.
goto end

:end 