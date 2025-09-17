import { Message } from '../../domain/entities/Message'
import {
  IChatService,
  ChatResponse,
} from '../../application/interfaces/services/IChatService'

export class ChatService implements IChatService {
  private readonly baseUrl: string
  private readonly timeout: number = 30000 // Request timeout

  constructor(
    baseUrl: string = process.env['CHAT_GATEWAY_URL'] || 'http://localhost:4000'
  ) {
    this.baseUrl = baseUrl
  }

  async processMessage(
    message: Message,
    context?: Message[] // Chat context for continuity
  ): Promise<ChatResponse> {
    try {
      // For now, implement fallback response
      // In real implementation, this would call the Chat Gateway
      return this.getFallbackResponse(message.content)
    } catch (error) {
      console.error('ChatService error:', error)
      return this.getErrorResponse()
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(5000),
      })
      return response.ok
    } catch {
      return false
    }
  }

  private getFallbackResponse(input: string): ChatResponse {
    const lowerInput = input.toLowerCase()

    if (
      lowerInput.includes('oi') ||
      lowerInput.includes('olá') ||
      lowerInput.includes('hello')
    ) {
      return {
        content:
          '👋 Olá! Eu sou o CareAI, seu assistente pessoal inteligente. Posso te ajudar com tarefas, notas, agenda e muito mais. Como posso ajudar você hoje?',
        metadata: { type: 'greeting', confidence: 0.95 },
      }
    }

    if (
      lowerInput.includes('tarefa') ||
      lowerInput.includes('task') ||
      lowerInput.includes('to-do')
    ) {
      return {
        content:
          '📋 Perfeito! Posso te ajudar com tarefas. Você quer:\n\n• Criar uma nova tarefa\n• Ver suas tarefas pendentes\n• Marcar uma tarefa como concluída\n• Organizar por prioridade\n\nO que você gostaria de fazer?',
        metadata: { type: 'task_management', confidence: 0.9 },
      }
    }

    if (
      lowerInput.includes('agenda') ||
      lowerInput.includes('compromisso') ||
      lowerInput.includes('reunião')
    ) {
      return {
        content:
          '📅 Vou te ajudar com sua agenda! Posso:\n\n• Agendar compromissos\n• Verificar sua disponibilidade\n• Criar lembretes\n• Organizar sua semana\n\nConte-me mais sobre o que você precisa.',
        metadata: { type: 'calendar', confidence: 0.9 },
      }
    }

    if (
      lowerInput.includes('nota') ||
      lowerInput.includes('anotação') ||
      lowerInput.includes('lembrete')
    ) {
      return {
        content:
          '📝 Ótimo! Posso te ajudar com notas e anotações. Você pode:\n\n• Criar notas rápidas\n• Organizar por categorias\n• Buscar em suas anotações\n• Compartilhar notas importantes\n\nO que você gostaria de anotar?',
        metadata: { type: 'notes', confidence: 0.9 },
      }
    }

    if (
      lowerInput.includes('ajuda') ||
      lowerInput.includes('help') ||
      lowerInput.includes('o que')
    ) {
      return {
        content:
          '🤖 Eu sou o CareAI e posso te ajudar com:\n\n📋 **Tarefas**: Criar, organizar e acompanhar seus to-dos\n📅 **Agenda**: Gerenciar compromissos e lembretes\n📝 **Notas**: Criar e organizar anotações\n💰 **Finanças**: Controlar gastos e receitas\n📊 **Relatórios**: Análises de produtividade\n\nDiga-me com o que você precisa de ajuda!',
        metadata: { type: 'help', confidence: 0.95 },
      }
    }

    return {
      content: `Entendi que você disse: "${input}". Estou aqui para ajudar! Posso te auxiliar com tarefas, agenda, notas e muito mais. Como posso ser útil hoje? 🤖`,
      metadata: { type: 'fallback', confidence: 0.7 },
    }
  }

  private getErrorResponse(): ChatResponse {
    return {
      content:
        'Desculpe, estou com dificuldades técnicas no momento. Tente novamente em alguns instantes. 🔧',
      metadata: { type: 'error', confidence: 1.0 },
    }
  }
}
