import { ValueObject } from '../common/ValueObject'

interface ConversationIdProps {
  value: string
}

export class ConversationId extends ValueObject<ConversationIdProps> {
  get value(): string {
    return this.props.value
  }

  private constructor(props: ConversationIdProps) {
    super(props)
  }

  public static create(id: string): ConversationId {
    if (!id || id.trim().length === 0) {
      throw new Error('ConversationId cannot be empty')
    }
    return new ConversationId({ value: id })
  }

  public static createNew(): ConversationId {
    const newId =
      Math.random().toString(36).substring(2) + Date.now().toString(36)
    return new ConversationId({ value: newId })
  }
}
