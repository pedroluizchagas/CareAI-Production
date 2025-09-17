#!/usr/bin/env node

/**
 * Quick Integration Setup Script
 * Helps set up frontend ↔ backend integration quickly
 */

const fs = require('fs')
const path = require('path')

console.log('🚀 CareAI Frontend Integration Setup\n')

// Check if .env.local exists
const envPath = path.join(__dirname, '.env.local')
const envExists = fs.existsSync(envPath)

if (!envExists) {
  console.log('📄 Creating .env.local file...')

  const envContent = `# Backend Configuration
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_CHAT_GATEWAY_URL=ws://localhost:4000/ws
NEXT_PUBLIC_NLU_PIPELINE_URL=http://localhost:8000

# Environment
NEXT_PUBLIC_ENV=development

# Auth Configuration (when implemented)
NEXT_PUBLIC_AUTH_ENABLED=false

# Features Flags
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_ENABLE_VOICE_CHAT=false
NEXT_PUBLIC_ENABLE_ANALYTICS=false

# API Timeouts (milliseconds)
NEXT_PUBLIC_API_TIMEOUT=30000
NEXT_PUBLIC_WEBSOCKET_TIMEOUT=5000

# Debug
NEXT_PUBLIC_DEBUG_API=true
NEXT_PUBLIC_DEBUG_WEBSOCKET=true
`

  try {
    fs.writeFileSync(envPath, envContent)
    console.log('✅ .env.local created successfully')
  } catch (error) {
    console.error('❌ Failed to create .env.local:', error.message)
  }
} else {
  console.log('✅ .env.local already exists')
}

// Check backend connectivity
console.log('\n🔍 Checking backend connectivity...')

const checkBackend = async (url, name) => {
  try {
    const response = await fetch(`${url}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })

    if (response.ok) {
      console.log(`✅ ${name} is running (${url})`)
      return true
    } else {
      console.log(`⚠️ ${name} responded but not healthy (${url})`)
      return false
    }
  } catch (error) {
    console.log(`❌ ${name} is not accessible (${url})`)
    return false
  }
}

const checkServices = async () => {
  const chatGateway = await checkBackend(
    'http://localhost:4000',
    'chat-gateway'
  )
  const nluPipeline = await checkBackend(
    'http://localhost:8000',
    'nlu-pipeline'
  )

  console.log('\n📊 Backend Status Summary:')
  console.log(
    `   🐹 chat-gateway (Go): ${chatGateway ? '✅ Running' : '❌ Not running'}`
  )
  console.log(
    `   🐍 nlu-pipeline (Python): ${nluPipeline ? '✅ Running' : '❌ Not running'}`
  )

  if (!chatGateway || !nluPipeline) {
    console.log('\n🚨 Some backend services are not running!')
    console.log('\n📋 To start the backend services:')
    console.log('   1. Terminal 1: cd services/chat-gateway && go run main.go')
    console.log('   2. Terminal 2: cd services/nlu-pipeline && python main.py')
    console.log('   3. Terminal 3: cd web-mobile/web-app && npm run dev')
  } else {
    console.log('\n🎉 All backend services are running!')
    console.log('\n🔗 Integration URLs:')
    console.log('   📱 Frontend: http://localhost:3000')
    console.log(
      '   🔧 Integration Demo: http://localhost:3000/integration-demo'
    )
    console.log('   🐹 chat-gateway: http://localhost:4000')
    console.log('   🐍 nlu-pipeline: http://localhost:8000')
  }
}

// Check if we're in a browser environment
if (typeof window === 'undefined') {
  checkServices()
} else {
  console.log('Run this script in Node.js environment')
}

console.log('\n📖 Next Steps:')
console.log('   1. Start backend services (see commands above)')
console.log('   2. Run: npm run dev')
console.log('   3. Visit: http://localhost:3000/integration-demo')
console.log('   4. Test the integration!')

console.log('\n📚 Documentation:')
console.log('   📄 Integration Guide: ./INTEGRATION-GUIDE.md')
console.log('   🔧 Troubleshooting: Check the console for errors')
console.log('   💬 Support: CareAI Engineering Team')

console.log('\n✨ Happy coding!\n')
