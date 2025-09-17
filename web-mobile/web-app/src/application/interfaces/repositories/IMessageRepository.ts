import { Message } from '../../../domain/entities/Message'
import { MessageId } from '../../../domain/value-objects/MessageId'
import { ConversationId } from '../../../domain/value-objects/ConversationId'
import { UserId } from '../../../domain/value-objects/UserId'

export interface IMessageRepository {
  findById(id: MessageId): Promise<Message | null>
  findByConversationId(conversationId: ConversationId): Promise<Message[]>
  save(message: Message): Promise<void>
  delete(id: MessageId): Promise<void>
  findLatestByUserId(userId: UserId, limit: number): Promise<Message[]>
}
