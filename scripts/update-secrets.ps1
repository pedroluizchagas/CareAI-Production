# CareAI Platform - Gerenciamento de Secrets Local (Windows PowerShell)
# Versão 3.0 - Atualizado para gerenciar secrets localmente

param(
    [string]$Environment = "local",
    [string]$OpenAIKey = "",
    [string]$DatabaseUrl = "",
    [switch]$GenerateSecrets,
    [switch]$ShowSecrets,
    [switch]$ValidateOnly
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
Write-Host "   CareAI Platform - Secrets Manager (v3.0)    " -ForegroundColor Blue  
Write-Host "   Gerenciamento Local de Configurações        " -ForegroundColor Blue
Write-Host "================================================" -ForegroundColor Blue
Write-Host ""

Write-Info "Ambiente selecionado: $Environment"

# Verificar se estamos no diretório correto
if (!(Test-Path "web-mobile") -or !(Test-Path "services")) {
    Write-Error "Execute este script na raiz do projeto CareAI"
    exit 1
}

# Função para gerar string aleatória
function New-RandomString {
    param([int]$Length = 32)
    $chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    $random = New-Object System.Random
    $result = ""
    for ($i = 0; $i -lt $Length; $i++) {
        $result += $chars[$random.Next(0, $chars.Length)]
    }
    return $result
}

# Função para validar chave OpenAI
function Test-OpenAIKey {
    param([string]$Key)
    if ([string]::IsNullOrWhiteSpace($Key)) {
        return $false
    }
    if (!$Key.StartsWith("sk-")) {
        return $false
    }
    if ($Key.Length -lt 40) {
        return $false
    }
    return $true
}

# Função para obter ou criar secrets
function Get-OrCreateSecrets {
    param([string]$EnvFile)
    
    $secrets = @{}
    
    # Se arquivo existe, carregar secrets existentes
    if (Test-Path $EnvFile) {
        Write-Info "Carregando secrets do arquivo $EnvFile..."
        $envContent = Get-Content $EnvFile
        foreach ($line in $envContent) {
            if ($line -match "^([^#][^=]*)=(.*)$") {
                $key = $matches[1].Trim()
                $value = $matches[2].Trim()
                $secrets[$key] = $value
            }
        }
    }
    
    # Definir secrets necessários
    $requiredSecrets = @{
        "NODE_ENV" = $Environment
        "ENVIRONMENT" = $Environment
        "DATABASE_URL" = "postgresql://careai:careai_dev_password@localhost:5432/careai_dev"
        "OPENAI_API_KEY" = ""
        "CHAT_GATEWAY_URL" = "http://localhost:4000"
        "NLU_PIPELINE_URL" = "http://localhost:8000"
        "NEXT_PUBLIC_API_BASE_URL" = "http://localhost:4000"
        "NEXT_PUBLIC_CHAT_GATEWAY_URL" = "ws://localhost:4000/ws"
        "NEXT_PUBLIC_NLU_PIPELINE_URL" = "http://localhost:8000"
        "NEXT_PUBLIC_ENV" = $Environment
        "NEXT_PUBLIC_ENABLE_API_INTEGRATION" = "true"
        "NEXT_PUBLIC_ENABLE_WEBSOCKET" = "true"
        "NEXT_PUBLIC_DEBUG_API" = "true"
        "API_PORT" = "4000"
        "WEB_APP_PORT" = "3000"
        "NLU_PIPELINE_PORT" = "8000"
        "LOG_LEVEL" = "debug"
    }
    
    # Gerar secrets se solicitado
    if ($GenerateSecrets) {
        Write-Info "Gerando secrets automáticos..."
        $requiredSecrets["JWT_SECRET"] = New-RandomString -Length 64
        $requiredSecrets["SESSION_SECRET"] = New-RandomString -Length 32
        $requiredSecrets["ENCRYPTION_KEY"] = New-RandomString -Length 32
    }
    
    # Merge com secrets existentes (não sobrescrever)
    foreach ($key in $requiredSecrets.Keys) {
        if (![string]::IsNullOrWhiteSpace($secrets[$key])) {
            $requiredSecrets[$key] = $secrets[$key]
        }
    }
    
    return $requiredSecrets
}

# Determinar arquivo de ambiente
$EnvFile = if ($Environment -eq "local") { ".env.local" } else { ".env.$Environment" }

# 1. VALIDAR PARÂMETROS
Write-Step "1. Validando parâmetros..."

if ($ValidateOnly) {
    Write-Info "Modo validação apenas - nenhuma alteração será feita"
}

if (![string]::IsNullOrWhiteSpace($OpenAIKey)) {
    if (!(Test-OpenAIKey $OpenAIKey)) {
        Write-Error "Chave OpenAI inválida. Deve começar com 'sk-' e ter pelo menos 40 caracteres."
        exit 1
    } else {
        Write-Success "Chave OpenAI válida fornecida"
    }
}

# 2. OBTER OU CRIAR CONFIGURAÇÕES
Write-Step "2. Processando configurações para $Environment..."

$secrets = Get-OrCreateSecrets -EnvFile $EnvFile

# Aplicar parâmetros fornecidos
if (![string]::IsNullOrWhiteSpace($OpenAIKey)) {
    $secrets["OPENAI_API_KEY"] = $OpenAIKey
    Write-Success "Chave OpenAI atualizada"
}

if (![string]::IsNullOrWhiteSpace($DatabaseUrl)) {
    $secrets["DATABASE_URL"] = $DatabaseUrl
    Write-Success "URL do banco atualizada"
}

# 3. VALIDAR CONFIGURAÇÕES
Write-Step "3. Validando configurações..."

$validationErrors = @()

# Validar OpenAI Key
if (![string]::IsNullOrWhiteSpace($secrets["OPENAI_API_KEY"])) {
    if (!(Test-OpenAIKey $secrets["OPENAI_API_KEY"])) {
        $validationErrors += "OPENAI_API_KEY inválida"
    }
} else {
    $validationErrors += "OPENAI_API_KEY não configurada"
}

# Validar URLs
$urlKeys = @("DATABASE_URL", "CHAT_GATEWAY_URL", "NLU_PIPELINE_URL")
foreach ($urlKey in $urlKeys) {
    if ([string]::IsNullOrWhiteSpace($secrets[$urlKey])) {
        $validationErrors += "$urlKey não configurada"
    }
}

# Validar portas
$portKeys = @("API_PORT", "WEB_APP_PORT", "NLU_PIPELINE_PORT")
foreach ($portKey in $portKeys) {
    $port = $secrets[$portKey]
    if (![int]::TryParse($port, [ref]$null) -or [int]$port -lt 1 -or [int]$port -gt 65535) {
        $validationErrors += "$portKey deve ser um número entre 1 e 65535"
    }
}

if ($validationErrors.Count -gt 0) {
    Write-Warning "Problemas de validação encontrados:"
    foreach ($error in $validationErrors) {
        Write-Host "   - $error" -ForegroundColor Red
    }
    if (!$ValidateOnly) {
        Write-Warning "Continuando mesmo com problemas..."
    }
} else {
    Write-Success "Todas as configurações são válidas"
}

# 4. MOSTRAR SECRETS (se solicitado)
if ($ShowSecrets) {
    Write-Step "4. Configurações atuais:"
    Write-Host ""
    foreach ($key in $secrets.Keys | Sort-Object) {
        $value = $secrets[$key]
        # Mascarar secrets sensíveis
        if ($key -match "(KEY|SECRET|PASSWORD|TOKEN)") {
            if (![string]::IsNullOrWhiteSpace($value)) {
                $maskedValue = $value.Substring(0, [Math]::Min(8, $value.Length)) + "***"
            } else {
                $maskedValue = "<não configurado>"
            }
            Write-Host "   $key=$maskedValue" -ForegroundColor Yellow
        } else {
            Write-Host "   $key=$value" -ForegroundColor Gray
        }
    }
    Write-Host ""
}

# 5. SALVAR CONFIGURAÇÕES
if (!$ValidateOnly) {
    Write-Step "5. Salvando configurações no arquivo $EnvFile..."
    
    try {
        # Backup do arquivo existente
        if (Test-Path $EnvFile) {
            $backupFile = "$EnvFile.backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
            Copy-Item $EnvFile $backupFile
            Write-Info "Backup criado: $backupFile"
        }
        
        # Criar conteúdo do arquivo
        $envContent = @()
        $envContent += "# CareAI Platform - Environment Configuration"
        $envContent += "# Environment: $Environment"
        $envContent += "# Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
        $envContent += ""
        
        # Agrupar por categoria
        $categories = @{
            "Environment" = @("NODE_ENV", "ENVIRONMENT")
            "Database" = @("DATABASE_URL")
            "API Keys" = @("OPENAI_API_KEY")
            "Backend Services" = @("CHAT_GATEWAY_URL", "NLU_PIPELINE_URL")
            "Frontend Config" = @("NEXT_PUBLIC_API_BASE_URL", "NEXT_PUBLIC_CHAT_GATEWAY_URL", "NEXT_PUBLIC_NLU_PIPELINE_URL", "NEXT_PUBLIC_ENV", "NEXT_PUBLIC_ENABLE_API_INTEGRATION", "NEXT_PUBLIC_ENABLE_WEBSOCKET", "NEXT_PUBLIC_DEBUG_API")
            "Ports" = @("API_PORT", "WEB_APP_PORT", "NLU_PIPELINE_PORT")
            "Security" = @("JWT_SECRET", "SESSION_SECRET", "ENCRYPTION_KEY")
            "Logging" = @("LOG_LEVEL")
        }
        
        foreach ($category in $categories.Keys) {
            $envContent += "# $category"
            foreach ($key in $categories[$category]) {
                if ($secrets.ContainsKey($key)) {
                    $envContent += "$key=$($secrets[$key])"
                }
            }
            $envContent += ""
        }
        
        # Salvar arquivo
        $envContent | Out-File -FilePath $EnvFile -Encoding UTF8
        Write-Success "Configurações salvas em $EnvFile"
        
    } catch {
        Write-Error "Erro ao salvar configurações: $_"
        exit 1
    }
    
    # 6. APLICAR CONFIGURAÇÕES AO FRONTEND
    Write-Step "6. Aplicando configurações ao frontend..."
    
    $frontendEnvFile = "web-mobile/web-app/.env.local"
    
    if (!(Test-Path "web-mobile/web-app")) {
        Write-Warning "Diretório do frontend não encontrado"
    } else {
        try {
            # Criar arquivo .env para frontend
            $frontendContent = @()
            $frontendContent += "# CareAI Frontend - Backend Integration"
            $frontendContent += "# Generated from: $EnvFile"
            $frontendContent += "# Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
            $frontendContent += ""
            
            # Copiar apenas variáveis NEXT_PUBLIC_*
            foreach ($key in $secrets.Keys | Where-Object { $_ -like "NEXT_PUBLIC_*" } | Sort-Object) {
                $frontendContent += "$key=$($secrets[$key])"
            }
            
            $frontendContent | Out-File -FilePath $frontendEnvFile -Encoding UTF8
            Write-Success "Configurações do frontend salvas em $frontendEnvFile"
            
        } catch {
            Write-Warning "Erro ao salvar configurações do frontend: $_"
        }
    }
}

# 7. RELATÓRIO FINAL
Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "           GERENCIAMENTO DE SECRETS             " -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""

if ($ValidateOnly) {
    Write-Success "Validação concluída para ambiente: $Environment"
} else {
    Write-Success "Configurações atualizadas para ambiente: $Environment"
}

Write-Host ""
Write-Info "Próximos passos:"

if ($validationErrors.Count -gt 0) {
    Write-Host "   1. Corrigir problemas de validação identificados" -ForegroundColor Yellow
}

Write-Host "   2. Configurar chave OpenAI (se não configurada):" -ForegroundColor Gray
Write-Host "      .\scripts\update-secrets.ps1 -Environment $Environment -OpenAIKey 'sk-sua-chave-aqui'" -ForegroundColor Gray
Write-Host ""

Write-Host "   3. Iniciar ambiente de desenvolvimento:" -ForegroundColor Gray
Write-Host "      .\scripts\deploy.ps1 -Environment $Environment" -ForegroundColor Gray
Write-Host ""

Write-Host "   4. Testar configurações:" -ForegroundColor Gray
Write-Host "      .\scripts\test-environment.ps1 -Environment $Environment" -ForegroundColor Gray
Write-Host ""

Write-Info "Comandos úteis:"
Write-Host "   # Ver configurações atuais: .\scripts\update-secrets.ps1 -ShowSecrets" -ForegroundColor Gray
Write-Host "   # Gerar secrets automáticos: .\scripts\update-secrets.ps1 -GenerateSecrets" -ForegroundColor Gray
Write-Host "   # Validar apenas: .\scripts\update-secrets.ps1 -ValidateOnly" -ForegroundColor Gray

Write-Success "Gerenciamento de secrets concluído com sucesso!" 