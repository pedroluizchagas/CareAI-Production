import { ValueObject } from '../common/ValueObject'

interface EmailProps {
  value: string
}

export class Email extends ValueObject<EmailProps> {
  get value(): string {
    return this.props.value
  }

  private constructor(props: EmailProps) {
    super(props)
  }

  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  public static create(email: string): Email {
    if (!email || email.trim().length === 0) {
      throw new Error('Email cannot be empty')
    }

    if (!Email.isValidEmail(email)) {
      throw new Error('Invalid email format')
    }

    return new Email({ value: email.toLowerCase().trim() })
  }
}
