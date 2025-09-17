import { v4 as uuidv4 } from 'uuid'

/**
 * TaskId Value Object
 * 
 * Represents a unique identifier for a task in the system.
 * Ensures type safety and prevents accidental mixing of different ID types.
 */
export class TaskId {
  private constructor(private readonly _value: string) {
    if (!_value || _value.trim().length === 0) {
      throw new Error('TaskId cannot be empty')
    }
  }

  /**
   * Creates a new TaskId with a generated UUID
   */
  static createNew(): TaskId {
    return new TaskId(uuidv4())
  }

  /**
   * Creates a TaskId from an existing string value
   */
  static fromString(value: string): TaskId {
    return new TaskId(value)
  }

  /**
   * Gets the string value of the TaskId
   */
  get value(): string {
    return this._value
  }

  /**
   * Checks equality with another TaskId
   */
  equals(other: TaskId): boolean {
    return this._value === other._value
  }

  /**
   * Returns string representation
   */
  toString(): string {
    return this._value
  }
} 