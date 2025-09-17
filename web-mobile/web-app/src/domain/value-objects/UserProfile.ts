import { ValueObject } from '../common/ValueObject'

interface UserProfileProps {
  firstName: string
  lastName: string
  avatar?: string
  preferences: {
    language: string
    timezone: string
    theme: 'light' | 'dark' | 'auto'
    notifications: boolean
  }
}

export class UserProfile extends ValueObject<UserProfileProps> {
  get firstName(): string {
    return this.props.firstName
  }

  get lastName(): string {
    return this.props.lastName
  }

  get fullName(): string {
    return `${this.props.firstName} ${this.props.lastName}`.trim()
  }

  get avatar(): string | undefined {
    return this.props.avatar
  }

  get preferences(): UserProfileProps['preferences'] {
    return this.props.preferences
  }

  private constructor(props: UserProfileProps) {
    super(props)
  }

  public static create(props: {
    firstName: string
    lastName: string
    avatar?: string
    preferences?: Partial<UserProfileProps['preferences']>
  }): UserProfile {
    if (!props.firstName || props.firstName.trim().length === 0) {
      throw new Error('First name cannot be empty')
    }

    if (!props.lastName || props.lastName.trim().length === 0) {
      throw new Error('Last name cannot be empty')
    }

    const defaultPreferences: UserProfileProps['preferences'] = {
      language: 'pt-BR',
      timezone: 'America/Sao_Paulo',
      theme: 'light',
      notifications: true,
    }

    const profileData: UserProfileProps = {
      firstName: props.firstName.trim(),
      lastName: props.lastName.trim(),
      preferences: { ...defaultPreferences, ...props.preferences },
    }

    // Only include avatar if it's defined
    if (props.avatar !== undefined) {
      profileData.avatar = props.avatar
    }

    return new UserProfile(profileData)
  }
}
