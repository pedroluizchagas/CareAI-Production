import { Message } from '../../domain/entities/Message'
import { MessageId } from '../../domain/value-objects/MessageId'
import { ConversationId } from '../../domain/value-objects/ConversationId'
import { UserId } from '../../domain/value-objects/UserId'
import { IMessageRepository } from '../../application/interfaces/repositories/IMessageRepository'

export class InMemoryMessageRepository implements IMessageRepository {
  private messages: Map<string, Message> = new Map()

  async findById(id: MessageId): Promise<Message | null> {
    return this.messages.get(id.value) || null
  }

  async findByConversationId(
    conversationId: ConversationId
  ): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(
        (message) => message.conversationId.value === conversationId.value
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  }

  async save(message: Message): Promise<void> {
    this.messages.set(message.id.value, message)
  }

  async delete(id: MessageId): Promise<void> {
    this.messages.delete(id.value)
  }

  async findLatestByUserId(userId: UserId, limit: number): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter((message) => message.userId.value === userId.value)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
  }
}
