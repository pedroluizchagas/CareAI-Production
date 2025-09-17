import { injectable, inject } from 'inversify'
import { Conversation } from '../../../domain/entities/Conversation'
import { UserId } from '../../../domain/value-objects/UserId'
import type { IConversationRepository } from '../../interfaces/repositories/IConversationRepository'
import { ICreateConversationUseCase } from '../../interfaces/use-cases/ICreateConversationUseCase'
import { ServiceIds } from '../../../shared/di/ServiceIds'

export interface CreateConversationRequest {
  userId: UserId
  title?: string
}

export interface CreateConversationResponse {
  conversation: Conversation
}

@injectable()
export class CreateConversationUseCase implements ICreateConversationUseCase {
  constructor(
    @inject(ServiceIds.ConversationRepository)
    private conversationRepository: IConversationRepository
  ) {}

  async execute(
    request: CreateConversationRequest
  ): Promise<CreateConversationResponse> {
    const title = request.title || 'Nova Conversa'

    const conversation = Conversation.create({
      userId: request.userId,
      title,
      status: 'active',
    })

    await this.conversationRepository.save(conversation)

    return {
      conversation,
    }
  }
}
