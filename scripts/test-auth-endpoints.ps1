# Script para testar endpoints de autenticacao aprimorada
# CareAI - Authentication Testing

param(
    [string]$BaseUrl = "http://localhost:8080",
    [switch]$Verbose,
    [string]$OutputFile = "auth-test-results.json"
)

Write-Host "=== CareAI - Testando Endpoints de Autenticacao ===" -ForegroundColor Green

# Configuracoes
$Headers = @{
    "Content-Type" = "application/json"
    "User-Agent" = "CareAI-AuthTest/1.0"
}

$TestResults = @{
    timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    base_url = $BaseUrl
    tests = @()
}

# Funcao para fazer requisicoes HTTP
function Invoke-AuthRequest {
    param(
        [string]$Method,
        [string]$Endpoint,
        [hashtable]$Body = @{},
        [hashtable]$AdditionalHeaders = @{},
        [string]$Description
    )
    
    $FullUrl = "$BaseUrl$Endpoint"
    $RequestHeaders = $Headers + $AdditionalHeaders
    
    Write-Host "`n🧪 Testando: $Description" -ForegroundColor Cyan
    Write-Host "   $Method $Endpoint" -ForegroundColor Gray
    
    $TestResult = @{
        description = $Description
        method = $Method
        endpoint = $Endpoint
        timestamp = Get-Date -Format "HH:mm:ss"
        success = $false
        status_code = 0
        response_time_ms = 0
        error = $null
        response_body = $null
    }
    
    try {
        $Stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
        
        if ($Body.Count -gt 0) {
            $JsonBody = $Body | ConvertTo-Json -Depth 10
            if ($Verbose) { Write-Host "   Body: $JsonBody" -ForegroundColor DarkGray }
            
            $Response = Invoke-RestMethod -Uri $FullUrl -Method $Method -Headers $RequestHeaders -Body $JsonBody -ErrorAction Stop
        } else {
            $Response = Invoke-RestMethod -Uri $FullUrl -Method $Method -Headers $RequestHeaders -ErrorAction Stop
        }
        
        $Stopwatch.Stop()
        $TestResult.response_time_ms = $Stopwatch.ElapsedMilliseconds
        $TestResult.status_code = 200
        $TestResult.success = $true
        $TestResult.response_body = $Response
        
        Write-Host "   ✅ Sucesso ($($TestResult.response_time_ms)ms)" -ForegroundColor Green
        
        if ($Verbose -and $Response) {
            Write-Host "   Response: $($Response | ConvertTo-Json -Depth 2)" -ForegroundColor DarkGray
        }
        
        return $Response
        
    } catch {
        $Stopwatch.Stop()
        $TestResult.response_time_ms = $Stopwatch.ElapsedMilliseconds
        $TestResult.error = $_.Exception.Message
        
        # Tentar extrair status code da excecao
        if ($_.Exception.Response) {
            $TestResult.status_code = [int]$_.Exception.Response.StatusCode
        }
        
        Write-Host "   ❌ Falha: $($_.Exception.Message)" -ForegroundColor Red
        
        if ($Verbose) {
            Write-Host "   Details: $($_ | ConvertTo-Json -Depth 2)" -ForegroundColor DarkRed
        }
        
        return $null
        
    } finally {
        $TestResults.tests += $TestResult
    }
}

# Funcao para gerar dados de teste
function Get-TestUser {
    param([string]$Suffix = "")
    
    $Timestamp = Get-Date -Format "HHmmss"
    return @{
        name = "Usuario Teste $Suffix"
        email = "teste$Suffix$Timestamp@careai.local"
        password = "MinhaSenh@Forte123!"
        phone = "+5511999887766"
        locale = "pt-BR"
        timezone = "America/Sao_Paulo"
    }
}

# Verificar se API esta rodando
Write-Host "`n🔍 Verificando se API esta ativa..." -ForegroundColor Yellow

$HealthResponse = Invoke-AuthRequest -Method "GET" -Endpoint "/health" -Description "Health Check"

if (-not $HealthResponse) {
    Write-Host "`n❌ API nao esta respondendo em $BaseUrl" -ForegroundColor Red
    Write-Host "Certifique-se de que o servidor esta rodando:" -ForegroundColor Yellow
    Write-Host "cd services\api-gateway && go run cmd\server\main.go" -ForegroundColor Gray
    exit 1
}

Write-Host "✅ API esta ativa!" -ForegroundColor Green

# Dados de teste
$TestUser1 = Get-TestUser -Suffix "1"
$TestUser2 = Get-TestUser -Suffix "2"
$TestUserWeak = Get-TestUser -Suffix "Weak"
$TestUserWeak.password = "123" # Senha fraca para testar validacao

Write-Host "`n📋 Dados de teste gerados:" -ForegroundColor Yellow
Write-Host "   Usuario 1: $($TestUser1.email)" -ForegroundColor Gray
Write-Host "   Usuario 2: $($TestUser2.email)" -ForegroundColor Gray

# === TESTES DE REGISTRO ===
Write-Host "`n=== TESTES DE REGISTRO ===" -ForegroundColor Magenta

# Teste 1: Registro com senha fraca (deve falhar)
$WeakPasswordResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/register" -Body $TestUserWeak -Description "Registro com senha fraca (deve falhar)"

# Teste 2: Registro valido
$RegisterResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/register" -Body $TestUser1 -Description "Registro de usuario valido"

$AccessToken = $null
$RefreshToken = $null

if ($RegisterResponse) {
    $AccessToken = $RegisterResponse.access_token
    $RefreshToken = $RegisterResponse.refresh_token
    
    Write-Host "   🎫 Access Token obtido: $($AccessToken.Substring(0, 20))..." -ForegroundColor Green
    Write-Host "   🔄 Refresh Token obtido: $($RefreshToken.Substring(0, 20))..." -ForegroundColor Green
}

# Teste 3: Registro com email duplicado (deve falhar)
$DuplicateResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/register" -Body $TestUser1 -Description "Registro com email duplicado (deve falhar)"

# === TESTES DE LOGIN ===
Write-Host "`n=== TESTES DE LOGIN ===" -ForegroundColor Magenta

# Teste 4: Login com credenciais invalidas (deve falhar)
$InvalidLoginResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/login" -Body @{
    email = $TestUser1.email
    password = "SenhaErrada123"
} -Description "Login com senha incorreta (deve falhar)"

# Teste 5: Login valido
$LoginResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/login" -Body @{
    email = $TestUser1.email
    password = $TestUser1.password
} -Description "Login com credenciais validas"

if ($LoginResponse) {
    $AccessToken = $LoginResponse.access_token
    $RefreshToken = $LoginResponse.refresh_token
    
    Write-Host "   🎫 Novo Access Token: $($AccessToken.Substring(0, 20))..." -ForegroundColor Green
    Write-Host "   🔄 Novo Refresh Token: $($RefreshToken.Substring(0, 20))..." -ForegroundColor Green
}

# === TESTES DE REFRESH TOKEN ===
Write-Host "`n=== TESTES DE REFRESH TOKEN ===" -ForegroundColor Magenta

if ($RefreshToken) {
    # Teste 6: Refresh token valido
    $RefreshResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/refresh" -Body @{
        refresh_token = $RefreshToken
    } -Description "Renovacao de access token"
    
    if ($RefreshResponse) {
        $AccessToken = $RefreshResponse.access_token
        Write-Host "   🎫 Access Token renovado: $($AccessToken.Substring(0, 20))..." -ForegroundColor Green
    }
    
    # Teste 7: Refresh token invalido (deve falhar)
    $InvalidRefreshResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/refresh" -Body @{
        refresh_token = "token_invalido_123"
    } -Description "Refresh com token invalido (deve falhar)"
}

# === TESTES DE RATE LIMITING ===
Write-Host "`n=== TESTES DE RATE LIMITING ===" -ForegroundColor Magenta

# Teste 8: Multiplas tentativas de login (deve ativar rate limiting)
Write-Host "   🔄 Fazendo multiplas tentativas de login para testar rate limiting..." -ForegroundColor Yellow

for ($i = 1; $i -le 7; $i++) {
    $RateLimitResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/login" -Body @{
        email = "usuario.inexistente@teste.com"
        password = "senha_errada"
    } -Description "Tentativa de login $i/7 (rate limiting)"
    
    Start-Sleep -Milliseconds 200
}

# === TESTES DE LOGOUT ===
Write-Host "`n=== TESTES DE LOGOUT ===" -ForegroundColor Magenta

if ($RefreshToken) {
    # Teste 9: Logout valido
    $LogoutResponse = Invoke-AuthRequest -Method "DELETE" -Endpoint "/api/auth/logout" -Body @{
        refresh_token = $RefreshToken
    } -Description "Logout com refresh token valido"
    
    # Teste 10: Tentar usar refresh token apos logout (deve falhar)
    Start-Sleep -Seconds 1
    $PostLogoutRefreshResponse = Invoke-AuthRequest -Method "POST" -Endpoint "/api/auth/refresh" -Body @{
        refresh_token = $RefreshToken
    } -Description "Refresh apos logout (deve falhar)"
}

# === TESTES DE ROTAS PROTEGIDAS ===
Write-Host "`n=== TESTES DE ROTAS PROTEGIDAS ===" -ForegroundColor Magenta

if ($AccessToken) {
    # Teste 11: Acesso a rota protegida com token valido
    $ProtectedResponse = Invoke-AuthRequest -Method "GET" -Endpoint "/api/tasks" -AdditionalHeaders @{
        "Authorization" = "Bearer $AccessToken"
    } -Description "Acesso a rota protegida com token valido"
}

# Teste 12: Acesso a rota protegida sem token (deve falhar)
$UnauthorizedResponse = Invoke-AuthRequest -Method "GET" -Endpoint "/api/tasks" -Description "Acesso a rota protegida sem token (deve falhar)"

# === RELATORIO FINAL ===
Write-Host "`n=== RELATORIO DE TESTES ===" -ForegroundColor Green

$TotalTests = $TestResults.tests.Count
$SuccessfulTests = ($TestResults.tests | Where-Object { $_.success }).Count
$FailedTests = $TotalTests - $SuccessfulTests

Write-Host "`n📊 Estatisticas:" -ForegroundColor Cyan
Write-Host "   Total de testes: $TotalTests" -ForegroundColor White
Write-Host "   Sucessos: $SuccessfulTests" -ForegroundColor Green
Write-Host "   Falhas: $FailedTests" -ForegroundColor Red
Write-Host "   Taxa de sucesso: $([math]::Round(($SuccessfulTests / $TotalTests) * 100, 1))%" -ForegroundColor Yellow

# Testes que falharam inesperadamente
$UnexpectedFailures = $TestResults.tests | Where-Object { 
    -not $_.success -and 
    $_.description -notmatch "(deve falhar)" 
}

if ($UnexpectedFailures) {
    Write-Host "`n⚠️  Falhas inesperadas:" -ForegroundColor Red
    $UnexpectedFailures | ForEach-Object {
        Write-Host "   - $($_.description): $($_.error)" -ForegroundColor Red
    }
}

# Salvar resultados em arquivo
$TestResults | ConvertTo-Json -Depth 10 | Out-File -FilePath $OutputFile -Encoding UTF8
Write-Host "`n💾 Resultados salvos em: $OutputFile" -ForegroundColor Gray

# Recomendacoes
Write-Host "`n💡 Recomendacoes:" -ForegroundColor Yellow

if ($SuccessfulTests -eq $TotalTests) {
    Write-Host "   ✅ Todos os testes passaram! Sistema de autenticacao esta funcionando corretamente." -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Alguns testes falharam. Revise os logs acima e corrija os problemas." -ForegroundColor Yellow
}

Write-Host "`n🔧 Proximos passos:" -ForegroundColor Cyan
Write-Host "   1. Implementar testes E2E com Playwright" -ForegroundColor White
Write-Host "   2. Configurar monitoramento de metricas de autenticacao" -ForegroundColor White
Write-Host "   3. Implementar notificacoes de tentativas de login suspeitas" -ForegroundColor White
Write-Host "   4. Adicionar suporte a autenticacao OAuth (Google, Apple)" -ForegroundColor White

Write-Host "`n=== Testes concluidos ===" -ForegroundColor Green
