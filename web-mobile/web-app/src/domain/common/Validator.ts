/**
 * Validation System
 *
 * Provides a robust validation framework with composable rules,
 * clear error messages, and integration with Result pattern.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */

import { Result } from './Result'

export interface ValidationError {
  field: string
  message: string
  code: string
  value?: any
}

export interface ValidationRule<T> {
  predicate: (value: T) => boolean
  message: string
  code: string
}

/**
 * Core validation functions
 */
export class Validate {
  /**
   * Validate a single value with multiple rules
   */
  static value<T>(
    value: T,
    field: string,
    rules: ValidationRule<T>[]
  ): Result<T, ValidationError[]> {
    const errors: ValidationError[] = []

    for (const rule of rules) {
      if (!rule.predicate(value)) {
        errors.push({
          field,
          message: rule.message,
          code: rule.code,
          value,
        })
      }
    }

    return errors.length > 0 ? Result.failure(errors) : Result.success(value)
  }

  /**
   * Validate an object with field-specific rules
   */
  static object<T extends Record<string, any>>(
    obj: T,
    schema: { [K in keyof T]?: ValidationRule<T[K]>[] }
  ): Result<T, ValidationError[]> {
    const errors: ValidationError[] = []

    for (const [field, rules] of Object.entries(schema)) {
      if (rules && obj[field] !== undefined) {
        const result = this.value(
          obj[field],
          field,
          rules as ValidationRule<any>[]
        )
        if (result.isFailure()) {
          errors.push(...result.getError())
        }
      }
    }

    return errors.length > 0 ? Result.failure(errors) : Result.success(obj)
  }

  /**
   * Validate array of values
   */
  static array<T>(
    values: T[],
    field: string,
    rules: ValidationRule<T>[]
  ): Result<T[], ValidationError[]> {
    const errors: ValidationError[] = []

    for (let i = 0; i < values.length; i++) {
      const result = this.value(values[i]!, `${field}[${i}]`, rules)
      if (result.isFailure()) {
        errors.push(...result.getError())
      }
    }

    return errors.length > 0 ? Result.failure(errors) : Result.success(values)
  }
}

/**
 * Common validation rule builders
 */
export class Rules {
  /**
   * Value is required (not null, undefined, or empty string)
   */
  static required<T>(message?: string): ValidationRule<T> {
    return {
      predicate: (value: T) =>
        value !== null && value !== undefined && value !== '',
      message: message || 'This field is required',
      code: 'REQUIRED',
    }
  }

  /**
   * String minimum length
   */
  static minLength(min: number, message?: string): ValidationRule<string> {
    return {
      predicate: (value: string) => value.length >= min,
      message: message || `Must be at least ${min} characters`,
      code: 'MIN_LENGTH',
    }
  }

  /**
   * String maximum length
   */
  static maxLength(max: number, message?: string): ValidationRule<string> {
    return {
      predicate: (value: string) => value.length <= max,
      message: message || `Must be at most ${max} characters`,
      code: 'MAX_LENGTH',
    }
  }

  /**
   * Email format validation
   */
  static email(message?: string): ValidationRule<string> {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return {
      predicate: (value: string) => emailRegex.test(value),
      message: message || 'Must be a valid email address',
      code: 'EMAIL_FORMAT',
    }
  }

  /**
   * URL format validation
   */
  static url(message?: string): ValidationRule<string> {
    return {
      predicate: (value: string) => {
        try {
          new URL(value)
          return true
        } catch {
          return false
        }
      },
      message: message || 'Must be a valid URL',
      code: 'URL_FORMAT',
    }
  }

  /**
   * UUID format validation
   */
  static uuid(message?: string): ValidationRule<string> {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    return {
      predicate: (value: string) => uuidRegex.test(value),
      message: message || 'Must be a valid UUID',
      code: 'UUID_FORMAT',
    }
  }

  /**
   * Regex pattern matching
   */
  static pattern(regex: RegExp, message?: string): ValidationRule<string> {
    return {
      predicate: (value: string) => regex.test(value),
      message: message || 'Does not match required pattern',
      code: 'PATTERN_MISMATCH',
    }
  }

  /**
   * Number minimum value
   */
  static min(min: number, message?: string): ValidationRule<number> {
    return {
      predicate: (value: number) => value >= min,
      message: message || `Must be at least ${min}`,
      code: 'MIN_VALUE',
    }
  }

  /**
   * Number maximum value
   */
  static max(max: number, message?: string): ValidationRule<number> {
    return {
      predicate: (value: number) => value <= max,
      message: message || `Must be at most ${max}`,
      code: 'MAX_VALUE',
    }
  }

  /**
   * Number is positive
   */
  static positive(message?: string): ValidationRule<number> {
    return {
      predicate: (value: number) => value > 0,
      message: message || 'Must be positive',
      code: 'POSITIVE',
    }
  }

  /**
   * Number is integer
   */
  static integer(message?: string): ValidationRule<number> {
    return {
      predicate: (value: number) => Number.isInteger(value),
      message: message || 'Must be an integer',
      code: 'INTEGER',
    }
  }

  /**
   * Value is one of allowed values
   */
  static oneOf<T>(allowedValues: T[], message?: string): ValidationRule<T> {
    return {
      predicate: (value: T) => allowedValues.includes(value),
      message: message || `Must be one of: ${allowedValues.join(', ')}`,
      code: 'ONE_OF',
    }
  }

  /**
   * Array minimum length
   */
  static arrayMinLength<T>(min: number, message?: string): ValidationRule<T[]> {
    return {
      predicate: (value: T[]) => value.length >= min,
      message: message || `Must have at least ${min} items`,
      code: 'ARRAY_MIN_LENGTH',
    }
  }

  /**
   * Array maximum length
   */
  static arrayMaxLength<T>(max: number, message?: string): ValidationRule<T[]> {
    return {
      predicate: (value: T[]) => value.length <= max,
      message: message || `Must have at most ${max} items`,
      code: 'ARRAY_MAX_LENGTH',
    }
  }

  /**
   * Custom validation rule
   */
  static custom<T>(
    predicate: (value: T) => boolean,
    message: string,
    code: string
  ): ValidationRule<T> {
    return {
      predicate,
      message,
      code,
    }
  }
}

/**
 * Schema builder for complex validations
 */
export class Schema {
  /**
   * Create a schema for task validation
   */
  static task() {
    return {
      title: [
        Rules.required('Title is required'),
        Rules.minLength(3, 'Title must be at least 3 characters'),
        Rules.maxLength(200, 'Title must be at most 200 characters'),
      ],
      description: [
        Rules.maxLength(2000, 'Description must be at most 2000 characters'),
      ],
      tags: [Rules.arrayMaxLength(10, 'Cannot have more than 10 tags')],
      estimatedMinutes: [
        Rules.positive('Estimated minutes must be positive'),
        Rules.integer('Estimated minutes must be an integer'),
      ],
    }
  }

  /**
   * Create a schema for user validation
   */
  static user() {
    return {
      email: [
        Rules.required('Email is required'),
        Rules.email('Must be a valid email'),
      ],
      name: [
        Rules.required('Name is required'),
        Rules.minLength(2, 'Name must be at least 2 characters'),
        Rules.maxLength(100, 'Name must be at most 100 characters'),
      ],
    }
  }

  /**
   * Create a schema for message validation
   */
  static message() {
    return {
      content: [
        Rules.required('Message content is required'),
        Rules.minLength(1, 'Message cannot be empty'),
        Rules.maxLength(4000, 'Message must be at most 4000 characters'),
      ],
      userId: [
        Rules.required('User ID is required'),
        Rules.uuid('User ID must be a valid UUID'),
      ],
    }
  }
}

/**
 * Utility functions for validation
 */
export const ValidationUtils = {
  /**
   * Extract error messages from validation result
   */
  getErrorMessages(result: Result<any, ValidationError[]>): string[] {
    if (result.isSuccess()) return []
    return result.error?.map((error: any) => error.message) || []
  },

  /**
   * Get first error message
   */
  getFirstError(result: Result<any, ValidationError[]>): string | null {
    if (result.isSuccess()) return null
    const errors = result.getError()
    return errors.length > 0 ? errors[0].message : null
  },

  /**
   * Group errors by field
   */
  groupErrorsByField(
    result: Result<any, ValidationError[]>
  ): Record<string, ValidationError[]> {
    if (result.isSuccess()) return {}

    const errors = result.getError()
    const grouped: Record<string, ValidationError[]> = {}

    for (const error of errors) {
      if (!grouped[error.field]) {
        grouped[error.field] = []
      }
      grouped[error.field]?.push(error)
    }

    return grouped
  },

  /**
   * Check if specific field has errors
   */
  hasFieldError(
    result: Result<any, ValidationError[]>,
    field: string
  ): boolean {
    if (result.isSuccess()) return false
    return result.error?.some((error: any) => error.field === field) || false
  },
}

// Export commonly used patterns - already exported above
