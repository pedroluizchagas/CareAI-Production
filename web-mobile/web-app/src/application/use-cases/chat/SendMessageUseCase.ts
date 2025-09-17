import { injectable, inject } from 'inversify'
import { Message } from '../../../domain/entities/Message'
import { Conversation } from '../../../domain/entities/Conversation'
import { ConversationId } from '../../../domain/value-objects/ConversationId'
import { UserId } from '../../../domain/value-objects/UserId'
import type { IConversationRepository } from '../../interfaces/repositories/IConversationRepository'
import type { IMessageRepository } from '../../interfaces/repositories/IMessageRepository'
import type { IChatService } from '../../interfaces/services/IChatService'
import { ISendMessageUseCase } from '../../interfaces/use-cases/ISendMessageUseCase'
import { ServiceIds } from '../../../shared/di/ServiceIds'

export interface SendMessageRequest {
  conversationId: ConversationId
  userId: UserId
  content: string
}

export interface SendMessageResponse {
  userMessage: Message
  assistantMessage: Message
}

@injectable()
export class SendMessageUseCase implements ISendMessageUseCase {
  constructor(
    @inject(ServiceIds.ConversationRepository)
    private conversationRepository: IConversationRepository,
    @inject(ServiceIds.MessageRepository)
    private messageRepository: IMessageRepository,
    @inject(ServiceIds.ChatService) private chatService: IChatService
  ) {}

  async execute(request: SendMessageRequest): Promise<SendMessageResponse> {
    // 1. Validate conversation exists and belongs to user
    const conversation = await this.conversationRepository.findById(
      request.conversationId
    )
    if (!conversation) {
      throw new Error('Conversation not found')
    }

    if (!conversation.userId.equals(request.userId)) {
      throw new Error('Unauthorized access to conversation')
    }

    // 2. Create user message
    const userMessage = Message.create({
      conversationId: request.conversationId,
      userId: request.userId,
      content: request.content,
      role: 'user',
      status: 'sent',
    })

    // 3. Save user message
    await this.messageRepository.save(userMessage)

    // 4. Add message to conversation
    conversation.addMessage(userMessage)
    await this.conversationRepository.save(conversation)

    // 5. Get conversation context
    const recentMessages = await this.messageRepository.findByConversationId(
      request.conversationId
    )
    const context = recentMessages.slice(-10) // Last 10 messages for context

    // 6. Process with AI service
    const aiResponse = await this.chatService.processMessage(
      userMessage,
      context
    )

    // 7. Create assistant message
    const assistantMessage = Message.create({
      conversationId: request.conversationId,
      userId: request.userId, // System user or assistant user
      content: aiResponse.content,
      role: 'assistant',
      status: 'sent',
      ...(aiResponse.metadata && { metadata: aiResponse.metadata }),
    })

    // 8. Save assistant message
    await this.messageRepository.save(assistantMessage)

    // 9. Add assistant message to conversation
    conversation.addMessage(assistantMessage)
    await this.conversationRepository.save(conversation)

    return {
      userMessage,
      assistantMessage,
    }
  }
}
