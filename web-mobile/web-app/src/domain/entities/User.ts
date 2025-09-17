import { Entity } from '../common/Entity'
import { UniqueEntityID } from '../common/UniqueEntityID'
import { UserId } from '../value-objects/UserId'
import { Email } from '../value-objects/Email'
import { UserProfile } from '../value-objects/UserProfile'

export interface UserProps {
  email: Email
  profile: UserProfile
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export class User extends Entity<UserProps> {
  get id(): UserId {
    return UserId.create(this._id.toString())
  }

  get email(): Email {
    return this.props.email
  }

  get profile(): UserProfile {
    return this.props.profile
  }

  get isActive(): boolean {
    return this.props.isActive
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  public activate(): void {
    this.props.isActive = true
    this.props.updatedAt = new Date()
  }

  public deactivate(): void {
    this.props.isActive = false
    this.props.updatedAt = new Date()
  }

  public updateProfile(profile: UserProfile): void {
    this.props.profile = profile
    this.props.updatedAt = new Date()
  }

  private constructor(props: UserProps, id?: UniqueEntityID) {
    super(props, id)
  }

  public static create(
    props: Omit<UserProps, 'createdAt' | 'updatedAt'>,
    id?: UniqueEntityID
  ): User {
    const now = new Date()
    return new User(
      {
        ...props,
        createdAt: now,
        updatedAt: now,
      },
      id
    )
  }
}
