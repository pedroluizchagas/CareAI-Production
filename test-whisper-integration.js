#!/usr/bin/env node

// 🎙️ Test Script para Whisper Integration
// Testa se o sistema de áudio → transcrição → ação está funcionando

const WebSocket = require('ws')
const fs = require('fs')
const path = require('path')

console.log('🎙️ Testing CareAI Whisper Integration...\n')

// Configurações
const CHAT_GATEWAY_URL = 'ws://localhost:4000/ws?user_id=test-user-audio'
const NLU_PIPELINE_URL = 'http://localhost:8000'

// Função para testar conectividade
async function testConnectivity() {
  console.log('📡 Testing connectivity...')

  try {
    // Testa NLU Pipeline
    const nluResponse = await fetch(`${NLU_PIPELINE_URL}/health`)
    console.log(`✅ NLU Pipeline: ${nluResponse.ok ? 'Online' : 'Offline'}`)

    // Testa Chat Gateway
    const chatResponse = await fetch('http://localhost:4000/health')
    console.log(`✅ Chat Gateway: ${chatResponse.ok ? 'Online' : 'Offline'}`)

    return nluResponse.ok && chatResponse.ok
  } catch (error) {
    console.log(`❌ Connectivity error: ${error.message}`)
    return false
  }
}

// Função para testar formatos de áudio suportados
async function checkAudioSupport() {
  console.log('\n🎵 Checking audio format support...')

  try {
    const response = await fetch(`${NLU_PIPELINE_URL}/audio-formats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })

    if (response.ok) {
      const data = await response.json()
      console.log('✅ Supported formats:', Object.keys(data.supported_formats))
      console.log('✅ Max file size:', data.max_file_size)
      console.log('✅ Recommended format:', data.recommended_format)
      return true
    }
  } catch (error) {
    console.log(`❌ Audio support check failed: ${error.message}`)
  }

  return false
}

// Função para criar áudio de teste simulado (Base64)
function createTestAudio() {
  // Simula um pequeno arquivo de áudio WebM em Base64
  // Em produção, seria um arquivo real gravado pelo usuário
  const testAudioBase64 = `UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+D0t2IdBjiS2e/Meiw="`

  return {
    audioData: testAudioBase64,
    audioFormat: 'audio/wav',
    duration: 2000,
  }
}

// Função para testar transcrição via HTTP (direto no NLU)
async function testDirectTranscription() {
  console.log('\n🔍 Testing direct transcription API...')

  try {
    // Cria FormData para simular upload
    const FormData = require('form-data')
    const form = new FormData()

    // Simula arquivo de áudio
    const audioBuffer = Buffer.from(createTestAudio().audioData, 'base64')
    form.append('audio', audioBuffer, {
      filename: 'test.wav',
      contentType: 'audio/wav',
    })
    form.append('user_id', 'test-user-audio')

    const response = await fetch(`${NLU_PIPELINE_URL}/transcribe`, {
      method: 'POST',
      body: form,
      headers: form.getHeaders(),
    })

    if (response.ok) {
      const result = await response.json()
      console.log('✅ Direct transcription successful:')
      console.log(`   Text: "${result.transcription.text}"`)
      console.log(`   Confidence: ${result.transcription.confidence}`)
      console.log(`   Intent: ${result.nlu.intent}`)
      console.log(`   Combined Confidence: ${result.combined_confidence}`)
      return true
    } else {
      const error = await response.text()
      console.log(`❌ Direct transcription failed: ${error}`)
    }
  } catch (error) {
    console.log(`❌ Direct transcription error: ${error.message}`)
  }

  return false
}

// Função para testar áudio via WebSocket
function testWebSocketAudio() {
  return new Promise((resolve, reject) => {
    console.log('\n🎙️ Testing WebSocket audio processing...\n')

    const ws = new WebSocket(CHAT_GATEWAY_URL)
    let testResults = []

    ws.on('open', () => {
      console.log('🔌 WebSocket connected!')

      // Teste 1: Áudio simulado para "Crie uma tarefa"
      setTimeout(() => {
        console.log('📤 Test 1: Enviando áudio simulado para criação de tarefa')

        const testAudio = createTestAudio()
        const audioMessage = {
          id: 'audio-test-1',
          user_id: 'test-user-audio',
          type: 'audio',
          audio_data: testAudio.audioData,
          audio_format: testAudio.audioFormat,
          duration: testAudio.duration,
          timestamp: new Date().toISOString(),
          correlation_id: 'test-audio-task',
        }

        ws.send(JSON.stringify(audioMessage))
      }, 1000)

      // Encerra teste após 10 segundos
      setTimeout(() => {
        ws.close()
        resolve(testResults)
      }, 10000)
    })

    ws.on('message', (data) => {
      const response = JSON.parse(data.toString())

      console.log(`📥 Audio Response:`)
      console.log(`   Type: ${response.type}`)
      console.log(`   Intent: ${response.intent || 'N/A'}`)
      console.log(`   Confidence: ${response.confidence || 'N/A'}`)
      console.log(`   Content: ${response.content?.substring(0, 100)}...`)

      // Verifica se foi processado com sucesso
      const isSuccessful =
        response.content?.includes('🎙️') && !response.content?.includes('Erro')

      testResults.push({
        type: response.type,
        intent: response.intent,
        confidence: response.confidence,
        success: isSuccessful,
        correlationId: response.correlation_id,
      })

      console.log(`   Status: ${isSuccessful ? '✅ SUCCESS' : '❌ FAILED'}\n`)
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

// Função para verificar se OpenAI API Key está configurada
async function checkOpenAIConfig() {
  console.log('\n🔑 Checking OpenAI API configuration...')

  // Verifica via endpoint do NLU
  try {
    const response = await fetch(`${NLU_PIPELINE_URL}/health`)
    if (response.ok) {
      const data = await response.json()

      // Se o serviço está rodando, tenta fazer uma chamada de teste
      const hasOpenAI =
        process.env.OPENAI_API_KEY || (data.services && data.services.openai)

      if (hasOpenAI) {
        console.log('✅ OpenAI API configuration detected')
        return true
      } else {
        console.log('⚠️  OpenAI API key not configured')
        console.log(
          '   Set OPENAI_API_KEY environment variable for full functionality'
        )
        return false
      }
    }
  } catch (error) {
    console.log(`❌ Could not check OpenAI config: ${error.message}`)
  }

  return false
}

// Função principal
async function runWhisperTests() {
  try {
    console.log('🧪 Running Whisper Integration Tests\n')

    // 1. Teste de conectividade
    const isConnected = await testConnectivity()
    if (!isConnected) {
      console.log('\n❌ Services are not running. Start with:')
      console.log('   make dev-up-ai')
      console.log('   # or')
      console.log(
        '   docker-compose -f docker-compose.dev.yml --profile ai-services up -d'
      )
      return
    }

    // 2. Verificar configuração OpenAI
    const hasOpenAI = await checkOpenAIConfig()
    if (!hasOpenAI) {
      console.log('\n⚠️  Whisper tests will be limited without OpenAI API key')
    }

    // 3. Verificar suporte a áudio
    const audioSupported = await checkAudioSupport()
    if (!audioSupported) {
      console.log('\n❌ Audio support not available')
      return
    }

    // 4. Teste direto da API de transcrição
    if (hasOpenAI) {
      await testDirectTranscription()
    }

    // 5. Teste via WebSocket
    const results = await testWebSocketAudio()

    // Relatório final
    console.log('\n📊 WHISPER INTEGRATION TEST RESULTS:')
    console.log('='.repeat(50))

    let successCount = 0
    results.forEach((result, index) => {
      const status = result.success ? '✅ PASSED' : '❌ FAILED'
      console.log(
        `Audio Test ${index + 1}: ${status} (Type: ${result.type}, Intent: ${
          result.intent
        })`
      )
      if (result.success) successCount++
    })

    console.log('='.repeat(50))
    console.log(
      `📈 Success Rate: ${successCount}/${results.length} (${Math.round(
        (successCount / results.length) * 100
      )}%)`
    )

    if (successCount === results.length) {
      console.log(
        '\n🎉 ALL WHISPER TESTS PASSED! Voice-to-Action funcionando perfeitamente!'
      )
    } else if (successCount > 0) {
      console.log(
        '\n⚠️  Some tests passed. Check OpenAI API key configuration.'
      )
    } else {
      console.log('\n❌ All tests failed. Check configuration and logs.')
    }

    // Instruções finais
    console.log('\n📝 Next Steps:')
    console.log('   1. Configure OPENAI_API_KEY for full functionality')
    console.log('   2. Test with real audio in the frontend')
    console.log(
      '   3. Try: "Crie uma rotina de treino essa semana às 07:00" via voice'
    )
  } catch (error) {
    console.log(`❌ Test error: ${error.message}`)
  }
}

// Executa os testes
runWhisperTests()
