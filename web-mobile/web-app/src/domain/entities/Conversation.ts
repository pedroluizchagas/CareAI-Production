import { Entity } from '../common/Entity'
import { UniqueEntityID } from '../common/UniqueEntityID'
import { ConversationId } from '../value-objects/ConversationId'
import { UserId } from '../value-objects/UserId'
import { Message } from './Message'

export type ConversationStatus = 'active' | 'archived' | 'deleted'

export interface ConversationProps {
  userId: UserId
  title: string
  status: ConversationStatus
  messagesCount: number
  lastMessageAt?: Date
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

export class Conversation extends Entity<ConversationProps> {
  private _messages: Message[] = []

  get id(): ConversationId {
    return ConversationId.create(this._id.toString())
  }

  get userId(): UserId {
    return this.props.userId
  }

  get title(): string {
    return this.props.title
  }

  get status(): ConversationStatus {
    return this.props.status
  }

  get messagesCount(): number {
    return this.props.messagesCount
  }

  get lastMessageAt(): Date | undefined {
    return this.props.lastMessageAt
  }

  get messages(): readonly Message[] {
    return this._messages
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  public updateTitle(title: string): void {
    this.props.title = title
    this.props.updatedAt = new Date()
  }

  public archive(): void {
    this.props.status = 'archived'
    this.props.updatedAt = new Date()
  }

  public activate(): void {
    this.props.status = 'active'
    this.props.updatedAt = new Date()
  }

  public delete(): void {
    this.props.status = 'deleted'
    this.props.updatedAt = new Date()
  }

  public addMessage(message: Message): void {
    this._messages.push(message)
    this.props.messagesCount += 1
    this.props.lastMessageAt = message.createdAt
    this.props.updatedAt = new Date()
  }

  public removeMessage(messageId: string): void {
    this._messages = this._messages.filter((msg) => msg.id.value !== messageId)
    this.props.messagesCount = this._messages.length

    const lastMessage = this._messages[this._messages.length - 1]
    if (lastMessage) {
      this.props.lastMessageAt = lastMessage.createdAt
    } else {
      delete this.props.lastMessageAt
    }

    this.props.updatedAt = new Date()
  }

  private constructor(props: ConversationProps, id?: UniqueEntityID) {
    super(props, id)
  }

  public static create(
    props: Omit<ConversationProps, 'createdAt' | 'updatedAt' | 'messagesCount'>,
    id?: UniqueEntityID
  ): Conversation {
    const now = new Date()
    return new Conversation(
      {
        ...props,
        messagesCount: 0,
        createdAt: now,
        updatedAt: now,
      },
      id
    )
  }
}
