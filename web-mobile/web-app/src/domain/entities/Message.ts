import { Entity } from '../common/Entity'
import { UniqueEntityID } from '../common/UniqueEntityID'
import { MessageId } from '../value-objects/MessageId'
import { UserId } from '../value-objects/UserId'
import { ConversationId } from '../value-objects/ConversationId'

export type MessageRole = 'user' | 'assistant' | 'system'
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'error'

export interface MessageProps {
  conversationId: ConversationId
  userId: UserId
  content: string
  role: MessageRole
  status: MessageStatus
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

export class Message extends Entity<MessageProps> {
  get id(): MessageId {
    return MessageId.create(this._id.toString())
  }

  get conversationId(): ConversationId {
    return this.props.conversationId
  }

  get userId(): UserId {
    return this.props.userId
  }

  get content(): string {
    return this.props.content
  }

  get role(): MessageRole {
    return this.props.role
  }

  get status(): MessageStatus {
    return this.props.status
  }

  get metadata(): Record<string, unknown> | undefined {
    return this.props.metadata
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  public markAsDelivered(): void {
    this.props.status = 'delivered'
    this.props.updatedAt = new Date()
  }

  public markAsError(): void {
    this.props.status = 'error'
    this.props.updatedAt = new Date()
  }

  public updateContent(content: string): void {
    this.props.content = content
    this.props.updatedAt = new Date()
  }

  public addMetadata(key: string, value: unknown): void {
    this.props.metadata = {
      ...this.props.metadata,
      [key]: value,
    }
    this.props.updatedAt = new Date()
  }

  private constructor(props: MessageProps, id?: UniqueEntityID) {
    super(props, id)
  }

  public static create(
    props: Omit<MessageProps, 'createdAt' | 'updatedAt'>,
    id?: UniqueEntityID
  ): Message {
    const now = new Date()
    return new Message(
      {
        ...props,
        createdAt: now,
        updatedAt: now,
      },
      id
    )
  }
}
