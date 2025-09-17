import { test, expect } from '@playwright/test'

// Exemplo de teste e2e para o fluxo de chat
test.describe('Chat Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navegar para a página de chat
    await page.goto('/chat')

    // Aguardar a página carregar completamente
    await page.waitForLoadState('networkidle')
  })

  test('should display chat interface', async ({ page }) => {
    // Verificar se os elementos principais estão presentes
    await expect(page.locator('[data-testid="chat-container"]')).toBeVisible()
    await expect(page.locator('[data-testid="message-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="send-button"]')).toBeVisible()

    // Verificar se o placeholder está correto
    await expect(page.locator('[data-testid="message-input"]')).toHaveAttribute(
      'placeholder',
      'Digite sua mensagem...'
    )
  })

  test('should send and receive messages', async ({ page }) => {
    const messageInput = page.locator('[data-testid="message-input"]')
    const sendButton = page.locator('[data-testid="send-button"]')
    const messagesContainer = page.locator('[data-testid="messages-container"]')

    // Enviar uma mensagem
    await messageInput.fill('Olá, como você está?')
    await sendButton.click()

    // Verificar se a mensagem do usuário apareceu
    await expect(messagesContainer.locator('[data-role="user"]')).toContainText(
      'Olá, como você está?'
    )

    // Verificar se o indicador de digitação aparece
    await expect(page.locator('[data-testid="typing-indicator"]')).toBeVisible()

    // Aguardar a resposta do assistente
    await expect(
      messagesContainer.locator('[data-role="assistant"]')
    ).toBeVisible({
      timeout: 10000,
    })

    // Verificar se o indicador de digitação desaparece
    await expect(
      page.locator('[data-testid="typing-indicator"]')
    ).not.toBeVisible()

    // Limpar o input após envio
    await expect(messageInput).toHaveValue('')
  })

  test('should handle long messages', async ({ page }) => {
    const messageInput = page.locator('[data-testid="message-input"]')
    const sendButton = page.locator('[data-testid="send-button"]')

    const longMessage =
      'Esta é uma mensagem muito longa que deveria ser quebrada em múltiplas linhas para testar como o sistema lida com texto extenso e se a interface consegue exibir corretamente mensagens longas sem quebrar o layout.'

    await messageInput.fill(longMessage)
    await sendButton.click()

    const userMessage = page.locator('[data-role="user"]').last()
    await expect(userMessage).toContainText(longMessage)

    // Verificar se a mensagem não quebra o layout
    const messageWidth = await userMessage.boundingBox()
    const containerWidth = await page
      .locator('[data-testid="messages-container"]')
      .boundingBox()

    expect(messageWidth!.width).toBeLessThanOrEqual(containerWidth!.width)
  })

  test('should show error when message fails to send', async ({ page }) => {
    // Interceptar a requisição e forçar erro
    await page.route('**/api/chat/send', (route) => {
      route.fulfill({
        status: 500,
        body: JSON.stringify({ error: 'Internal server error' }),
      })
    })

    const messageInput = page.locator('[data-testid="message-input"]')
    const sendButton = page.locator('[data-testid="send-button"]')

    await messageInput.fill('Mensagem de teste')
    await sendButton.click()

    // Verificar se o erro é exibido
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
    await expect(page.locator('[data-testid="error-message"]')).toContainText(
      'Erro ao enviar mensagem'
    )

    // Verificar se há botão de tentar novamente
    await expect(page.locator('[data-testid="retry-button"]')).toBeVisible()
  })

  test('should persist conversation history', async ({ page }) => {
    const messageInput = page.locator('[data-testid="message-input"]')
    const sendButton = page.locator('[data-testid="send-button"]')

    // Enviar primeira mensagem
    await messageInput.fill('Primeira mensagem')
    await sendButton.click()

    // Aguardar resposta
    await expect(page.locator('[data-role="assistant"]')).toBeVisible()

    // Recarregar a página
    await page.reload()
    await page.waitForLoadState('networkidle')

    // Verificar se as mensagens persistiram
    await expect(page.locator('[data-role="user"]')).toContainText(
      'Primeira mensagem'
    )
    await expect(page.locator('[data-role="assistant"]')).toBeVisible()
  })

  test('should handle keyboard shortcuts', async ({ page }) => {
    const messageInput = page.locator('[data-testid="message-input"]')

    // Focar no input
    await messageInput.focus()

    // Testar Ctrl+Enter para enviar
    await messageInput.fill('Mensagem via keyboard')
    await messageInput.press('Control+Enter')

    // Verificar se a mensagem foi enviada
    await expect(page.locator('[data-role="user"]')).toContainText(
      'Mensagem via keyboard'
    )

    // Testar Escape para limpar
    await messageInput.fill('Texto a ser limpo')
    await messageInput.press('Escape')

    // Verificar se o input foi limpo
    await expect(messageInput).toHaveValue('')
  })

  test('should be responsive on mobile', async ({ page }) => {
    // Configurar viewport mobile
    await page.setViewportSize({ width: 375, height: 667 })

    // Verificar se o layout se adapta
    const chatContainer = page.locator('[data-testid="chat-container"]')
    const messageInput = page.locator('[data-testid="message-input"]')

    await expect(chatContainer).toBeVisible()
    await expect(messageInput).toBeVisible()

    // Verificar se o input ocupa toda a largura disponível
    const inputBox = await messageInput.boundingBox()
    expect(inputBox!.width).toBeGreaterThan(300)

    // Testar funcionalidade em mobile
    await messageInput.fill('Mensagem mobile')
    await page.locator('[data-testid="send-button"]').click()

    await expect(page.locator('[data-role="user"]')).toContainText(
      'Mensagem mobile'
    )
  })

  test('should handle multiple conversations', async ({ page }) => {
    // Criar nova conversa
    await page.locator('[data-testid="new-conversation"]').click()

    // Verificar se uma nova conversa foi criada
    await expect(
      page.locator('[data-testid="conversation-list"] .active')
    ).toBeVisible()

    // Enviar mensagem na nova conversa
    await page
      .locator('[data-testid="message-input"]')
      .fill('Primeira conversa')
    await page.locator('[data-testid="send-button"]').click()

    // Criar segunda conversa
    await page.locator('[data-testid="new-conversation"]').click()
    await page.locator('[data-testid="message-input"]').fill('Segunda conversa')
    await page.locator('[data-testid="send-button"]').click()

    // Verificar se existem duas conversas
    await expect(
      page.locator('[data-testid="conversation-list"] .conversation')
    ).toHaveCount(2)

    // Alternar entre conversas
    await page
      .locator('[data-testid="conversation-list"] .conversation')
      .first()
      .click()
    await expect(page.locator('[data-role="user"]')).toContainText(
      'Primeira conversa'
    )

    await page
      .locator('[data-testid="conversation-list"] .conversation')
      .last()
      .click()
    await expect(page.locator('[data-role="user"]')).toContainText(
      'Segunda conversa'
    )
  })
})
