import { Message } from '../../../domain/entities/Message'

export interface ChatResponse {
  content: string
  metadata?: Record<string, unknown>
}

export interface IChatService {
  processMessage(message: Message, context?: Message[]): Promise<ChatResponse>
  isAvailable(): Promise<boolean>
}
