import { ValueObject } from '../common/ValueObject'

interface MessageIdProps {
  value: string
}

export class MessageId extends ValueObject<MessageIdProps> {
  get value(): string {
    return this.props.value
  }

  private constructor(props: MessageIdProps) {
    super(props)
  }

  public static create(id: string): MessageId {
    if (!id || id.trim().length === 0) {
      throw new Error('MessageId cannot be empty')
    }
    return new MessageId({ value: id })
  }

  public static createNew(): MessageId {
    const newId =
      Math.random().toString(36).substring(2) + Date.now().toString(36)
    return new MessageId({ value: newId })
  }
}
