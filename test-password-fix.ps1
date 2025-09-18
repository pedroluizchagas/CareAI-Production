# Script para testar a correcao do hash corrompido
# Autor: CareAI System
# Data: 2025-01-10

Write-Host "=== Teste de Correcao de Hash Corrompido ===" -ForegroundColor Cyan

# 1. Verificar estado atual do hash corrompido
Write-Host "`n1. Verificando hash corrompido atual..." -ForegroundColor Yellow
docker exec careai-postgres psql -U careai -d careai_dev -c "SELECT email, LENGTH(password_hash) as hash_length, password_hash FROM users WHERE email = 'test@example.com';"

# 2. Tentar fazer login (deve falhar com erro de hash corrompido)
Write-Host "`n2. Tentando login com hash corrompido (deve falhar)..." -ForegroundColor Yellow
try {
    $loginBody = @{
        email = "test@example.com"
        password = "password123"
    } | ConvertTo-Json

    $loginResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body $loginBody

    Write-Host "Login Status: SUCESSO (inesperado)" -ForegroundColor Red
    Write-Host ($loginResponse | ConvertTo-Json -Depth 3)
} catch {
    Write-Host "Login Status: FALHOU (esperado)" -ForegroundColor Green
    Write-Host "Erro: $($_.Exception.Message)"
    if ($_.ErrorDetails) {
        Write-Host "Detalhes: $($_.ErrorDetails.Message)"
    }
}

# 3. Resetar a senha usando o novo endpoint
Write-Host "`n3. Resetando senha com hash valido..." -ForegroundColor Yellow
try {
    $resetBody = @{
        email = "test@example.com"
        new_password = "NewPassword123!"
    } | ConvertTo-Json

    $resetResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/reset-password" `
        -Method POST `
        -ContentType "application/json" `
        -Body $resetBody

    Write-Host "Reset Status: SUCESSO" -ForegroundColor Green
    Write-Host ($resetResponse | ConvertTo-Json -Depth 3)
} catch {
    Write-Host "Reset Status: FALHOU" -ForegroundColor Red
    Write-Host "Erro: $($_.Exception.Message)"
    if ($_.ErrorDetails) {
        Write-Host "Detalhes: $($_.ErrorDetails.Message)"
    }
}

# 4. Verificar novo hash no banco
Write-Host "`n4. Verificando novo hash no banco..." -ForegroundColor Yellow
docker exec careai-postgres psql -U careai -d careai_dev -c "SELECT email, LENGTH(password_hash) as hash_length, LEFT(password_hash, 50) as hash_prefix FROM users WHERE email = 'test@example.com';"

# 5. Tentar login novamente (deve funcionar)
Write-Host "`n5. Testando login com nova senha..." -ForegroundColor Yellow
try {
    $newLoginBody = @{
        email = "test@example.com"
        password = "NewPassword123!"
    } | ConvertTo-Json

    $newLoginResponse = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body $newLoginBody

    Write-Host "Novo Login Status: SUCESSO" -ForegroundColor Green
    
    # Truncar tokens para exibição
    $displayResponse = $newLoginResponse.PSObject.Copy()
    if ($displayResponse.access_token) {
        $displayResponse.access_token = $displayResponse.access_token.Substring(0, [Math]::Min(20, $displayResponse.access_token.Length)) + "..."
    }
    if ($displayResponse.refresh_token) {
        $displayResponse.refresh_token = $displayResponse.refresh_token.Substring(0, [Math]::Min(20, $displayResponse.refresh_token.Length)) + "..."
    }
    
    Write-Host ($displayResponse | ConvertTo-Json -Depth 3)
} catch {
    Write-Host "Novo Login Status: FALHOU" -ForegroundColor Red
    Write-Host "Erro: $($_.Exception.Message)"
    if ($_.ErrorDetails) {
        Write-Host "Detalhes: $($_.ErrorDetails.Message)"
    }
}

Write-Host "`n=== Teste Concluido ===" -ForegroundColor Green
Write-Host "Se todos os passos funcionaram, o problema foi corrigido!" -ForegroundColor Green
