import { Conversation } from '../../../domain/entities/Conversation'
import { ConversationId } from '../../../domain/value-objects/ConversationId'
import { UserId } from '../../../domain/value-objects/UserId'

export interface IConversationRepository {
  findById(id: ConversationId): Promise<Conversation | null>
  findByUserId(userId: UserId): Promise<Conversation[]>
  save(conversation: Conversation): Promise<void>
  delete(id: ConversationId): Promise<void>
  findActiveByUserId(userId: UserId): Promise<Conversation[]>
}
