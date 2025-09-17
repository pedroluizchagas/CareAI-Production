# Script para aplicar migrations de autenticacao aprimorada
# CareAI - Authentication Enhancement

param(
    [switch]$Force,
    [switch]$Test,
    [string]$Environment = "dev"
)

Write-Host "=== CareAI - Aplicando Migrations de Autenticacao ===" -ForegroundColor Green

# Configuracoes
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$MigrationsPath = Join-Path $ProjectRoot "services\api-gateway\migrations"
$DatabaseUrl = $env:DATABASE_URL

if (-not $DatabaseUrl) {
    Write-Host "ERRO: Variavel DATABASE_URL nao encontrada" -ForegroundColor Red
    Write-Host "Configure com: `$env:DATABASE_URL='postgresql://user:pass@localhost:5432/careai'" -ForegroundColor Yellow
    exit 1
}

Write-Host "Diretorio de migrations: $MigrationsPath" -ForegroundColor Cyan
Write-Host "Database URL: $($DatabaseUrl -replace 'postgresql://[^@]+@', 'postgresql://***@')" -ForegroundColor Cyan

# Verificar se o diretorio existe
if (-not (Test-Path $MigrationsPath)) {
    Write-Host "ERRO: Diretorio de migrations nao encontrado: $MigrationsPath" -ForegroundColor Red
    exit 1
}

# Listar migrations disponveis
Write-Host "`nMigrations encontradas:" -ForegroundColor Yellow
Get-ChildItem -Path $MigrationsPath -Filter "*.sql" | Sort-Object Name | ForEach-Object {
    Write-Host "  - $($_.Name)" -ForegroundColor Gray
}

# Verificar se go-migrate esta instalado
$MigrateCmd = Get-Command migrate -ErrorAction SilentlyContinue
if (-not $MigrateCmd) {
    Write-Host "`nInstalando golang-migrate..." -ForegroundColor Yellow
    
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        winget install golang-migrate
    } elseif (Get-Command choco -ErrorAction SilentlyContinue) {
        choco install migrate -y
    } else {
        Write-Host "ERRO: winget ou chocolatey nao encontrados" -ForegroundColor Red
        Write-Host "Instale golang-migrate manualmente: https://github.com/golang-migrate/migrate/releases" -ForegroundColor Yellow
        exit 1
    }
    
    # Atualizar PATH
    $env:PATH = [System.Environment]::GetEnvironmentVariable("PATH", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH", "User")
}

# Funcao para executar migration
function Invoke-Migration {
    param([string]$Command, [string]$Description)
    
    Write-Host "`n$Description..." -ForegroundColor Yellow
    
    $MigrationCmd = "migrate -path `"$MigrationsPath`" -database `"$DatabaseUrl`" $Command"
    Write-Host "Executando: $MigrationCmd" -ForegroundColor Gray
    
    try {
        Invoke-Expression $MigrationCmd
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ $Description concluida" -ForegroundColor Green
            return $true
        } else {
            Write-Host "❌ Falha na migration: Exit code $LASTEXITCODE" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "❌ Erro na migration: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# Backup (se nao for teste)
if (-not $Test) {
    Write-Host "`nCriando backup do banco..." -ForegroundColor Yellow
    $BackupFile = "careai_backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
    
    # Extrair parametros de conexao
    if ($DatabaseUrl -match 'postgresql://([^:]+):([^@]+)@([^:]+):(\d+)/(.+)') {
        $DbUser = $matches[1]
        $DbPass = $matches[2]
        $DbHost = $matches[3]
        $DbPort = $matches[4]
        $DbName = $matches[5]
        
        $env:PGPASSWORD = $DbPass
        $BackupCmd = "pg_dump -h $DbHost -p $DbPort -U $DbUser -d $DbName -f $BackupFile"
        
        try {
            Invoke-Expression $BackupCmd
            Write-Host "✅ Backup criado: $BackupFile" -ForegroundColor Green
        } catch {
            Write-Host "⚠️  Falha no backup: $($_.Exception.Message)" -ForegroundColor Yellow
            if (-not $Force) {
                Write-Host "Use -Force para continuar sem backup" -ForegroundColor Red
                exit 1
            }
        }
    }
}

# Verificar status atual
Write-Host "`nVerificando status das migrations..." -ForegroundColor Yellow
$StatusResult = Invoke-Migration "version" "Verificando versao atual"

# Aplicar migrations
if ($Test) {
    Write-Host "`n🧪 MODO TESTE - Aplicando migrations..." -ForegroundColor Magenta
    $Result = Invoke-Migration "up" "Aplicando todas as migrations"
    
    if ($Result) {
        Write-Host "`n🧪 MODO TESTE - Revertendo migrations..." -ForegroundColor Magenta
        Invoke-Migration "down -all" "Revertendo todas as migrations"
    }
} else {
    Write-Host "`n🚀 Aplicando migrations de producao..." -ForegroundColor Green
    $Result = Invoke-Migration "up" "Aplicando todas as migrations"
    
    if ($Result) {
        # Verificar tabelas criadas
        Write-Host "`nVerificando tabelas criadas..." -ForegroundColor Yellow
        
        $CheckTablesCmd = @"
psql "$DatabaseUrl" -c "
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('users', 'user_sessions', 'rate_limits')
ORDER BY table_name;
"
"@
        
        try {
            Invoke-Expression $CheckTablesCmd
            Write-Host "✅ Tabelas verificadas com sucesso" -ForegroundColor Green
        } catch {
            Write-Host "⚠️  Erro ao verificar tabelas: $($_.Exception.Message)" -ForegroundColor Yellow
        }
        
        # Executar limpeza de registros expirados
        Write-Host "`nLimpando registros expirados..." -ForegroundColor Yellow
        
        $CleanupCmd = @"
psql "$DatabaseUrl" -c "
SELECT clean_expired_sessions();
SELECT clean_expired_rate_limits();
"
"@
        
        try {
            Invoke-Expression $CleanupCmd
            Write-Host "✅ Limpeza concluida" -ForegroundColor Green
        } catch {
            Write-Host "⚠️  Erro na limpeza: $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }
}

# Status final
Write-Host "`nStatus final das migrations:" -ForegroundColor Yellow
Invoke-Migration "version" "Status final"

if ($Result) {
    Write-Host "`n🎉 Migrations aplicadas com sucesso!" -ForegroundColor Green
    Write-Host "`nProximos passos:" -ForegroundColor Cyan
    Write-Host "1. Testar endpoints de autenticacao" -ForegroundColor White
    Write-Host "2. Executar testes de integracao" -ForegroundColor White
    Write-Host "3. Verificar logs de aplicacao" -ForegroundColor White
    
    if ($Environment -eq "dev") {
        Write-Host "`nPara testar localmente:" -ForegroundColor Yellow
        Write-Host "cd services\api-gateway" -ForegroundColor Gray
        Write-Host "go run cmd\server\main.go" -ForegroundColor Gray
    }
} else {
    Write-Host "`n❌ Falha na aplicacao das migrations" -ForegroundColor Red
    Write-Host "Verifique os logs acima e corrija os problemas" -ForegroundColor Yellow
    exit 1
}

Write-Host "`n=== Processo concluido ===" -ForegroundColor Green
