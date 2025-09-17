import { ValueObject } from '../common/ValueObject'

interface UserIdProps {
  value: string
}

export class UserId extends ValueObject<UserIdProps> {
  get value(): string {
    return this.props.value
  }

  private constructor(props: UserIdProps) {
    super(props)
  }

  public static create(id: string): UserId {
    if (!id || id.trim().length === 0) {
      throw new Error('UserId cannot be empty')
    }
    return new UserId({ value: id })
  }

  public static createNew(): UserId {
    const newId =
      Math.random().toString(36).substring(2) + Date.now().toString(36)
    return new UserId({ value: newId })
  }
}
