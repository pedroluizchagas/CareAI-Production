import { test, expect, type Page } from '@playwright/test'

// Configuracoes de teste
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000'
const API_URL = process.env.API_URL || 'http://localhost:8080'

// Dados de teste
const testUser = {
  name: 'Usuario E2E Teste',
  email: `teste.e2e.${Date.now()}@careai.local`,
  password: 'MinhaSenh@Forte123!',
  phone: '(11) 99999-8888',
}

const existingUser = {
  email: 'admin@careai.com',
  password: 'password123',
}

// Funcoes auxiliares
async function waitForApiResponse(page: Page, endpoint: string) {
  return page.waitForResponse(response => 
    response.url().includes(endpoint) && response.status() < 400
  )
}

async function fillAuthForm(page: Page, data: any, mode: 'login' | 'register') {
  if (mode === 'register') {
    await page.fill('[data-testid="name-input"]', data.name)
    await page.fill('[data-testid="phone-input"]', data.phone)
    await page.fill('[data-testid="confirm-password-input"]', data.password)
  }
  
  await page.fill('[data-testid="email-input"]', data.email)
  await page.fill('[data-testid="password-input"]', data.password)
}

// Grupo de testes: Navegacao e UI
test.describe('Autenticacao - Navegacao e Interface', () => {
  test('deve carregar a pagina de autenticacao', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Verificar elementos basicos
    await expect(page).toHaveTitle(/CareAI/)
    await expect(page.locator('text=Entrar na sua conta')).toBeVisible()
    await expect(page.locator('[data-testid="email-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="password-input"]')).toBeVisible()
  })

  test('deve alternar entre login e registro', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Iniciar no modo login
    await expect(page.locator('text=Entrar na sua conta')).toBeVisible()
    
    // Alternar para registro
    await page.click('text=Cadastre-se aqui')
    await expect(page.locator('text=Criar sua conta')).toBeVisible()
    await expect(page.locator('[data-testid="name-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="confirm-password-input"]')).toBeVisible()
    
    // Voltar para login
    await page.click('text=Entre aqui')
    await expect(page.locator('text=Entrar na sua conta')).toBeVisible()
  })

  test('deve mostrar indicador de forca da senha no registro', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    const passwordInput = page.locator('[data-testid="password-input"]')
    
    // Senha fraca
    await passwordInput.fill('123')
    await expect(page.locator('text=Muito fraca')).toBeVisible()
    
    // Senha forte
    await passwordInput.fill('MinhaSenh@Forte123!')
    await expect(page.locator('text=Excelente')).toBeVisible()
  })
})

// Grupo de testes: Validacao de formularios
test.describe('Autenticacao - Validacao', () => {
  test('deve validar campos obrigatorios no login', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Tentar submeter sem preencher
    await page.click('[data-testid="submit-button"]')
    
    // Verificar mensagens de erro
    await expect(page.locator('text=Email e obrigatorio')).toBeVisible()
    await expect(page.locator('text=Senha e obrigatoria')).toBeVisible()
  })

  test('deve validar formato de email', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Email invalido
    await page.fill('[data-testid="email-input"]', 'email-invalido')
    await page.fill('[data-testid="password-input"]', 'senha123')
    await page.click('[data-testid="submit-button"]')
    
    await expect(page.locator('text=Digite um email valido')).toBeVisible()
  })

  test('deve validar campos obrigatorios no registro', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    // Tentar submeter sem preencher
    await page.click('[data-testid="submit-button"]')
    
    // Verificar mensagens de erro
    await expect(page.locator('text=Nome e obrigatorio')).toBeVisible()
    await expect(page.locator('text=Email e obrigatorio')).toBeVisible()
    await expect(page.locator('text=Senha deve ter pelo menos 8 caracteres')).toBeVisible()
  })

  test('deve validar confirmacao de senha', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    await page.fill('[data-testid="name-input"]', 'Teste Usuario')
    await page.fill('[data-testid="email-input"]', 'teste@email.com')
    await page.fill('[data-testid="password-input"]', 'MinhaSenh@123!')
    await page.fill('[data-testid="confirm-password-input"]', 'SenhaDiferente123!')
    
    await page.click('[data-testid="submit-button"]')
    
    await expect(page.locator('text=As senhas nao coincidem')).toBeVisible()
  })

  test('deve validar forca da senha', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    await page.fill('[data-testid="name-input"]', 'Teste Usuario')
    await page.fill('[data-testid="email-input"]', 'teste@email.com')
    await page.fill('[data-testid="password-input"]', '123') // Senha fraca
    await page.fill('[data-testid="confirm-password-input"]', '123')
    
    await page.click('[data-testid="submit-button"]')
    
    await expect(page.locator('text=Senha muito fraca')).toBeVisible()
  })
})

// Grupo de testes: Funcionalidade de registro
test.describe('Autenticacao - Registro', () => {
  test('deve registrar novo usuario com sucesso', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    // Preencher formulario
    await fillAuthForm(page, testUser, 'register')
    
    // Aguardar resposta da API
    const responsePromise = waitForApiResponse(page, '/api/auth/register')
    
    // Submeter formulario
    await page.click('[data-testid="submit-button"]')
    
    // Verificar resposta
    const response = await responsePromise
    expect(response.status()).toBe(201)
    
    // Verificar redirecionamento para dashboard
    await expect(page).toHaveURL(/\/dashboard/)
    
    // Verificar elementos do dashboard
    await expect(page.locator('text=Dashboard')).toBeVisible()
  })

  test('deve impedir registro com email duplicado', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    // Tentar registrar com email existente
    await fillAuthForm(page, { ...testUser, email: existingUser.email }, 'register')
    
    await page.click('[data-testid="submit-button"]')
    
    // Verificar mensagem de erro
    await expect(page.locator('text=Este email ja esta em uso')).toBeVisible()
  })

  test('deve formatar telefone automaticamente', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    const phoneInput = page.locator('[data-testid="phone-input"]')
    
    // Digitar numeros
    await phoneInput.fill('11999998888')
    
    // Verificar formatacao automatica
    await expect(phoneInput).toHaveValue('(11) 99999-8888')
  })
})

// Grupo de testes: Funcionalidade de login
test.describe('Autenticacao - Login', () => {
  test('deve fazer login com credenciais validas', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Preencher formulario
    await fillAuthForm(page, existingUser, 'login')
    
    // Aguardar resposta da API
    const responsePromise = waitForApiResponse(page, '/api/auth/login')
    
    // Submeter formulario
    await page.click('[data-testid="submit-button"]')
    
    // Verificar resposta
    const response = await responsePromise
    expect(response.status()).toBe(200)
    
    // Verificar redirecionamento
    await expect(page).toHaveURL(/\/dashboard/)
  })

  test('deve rejeitar credenciais invalidas', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Credenciais incorretas
    await fillAuthForm(page, { 
      email: existingUser.email, 
      password: 'senha_errada' 
    }, 'login')
    
    await page.click('[data-testid="submit-button"]')
    
    // Verificar mensagem de erro
    await expect(page.locator('text=Email ou senha incorretos')).toBeVisible()
  })

  test('deve mostrar loading durante autenticacao', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    await fillAuthForm(page, existingUser, 'login')
    
    // Clicar e verificar estado de loading
    await page.click('[data-testid="submit-button"]')
    await expect(page.locator('text=Entrando...')).toBeVisible()
    
    // Aguardar conclusao
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 })
  })
})

// Grupo de testes: Rate limiting
test.describe('Autenticacao - Rate Limiting', () => {
  test('deve ativar rate limiting apos multiplas tentativas', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Fazer multiplas tentativas com credenciais invalidas
    for (let i = 0; i < 6; i++) {
      await fillAuthForm(page, { 
        email: 'usuario.inexistente@teste.com', 
        password: 'senha_errada' 
      }, 'login')
      
      await page.click('[data-testid="submit-button"]')
      
      // Aguardar resposta
      await page.waitForTimeout(500)
    }
    
    // Verificar mensagem de rate limiting
    await expect(page.locator('text=Muitas tentativas')).toBeVisible()
  })
})

// Grupo de testes: Fluxo completo
test.describe('Autenticacao - Fluxo Completo', () => {
  test('deve completar fluxo registro -> login -> logout', async ({ page }) => {
    // 1. Registro
    await page.goto(`${BASE_URL}/auth?mode=register`)
    
    const uniqueUser = {
      ...testUser,
      email: `teste.completo.${Date.now()}@careai.local`
    }
    
    await fillAuthForm(page, uniqueUser, 'register')
    await page.click('[data-testid="submit-button"]')
    
    // Verificar dashboard
    await expect(page).toHaveURL(/\/dashboard/)
    
    // 2. Logout
    await page.click('[data-testid="user-menu"]')
    await page.click('text=Sair')
    
    // Verificar redirecionamento para auth
    await expect(page).toHaveURL(/\/auth/)
    
    // 3. Login novamente
    await fillAuthForm(page, uniqueUser, 'login')
    await page.click('[data-testid="submit-button"]')
    
    // Verificar dashboard novamente
    await expect(page).toHaveURL(/\/dashboard/)
  })
})

// Grupo de testes: Acessibilidade
test.describe('Autenticacao - Acessibilidade', () => {
  test('deve ter labels corretos nos inputs', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Verificar associacao de labels
    await expect(page.locator('label[for="email"]')).toBeVisible()
    await expect(page.locator('label[for="password"]')).toBeVisible()
    
    // Modo registro
    await page.click('text=Cadastre-se aqui')
    await expect(page.locator('label[for="name"]')).toBeVisible()
    await expect(page.locator('label[for="phone"]')).toBeVisible()
  })

  test('deve ser navegavel por teclado', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Navegar por Tab
    await page.keyboard.press('Tab') // Email
    await expect(page.locator('[data-testid="email-input"]')).toBeFocused()
    
    await page.keyboard.press('Tab') // Password
    await expect(page.locator('[data-testid="password-input"]')).toBeFocused()
    
    await page.keyboard.press('Tab') // Submit button
    await expect(page.locator('[data-testid="submit-button"]')).toBeFocused()
  })

  test('deve ter contraste adequado', async ({ page }) => {
    await page.goto(`${BASE_URL}/auth`)
    
    // Verificar cores de texto (teste basico)
    const emailInput = page.locator('[data-testid="email-input"]')
    const styles = await emailInput.evaluate(el => getComputedStyle(el))
    
    // Verificar que nao esta usando cores muito claras
    expect(styles.color).not.toBe('rgb(255, 255, 255)')
    expect(styles.backgroundColor).not.toBe('rgb(0, 0, 0)')
  })
})

// Grupo de testes: Responsividade
test.describe('Autenticacao - Responsividade', () => {
  test('deve funcionar em dispositivos moveis', async ({ page }) => {
    // Simular dispositivo movel
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto(`${BASE_URL}/auth`)
    
    // Verificar elementos visiveis
    await expect(page.locator('[data-testid="email-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="password-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="submit-button"]')).toBeVisible()
    
    // Verificar que nao ha scroll horizontal
    const scrollWidth = await page.evaluate(() => document.body.scrollWidth)
    const clientWidth = await page.evaluate(() => document.body.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1) // +1 para tolerancia
  })

  test('deve funcionar em tablets', async ({ page }) => {
    // Simular tablet
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto(`${BASE_URL}/auth`)
    
    // Verificar layout
    await expect(page.locator('[data-testid="auth-form"]')).toBeVisible()
    
    // Testar modo registro
    await page.click('text=Cadastre-se aqui')
    await expect(page.locator('[data-testid="name-input"]')).toBeVisible()
  })
})

// Configuracao de cleanup
test.afterEach(async ({ page }) => {
  // Limpar localStorage/sessionStorage
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
})
