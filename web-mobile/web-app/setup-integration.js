#!/usr/bin/env node

/**
 * CareAI Integration Setup Script
 * Automatiza a configuração da integração frontend ↔ backend
 */

const fs = require('fs')
const path = require('path')
const { exec } = require('child_process')
const util = require('util')
const execAsync = util.promisify(exec)

console.log('🚀 CareAI - Setup de Integração Frontend ↔ Backend\n')

// Função para executar comandos
async function runCommand(command, description) {
  console.log(`⚡ ${description}...`)
  try {
    const { stdout, stderr } = await execAsync(command)
    if (stdout) console.log(`   ✅ ${stdout.trim()}`)
    if (stderr) console.log(`   ⚠️ ${stderr.trim()}`)
    return true
  } catch (error) {
    console.log(`   ❌ Erro: ${error.message}`)
    return false
  }
}

// Verificar se backend está rodando
async function checkBackend(url, name) {
  try {
    const response = await fetch(`${url}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(3000),
    })
    
    if (response.ok) {
      console.log(`   ✅ ${name} está rodando (${url})`)
      return true
    } else {
      console.log(`   ⚠️ ${name} não está saudável (${url})`)
      return false
    }
  } catch (error) {
    console.log(`   ❌ ${name} não está acessível (${url})`)
    return false
  }
}

async function main() {
  console.log('📋 ETAPA 1: Configuração do Ambiente\n')
  
  // 1. Criar .env.local
  const envPath = path.join(__dirname, '.env.local')
  if (!fs.existsSync(envPath)) {
    console.log('📄 Criando arquivo .env.local...')
    
    const envContent = `# CareAI Frontend - Backend Integration
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_CHAT_GATEWAY_URL=ws://localhost:4000/ws
NEXT_PUBLIC_NLU_PIPELINE_URL=http://localhost:8000
NEXT_PUBLIC_ENV=development
NEXT_PUBLIC_ENABLE_API_INTEGRATION=true
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_ENABLE_MOCK_FALLBACK=true
NEXT_PUBLIC_API_TIMEOUT=10000
NEXT_PUBLIC_DEBUG_API=true
NEXT_PUBLIC_DEBUG_WEBSOCKET=true
NEXT_PUBLIC_AUTH_ENABLED=false
`
    
    try {
      fs.writeFileSync(envPath, envContent)
      console.log('   ✅ Arquivo .env.local criado com sucesso')
    } catch (error) {
      console.log(`   ❌ Erro ao criar .env.local: ${error.message}`)
      return
    }
  } else {
    console.log('   ✅ Arquivo .env.local já existe')
  }
  
  console.log('\n📋 ETAPA 2: Verificação de Dependências\n')
  
  // 2. Verificar Node.js e npm
  await runCommand('node --version', 'Verificando Node.js')
  await runCommand('npm --version', 'Verificando npm')
  
  // 3. Instalar dependências se necessário
  if (!fs.existsSync(path.join(__dirname, 'node_modules'))) {
    console.log('📦 Instalando dependências do frontend...')
    const installSuccess = await runCommand('npm install', 'Instalando dependências')
    if (!installSuccess) {
      console.log('❌ Falha ao instalar dependências. Execute manualmente: npm install')
      return
    }
  } else {
    console.log('   ✅ Dependências já instaladas')
  }
  
  console.log('\n📋 ETAPA 3: Verificação dos Serviços Backend\n')
  
  // 4. Verificar se os serviços estão rodando
  console.log('🔍 Verificando conectividade com os serviços...')
  
  const chatGateway = await checkBackend('http://localhost:4000', 'Chat Gateway (Go)')
  const nluPipeline = await checkBackend('http://localhost:8000', 'NLU Pipeline (Python)')
  
  console.log('\n📊 Status dos Serviços:')
  console.log(`   🐹 Chat Gateway: ${chatGateway ? '✅ Online' : '❌ Offline'}`)
  console.log(`   🐍 NLU Pipeline: ${nluPipeline ? '✅ Online' : '❌ Offline'}`)
  
  if (!chatGateway || !nluPipeline) {
    console.log('\n🚨 ATENÇÃO: Alguns serviços backend não estão rodando!')
    console.log('\n📝 Para iniciar os serviços backend:')
    console.log('   Terminal 1: cd ../../services/chat-gateway && go run main.go')
    console.log('   Terminal 2: cd ../../services/nlu-pipeline && python main.py')
    console.log('\n💡 Após iniciar os serviços, execute este script novamente.')
  } else {
    console.log('\n🎉 Todos os serviços estão funcionando!')
    
    console.log('\n📋 ETAPA 4: Testando Integração\n')
    
    // 5. Testar integração
    console.log('🧪 Testando endpoints da API...')
    
    try {
      // Teste chat gateway
      const chatTest = await fetch('http://localhost:4000/health')
      if (chatTest.ok) {
        const chatData = await chatTest.json()
        console.log('   ✅ Chat Gateway: API funcionando')
      }
      
      // Teste NLU pipeline
      const nluTest = await fetch('http://localhost:8000/health')
      if (nluTest.ok) {
        const nluData = await nluTest.json()
        console.log('   ✅ NLU Pipeline: API funcionando')
      }
      
    } catch (error) {
      console.log(`   ⚠️ Erro nos testes: ${error.message}`)
    }
    
    console.log('\n📋 ETAPA 5: Iniciando Frontend\n')
    
    console.log('🚀 Iniciando servidor de desenvolvimento...')
    console.log('\n🌐 URLs importantes:')
    console.log('   Frontend: http://localhost:3000')
    console.log('   Demo Integração: http://localhost:3000/integration-demo')
    console.log('   Chat Gateway: http://localhost:4000')
    console.log('   NLU Pipeline: http://localhost:8000')
    console.log('\n✨ Setup concluído! Executando npm run dev...\n')
    
    // Executar npm run dev
    exec('npm run dev', (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Erro ao iniciar: ${error}`)
        return
      }
      if (stderr) {
        console.error(`⚠️ Warning: ${stderr}`)
      }
      console.log(stdout)
    })
  }
}

// Executar script principal
main().catch(console.error) 