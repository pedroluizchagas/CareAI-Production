import { Conversation } from '../../domain/entities/Conversation'
import { ConversationId } from '../../domain/value-objects/ConversationId'
import { UserId } from '../../domain/value-objects/UserId'
import { IConversationRepository } from '../../application/interfaces/repositories/IConversationRepository'

export class InMemoryConversationRepository implements IConversationRepository {
  private conversations: Map<string, Conversation> = new Map()

  async findById(id: ConversationId): Promise<Conversation | null> {
    return this.conversations.get(id.value) || null
  }

  async findByUserId(userId: UserId): Promise<Conversation[]> {
    return Array.from(this.conversations.values()).filter(
      (conversation) => conversation.userId.value === userId.value
    )
  }

  async save(conversation: Conversation): Promise<void> {
    this.conversations.set(conversation.id.value, conversation)
  }

  async delete(id: ConversationId): Promise<void> {
    this.conversations.delete(id.value)
  }

  async findActiveByUserId(userId: UserId): Promise<Conversation[]> {
    return Array.from(this.conversations.values()).filter(
      (conversation) =>
        conversation.userId.value === userId.value &&
        conversation.status === 'active'
    )
  }
}
