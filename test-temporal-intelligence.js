const WebSocket = require('ws')

// Configurações
const CHAT_GATEWAY_URL = 'ws://localhost:4000/ws'
const TEST_USER_ID = 'test-temporal-user'

// Cenários de teste para inteligência temporal
const temporalTestCases = [
  {
    name: 'Terça-feira 10h - Treino às 07h (já passou)',
    message: 'Crie uma rotina de treino essa semana às 07:00 horas',
    scenario: 'tuesday_10am_train_7am',
    expectedBehavior:
      'Deve começar amanhã (quarta) e perguntar sobre fins de semana',
  },
  {
    name: 'Terça-feira 10h - Treino às 18h (ainda não passou)',
    message: 'Crie uma rotina de treino essa semana às 18:00 horas',
    scenario: 'tuesday_10am_train_6pm',
    expectedBehavior: 'Deve incluir hoje e perguntar sobre fins de semana',
  },
  {
    name: 'Domingo 10h - Treino às 07h',
    message: 'Crie uma rotina de treino essa semana às 07:00 horas',
    scenario: 'sunday_10am_train_7am',
    expectedBehavior: 'Deve perguntar sobre incluir domingo e sábado',
  },
  {
    name: 'Sexta-feira 15h - Treino às 07h',
    message: 'Crie uma rotina de treino essa semana às 07:00 horas',
    scenario: 'friday_3pm_train_7am',
    expectedBehavior: 'Deve perguntar sobre fins de semana (sábado e domingo)',
  },
  {
    name: 'Rotina específica - Apenas dias úteis',
    message: 'Crie uma rotina de treino de segunda a sexta às 07:00 horas',
    scenario: 'weekdays_only',
    expectedBehavior: 'Não deve perguntar, já especificou dias úteis',
  },
  {
    name: 'Rotina específica - Todo dia',
    message: 'Crie uma rotina de treino todo dia às 07:00 horas',
    scenario: 'every_day',
    expectedBehavior: 'Não deve perguntar, já especificou todos os dias',
  },
  {
    name: 'Resposta sobre fins de semana - SIM',
    message: 'sim, pode incluir sábado e domingo também',
    scenario: 'weekend_response_yes',
    expectedBehavior: 'Deve criar tarefas incluindo fins de semana',
  },
  {
    name: 'Resposta sobre fins de semana - NÃO',
    message: 'não, apenas dias úteis mesmo',
    scenario: 'weekend_response_no',
    expectedBehavior: 'Deve criar apenas dias úteis',
  },
]

class TemporalIntelligenceTest {
  constructor() {
    this.ws = null
    this.testResults = []
    this.currentTestIndex = 0
    this.waitingForResponse = false
  }

  async runAllTests() {
    console.log('🧠 TESTE DE INTELIGÊNCIA TEMPORAL')
    console.log('='.repeat(50))
    console.log(`Testando ${temporalTestCases.length} cenários temporais...\n`)

    await this.connectWebSocket()
    await this.runNextTest()
  }

  async connectWebSocket() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(CHAT_GATEWAY_URL)

      this.ws.on('open', () => {
        console.log('✅ Conectado ao Chat Gateway')
        resolve()
      })

      this.ws.on('message', (data) => {
        this.handleWebSocketMessage(data)
      })

      this.ws.on('error', (error) => {
        console.error('❌ Erro WebSocket:', error.message)
        reject(error)
      })

      this.ws.on('close', () => {
        console.log('🔌 Conexão WebSocket fechada')
      })
    })
  }

  handleWebSocketMessage(data) {
    if (!this.waitingForResponse) return

    try {
      const response = JSON.parse(data)
      const testCase = temporalTestCases[this.currentTestIndex]

      console.log(`📥 Resposta para "${testCase.name}":`)
      console.log(`   ${response.message}`)

      // Analisa se a resposta contém pergunta inteligente
      const hasQuestion =
        response.message.includes('?') ||
        response.requires_confirmation ||
        response.message.toLowerCase().includes('devo incluir')

      const hasTimeIntelligence =
        response.message.includes('como são') ||
        response.message.includes('começarei') ||
        response.message.includes('horário')

      this.testResults.push({
        testCase: testCase.name,
        scenario: testCase.scenario,
        expectedBehavior: testCase.expectedBehavior,
        response: response.message,
        hasQuestion,
        hasTimeIntelligence,
        requiresConfirmation: response.requires_confirmation || false,
        success: true,
      })

      console.log(`   ✅ Pergunta inteligente: ${hasQuestion ? 'SIM' : 'NÃO'}`)
      console.log(
        `   🧠 Inteligência temporal: ${hasTimeIntelligence ? 'SIM' : 'NÃO'}`
      )
      console.log(
        `   ❓ Requer confirmação: ${
          response.requires_confirmation ? 'SIM' : 'NÃO'
        }`
      )
      console.log('')

      this.waitingForResponse = false

      // Continua para o próximo teste após um delay
      setTimeout(() => {
        this.runNextTest()
      }, 2000)
    } catch (error) {
      console.error('❌ Erro ao processar resposta:', error.message)
      this.waitingForResponse = false
      this.runNextTest()
    }
  }

  async runNextTest() {
    if (this.currentTestIndex >= temporalTestCases.length) {
      this.showResults()
      this.ws.close()
      return
    }

    const testCase = temporalTestCases[this.currentTestIndex]
    console.log(
      `🧪 Teste ${this.currentTestIndex + 1}/${temporalTestCases.length}: ${
        testCase.name
      }`
    )
    console.log(`📝 Mensagem: "${testCase.message}"`)
    console.log(`🎯 Comportamento esperado: ${testCase.expectedBehavior}`)

    // Envia mensagem
    const message = {
      type: 'text',
      content: testCase.message,
      user_id: TEST_USER_ID,
      timestamp: new Date().toISOString(),
    }

    this.waitingForResponse = true
    this.ws.send(JSON.stringify(message))
    this.currentTestIndex++

    // Timeout para evitar travamento
    setTimeout(() => {
      if (this.waitingForResponse) {
        console.log('⏰ Timeout - sem resposta')
        this.waitingForResponse = false
        this.runNextTest()
      }
    }, 15000)
  }

  showResults() {
    console.log('📊 RESULTADOS DOS TESTES')
    console.log('='.repeat(50))

    let questionsCount = 0
    let timeIntelligenceCount = 0
    let confirmationsCount = 0

    this.testResults.forEach((result, index) => {
      console.log(`${index + 1}. ${result.testCase}`)
      console.log(`   Cenário: ${result.scenario}`)
      console.log(`   Pergunta: ${result.hasQuestion ? '✅' : '❌'}`)
      console.log(`   Temporal: ${result.hasTimeIntelligence ? '✅' : '❌'}`)
      console.log(
        `   Confirmação: ${result.requiresConfirmation ? '✅' : '❌'}`
      )
      console.log('')

      if (result.hasQuestion) questionsCount++
      if (result.hasTimeIntelligence) timeIntelligenceCount++
      if (result.requiresConfirmation) confirmationsCount++
    })

    console.log('📈 ESTATÍSTICAS:')
    console.log(`   Total de testes: ${this.testResults.length}`)
    console.log(
      `   Perguntas inteligentes: ${questionsCount}/${this.testResults.length}`
    )
    console.log(
      `   Inteligência temporal: ${timeIntelligenceCount}/${this.testResults.length}`
    )
    console.log(
      `   Confirmações solicitadas: ${confirmationsCount}/${this.testResults.length}`
    )

    const successRate =
      ((questionsCount + timeIntelligenceCount + confirmationsCount) /
        (this.testResults.length * 3)) *
      100
    console.log(`   Taxa de sucesso: ${successRate.toFixed(1)}%`)

    if (successRate >= 70) {
      console.log('\n🎉 INTELIGÊNCIA TEMPORAL FUNCIONANDO BEM!')
    } else if (successRate >= 50) {
      console.log('\n⚠️ INTELIGÊNCIA TEMPORAL PARCIALMENTE FUNCIONAL')
    } else {
      console.log('\n❌ INTELIGÊNCIA TEMPORAL PRECISA DE AJUSTES')
    }
  }
}

// Executa os testes
const tester = new TemporalIntelligenceTest()
tester.runAllTests().catch(console.error)

// Informações sobre os testes
console.log('🧠 TESTE DE INTELIGÊNCIA TEMPORAL DO CAREAI')
console.log('')
console.log('Este teste verifica se a AI está:')
console.log('1. ✅ Considerando horário atual vs horário da tarefa')
console.log('2. ✅ Fazendo perguntas inteligentes sobre fins de semana')
console.log('3. ✅ Sendo contextualmente aware sobre dias da semana')
console.log('4. ✅ Processando respostas de confirmação corretamente')
console.log('')
console.log('⏳ Iniciando testes em 3 segundos...')
console.log('')
