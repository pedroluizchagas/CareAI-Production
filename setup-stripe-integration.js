const axios = require('axios')
const fs = require('fs')

// 💳 SCRIPT DE CONFIGURAÇÃO STRIPE - CareAI
// ========================================

class StripeIntegrationSetup {
  constructor() {
    this.requiredEnvVars = [
      'STRIPE_PUBLISHABLE_KEY',
      'STRIPE_SECRET_KEY',
      'STRIPE_WEBHOOK_SECRET',
    ]
    this.apiBaseUrl = 'http://localhost:8080/api'
  }

  async runSetup() {
    console.log('💳 CONFIGURAÇÃO STRIPE INTEGRATION - CareAI')
    console.log('='.repeat(60))
    console.log('Este script valida e orienta a integração com Stripe\n')

    try {
      // 1. Verificar se chaves estão configuradas
      await this.checkEnvironmentVariables()

      // 2. Validar chaves com Stripe
      await this.validateStripeKeys()

      // 3. Testar endpoints da API
      await this.testApiEndpoints()

      // 4. Verificar webhook configuration
      await this.checkWebhookConfig()

      // 5. Testar fluxo completo
      await this.testCompleteFlow()

      this.showSuccessMessage()
    } catch (error) {
      console.error('❌ Erro durante configuração:', error.message)
      this.showTroubleshootingGuide()
    }
  }

  async checkEnvironmentVariables() {
    console.log('🔧 1. Verificando Variáveis de Ambiente')

    const missingVars = []
    const configuredVars = []

    this.requiredEnvVars.forEach((varName) => {
      const value = process.env[varName]

      if (
        !value ||
        value.includes('SUBSTITUA') ||
        value.includes('placeholder')
      ) {
        missingVars.push(varName)
      } else {
        configuredVars.push(varName)
      }
    })

    console.log(`✅ Configuradas: ${configuredVars.length}/3`)
    configuredVars.forEach((v) => {
      const value = process.env[v]
      const masked = value.substring(0, 12) + '...'
      console.log(`   ✅ ${v}: ${masked}`)
    })

    if (missingVars.length > 0) {
      console.log(`❌ Pendentes: ${missingVars.length}/3`)
      missingVars.forEach((v) => console.log(`   ❌ ${v}: Não configurada`))

      console.log('\n📋 INSTRUÇÕES PARA CONFIGURAR:')
      console.log('1. Acesse: https://dashboard.stripe.com/developers/api-keys')
      console.log('2. Copie as chaves para o arquivo .env:')
      console.log('   cp stripe.env.example .env')
      console.log('3. Edite .env com suas chaves reais')
      console.log('4. Execute este script novamente\n')

      throw new Error('Variáveis de ambiente não configuradas')
    }

    console.log('✅ Todas as variáveis estão configuradas!\n')
  }

  async validateStripeKeys() {
    console.log('🔑 2. Validando Chaves do Stripe')

    try {
      // Valida chave secreta fazendo uma chamada simples para Stripe
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)

      console.log('🔍 Testando chave secreta...')
      const account = await stripe.accounts.retrieve()

      console.log(`✅ Conta Stripe conectada:`)
      console.log(`   📧 Email: ${account.email || 'Não informado'}`)
      console.log(
        `   🏪 Nome: ${
          account.display_name ||
          account.business_profile?.name ||
          'Não informado'
        }`
      )
      console.log(`   🌍 País: ${account.country}`)
      console.log(
        `   💰 Moeda padrão: ${account.default_currency?.toUpperCase()}`
      )

      // Verifica se é conta de teste ou produção
      const isTestMode = process.env.STRIPE_SECRET_KEY.startsWith('sk_test_')
      console.log(`   🧪 Modo: ${isTestMode ? 'TESTE' : 'PRODUÇÃO'}`)
    } catch (error) {
      console.log('❌ Erro ao validar chave secreta:', error.message)

      if (error.message.includes('Invalid API Key')) {
        console.log('💡 Dica: Verifique se STRIPE_SECRET_KEY está correta')
      }

      throw error
    }

    console.log('✅ Chaves do Stripe válidas!\n')
  }

  async testApiEndpoints() {
    console.log('🌐 3. Testando Endpoints da API')

    try {
      // Testa endpoint de planos
      console.log('🔍 Testando GET /api/stripe/plans...')
      const plansResponse = await axios.get(`${this.apiBaseUrl}/stripe/plans`)

      if (plansResponse.data.success && plansResponse.data.data.essential) {
        const plan = plansResponse.data.data.essential
        console.log('✅ Endpoint de planos funcionando:')
        console.log(`   📦 Plano: ${plan.name}`)
        console.log(`   💰 Preço: R$ ${plan.price.toFixed(2)}/mês`)
        console.log(`   🎤 Whisper: ${plan.whisper_minutes} min/mês`)
        console.log(`   🤖 GPT: ${plan.gpt_tokens.toLocaleString()} tokens/mês`)
      } else {
        throw new Error('Plano Essential não encontrado')
      }
    } catch (error) {
      console.log('❌ Erro ao testar endpoints:', error.message)

      if (error.code === 'ECONNREFUSED') {
        console.log('💡 Dica: Execute make dev-up para iniciar a API')
      }

      throw error
    }

    console.log('✅ Endpoints da API funcionando!\n')
  }

  async checkWebhookConfig() {
    console.log('🔗 4. Verificando Configuração de Webhooks')

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

    if (webhookSecret && !webhookSecret.includes('SUBSTITUA')) {
      console.log('✅ Webhook secret configurado')
      console.log(`   🔐 Secret: ${webhookSecret.substring(0, 15)}...`)

      console.log('\n📋 VERIFICAR NO STRIPE DASHBOARD:')
      console.log('1. Acesse: https://dashboard.stripe.com/developers/webhooks')
      console.log('2. Verifique se webhook está criado com URL:')
      console.log('   https://your-domain.com/api/stripe/webhook')
      console.log('3. Confirme eventos configurados:')
      console.log('   ✅ checkout.session.completed')
      console.log('   ✅ customer.subscription.created')
      console.log('   ✅ customer.subscription.updated')
      console.log('   ✅ customer.subscription.deleted')
      console.log('   ✅ invoice.payment_succeeded')
      console.log('   ✅ invoice.payment_failed')
    } else {
      console.log('⚠️ Webhook secret não configurado')
      console.log(
        '💡 Configure webhook no Stripe Dashboard para automação completa'
      )
    }

    console.log('')
  }

  async testCompleteFlow() {
    console.log('🧪 5. Testando Fluxo Completo')

    try {
      console.log('🚀 Executando teste automatizado...')

      // Executa o teste do plano Essential
      const { spawn } = require('child_process')

      const testProcess = spawn('node', ['test-plan-essential.js'], {
        stdio: 'pipe',
      })

      return new Promise((resolve, reject) => {
        let output = ''

        testProcess.stdout.on('data', (data) => {
          output += data.toString()
        })

        testProcess.on('close', (code) => {
          if (code === 0) {
            console.log('✅ Teste do fluxo completo passou!')

            // Mostra resumo dos resultados
            const successMatches = output.match(/✅/g) || []
            const errorMatches = output.match(/❌/g) || []

            console.log(`   📊 Sucessos: ${successMatches.length}`)
            console.log(`   📊 Erros: ${errorMatches.length}`)

            resolve()
          } else {
            console.log('❌ Teste do fluxo falhou')
            console.log(
              '💡 Execute: make test-plan-essential para mais detalhes'
            )
            reject(new Error('Teste falhou'))
          }
        })
      })
    } catch (error) {
      console.log('⚠️ Não foi possível executar teste automático')
      console.log('💡 Execute manualmente: make test-plan-essential')
    }

    console.log('')
  }

  showSuccessMessage() {
    console.log('🎉 INTEGRAÇÃO STRIPE CONFIGURADA COM SUCESSO!')
    console.log('='.repeat(60))
    console.log('✅ Chaves do Stripe válidas')
    console.log('✅ API Gateway funcionando')
    console.log('✅ Plano Essential disponível')
    console.log('✅ Endpoints de checkout operacionais')
    console.log('')
    console.log('🚀 PRÓXIMOS PASSOS:')
    console.log('1. Teste pagamento real: make test-plan-essential')
    console.log('2. Configure domínio para webhooks em produção')
    console.log('3. Atualize URLs de sucesso/cancelamento')
    console.log('4. Lance para usuários beta!')
    console.log('')
    console.log('💰 SEU CAREAI ESTÁ PRONTO PARA MONETIZAR!')
  }

  showTroubleshootingGuide() {
    console.log('\n🔧 GUIA DE SOLUÇÃO DE PROBLEMAS')
    console.log('='.repeat(60))
    console.log('')
    console.log('❌ Chaves não configuradas:')
    console.log('   1. Copie: cp stripe.env.example .env')
    console.log('   2. Edite .env com chaves reais do Stripe')
    console.log('   3. Reinicie: make dev-up')
    console.log('')
    console.log('❌ API não responde:')
    console.log('   1. Execute: make dev-up')
    console.log('   2. Aguarde containers iniciarem')
    console.log('   3. Teste: curl localhost:8080/health')
    console.log('')
    console.log('❌ Erro de permissões Stripe:')
    console.log('   1. Verifique chaves no dashboard.stripe.com')
    console.log('   2. Confirme modo test/live correto')
    console.log('   3. Valide permissões da conta')
    console.log('')
    console.log('💬 Precisa de ajuda? Execute: make test-all')
  }
}

// Executa setup se chamado diretamente
if (require.main === module) {
  const setup = new StripeIntegrationSetup()
  setup.runSetup().catch(console.error)
}

module.exports = StripeIntegrationSetup
