#!/usr/bin/env node

// 🚀 Test Script para Action Executors
// Testa se o Chat Gateway consegue executar ações reais

const WebSocket = require('ws')
const { execSync } = require('child_process')

console.log('🚀 Testing CareAI Action Executors...\n')

// Configurações
const CHAT_GATEWAY_URL = 'ws://localhost:4000/ws?user_id=test-user-123'
const API_GATEWAY_URL = 'http://localhost:8080'

// Função para testar conectividade
async function testConnectivity() {
  console.log('📡 Testing connectivity...')

  try {
    // Testa API Gateway
    const apiResponse = await fetch(`${API_GATEWAY_URL}/health`)
    console.log(`✅ API Gateway: ${apiResponse.ok ? 'Online' : 'Offline'}`)

    // Testa Chat Gateway
    const chatResponse = await fetch('http://localhost:4000/health')
    console.log(`✅ Chat Gateway: ${chatResponse.ok ? 'Online' : 'Offline'}`)

    return apiResponse.ok && chatResponse.ok
  } catch (error) {
    console.log(`❌ Connectivity error: ${error.message}`)
    return false
  }
}

// Função para testar Action Executors via WebSocket
function testActionExecutors() {
  return new Promise((resolve, reject) => {
    console.log('\n🤖 Testing Action Executors via WebSocket...\n')

    const ws = new WebSocket(CHAT_GATEWAY_URL)
    let testResults = []
    let testCount = 0
    const totalTests = 3

    ws.on('open', () => {
      console.log('🔌 WebSocket connected!')

      // Teste 1: Rotina de treino
      setTimeout(() => {
        console.log(
          '📤 Test 1: Enviando "Crie uma rotina de treino essa semana às 07:00"'
        )
        ws.send(
          JSON.stringify({
            id: 'test-1',
            user_id: 'test-user-123',
            content: 'Crie uma rotina de treino essa semana às 07:00',
            type: 'text',
            timestamp: new Date().toISOString(),
            correlation_id: 'test-routine-1',
          })
        )
      }, 1000)

      // Teste 2: Tarefa única
      setTimeout(() => {
        console.log(
          '📤 Test 2: Enviando "Crie uma tarefa para comprar leite amanhã"'
        )
        ws.send(
          JSON.stringify({
            id: 'test-2',
            user_id: 'test-user-123',
            content: 'Crie uma tarefa para comprar leite amanhã',
            type: 'text',
            timestamp: new Date().toISOString(),
            correlation_id: 'test-single-task',
          })
        )
      }, 3000)

      // Teste 3: Listar tarefas
      setTimeout(() => {
        console.log('📤 Test 3: Enviando "Liste minhas tarefas"')
        ws.send(
          JSON.stringify({
            id: 'test-3',
            user_id: 'test-user-123',
            content: 'Liste minhas tarefas',
            type: 'text',
            timestamp: new Date().toISOString(),
            correlation_id: 'test-list-tasks',
          })
        )
      }, 5000)

      // Encerra teste após 8 segundos
      setTimeout(() => {
        ws.close()
        resolve(testResults)
      }, 8000)
    })

    ws.on('message', (data) => {
      testCount++
      const response = JSON.parse(data.toString())

      console.log(`📥 Response ${testCount}:`)
      console.log(`   Intent: ${response.intent || 'N/A'}`)
      console.log(`   Confidence: ${response.confidence || 'N/A'}`)
      console.log(`   Content: ${response.content?.substring(0, 100)}...`)

      // Verifica se a ação foi executada com sucesso
      const isActionExecuted =
        response.content?.includes('✅') ||
        response.content?.includes('criada com sucesso') ||
        response.content?.includes('📋 Suas tarefas')

      testResults.push({
        test: testCount,
        intent: response.intent,
        confidence: response.confidence,
        actionExecuted: isActionExecuted,
        correlationId: response.correlation_id,
      })

      console.log(
        `   Action Executed: ${isActionExecuted ? '✅ YES' : '❌ NO'}\n`
      )
    })

    ws.on('error', (error) => {
      console.log(`❌ WebSocket error: ${error.message}`)
      reject(error)
    })

    ws.on('close', () => {
      console.log('🔌 WebSocket connection closed')
    })
  })
}

// Função principal
async function runTests() {
  try {
    // Teste de conectividade
    const isConnected = await testConnectivity()
    if (!isConnected) {
      console.log('\n❌ Services are not running. Start with:')
      console.log(
        '   docker-compose -f docker-compose.dev.yml --profile ai-services up -d'
      )
      return
    }

    // Teste dos Action Executors
    const results = await testActionExecutors()

    // Relatório final
    console.log('\n📊 RESULTADOS DOS TESTES:')
    console.log('='.repeat(50))

    let successCount = 0
    results.forEach((result, index) => {
      const status = result.actionExecuted ? '✅ PASSOU' : '❌ FALHOU'
      console.log(
        `Test ${result.test}: ${status} (Intent: ${result.intent}, Confidence: ${result.confidence})`
      )
      if (result.actionExecuted) successCount++
    })

    console.log('='.repeat(50))
    console.log(
      `📈 Taxa de Sucesso: ${successCount}/${results.length} (${Math.round(
        (successCount / results.length) * 100
      )}%)`
    )

    if (successCount === results.length) {
      console.log(
        '\n🎉 TODOS OS TESTES PASSARAM! Action Executors funcionando perfeitamente!'
      )
    } else {
      console.log(
        '\n⚠️  Alguns testes falharam. Verifique os logs do Chat Gateway.'
      )
    }
  } catch (error) {
    console.log(`❌ Test error: ${error.message}`)
  }
}

// Executa os testes
runTests()
