import { injectable } from 'inversify'
import { Message } from '../../domain/entities/Message'
import {
  IChatService,
  ChatResponse,
} from '../../application/interfaces/services/IChatService'

/**
 * Mock Chat Service Implementation
 *
 * Simple implementation for development and testing.
 * Provides basic responses without external dependencies.
 */
@injectable()
export class MockChatService implements IChatService {
  private readonly responses = [
    'Entendi! Vou ajudá-lo com isso.',
    'Interessante! Deixe-me processar sua solicitação.',
    'Posso ajudá-lo com mais alguma coisa?',
    'Ótima pergunta! Vou trabalhar nisso.',
    'Entendido! Estou processando sua mensagem.',
  ]

  async processMessage(
    message: Message,
    context?: Message[]
  ): Promise<ChatResponse> {
    // Simulate API delay
    await this.delay(500 + Math.random() * 1000)

    // Simple response logic based on message content
    const content = message.content.toLowerCase()
    let response: string

    if (content.includes('olá') || content.includes('oi')) {
      response = 'Olá! Como posso ajudá-lo hoje?'
    } else if (content.includes('tarefa') || content.includes('task')) {
      response = 'Vou ajudá-lo com suas tarefas. O que você gostaria de fazer?'
    } else if (content.includes('ajuda') || content.includes('help')) {
      response =
        'Estou aqui para ajudar! Posso auxiliá-lo com tarefas, notas e organização pessoal.'
    } else if (content.includes('obrigado') || content.includes('valeu')) {
      response = 'De nada! Fico feliz em ajudar. 😊'
    } else {
      response =
        this.responses[Math.floor(Math.random() * this.responses.length)] ||
        'Como posso ajudá-lo?'
    }

    return {
      content: response,
      metadata: {
        timestamp: new Date().toISOString(),
        service: 'mock',
        responseTime: Math.floor(500 + Math.random() * 1000),
        contextLength: context?.length || 0,
      },
    }
  }

  async isAvailable(): Promise<boolean> {
    return true
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}
