/**
 * TaskCategory Value Object
 * 
 * Represents task categories with validation and business rules.
 * Implements immutability and type safety for enterprise applications.
 * 
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export class TaskCategory {
  private static readonly MIN_LENGTH = 2
  private static readonly MAX_LENGTH = 50
  private static readonly VALID_PATTERN = /^[a-zA-ZÀ-ÿ0-9\s\-_]+$/

  private constructor(private readonly _value: string) {}

  /**
   * Factory method to create TaskCategory with validation
   * @param value Category name
   * @returns TaskCategory instance
   * @throws Error if validation fails
   */
  static create(value: string): TaskCategory {
    const trimmed = value.trim()
    
    if (!trimmed) {
      throw new Error('Category cannot be empty')
    }

    if (trimmed.length < this.MIN_LENGTH) {
      throw new Error(`Category must be at least ${this.MIN_LENGTH} characters long`)
    }

    if (trimmed.length > this.MAX_LENGTH) {
      throw new Error(`Category cannot exceed ${this.MAX_LENGTH} characters`)
    }

    if (!this.VALID_PATTERN.test(trimmed)) {
      throw new Error('Category contains invalid characters')
    }

    return new TaskCategory(trimmed)
  }

  /**
   * Creates TaskCategory from predefined categories
   * @param category Predefined category
   * @returns TaskCategory instance
   */
  static fromPredefined(category: PredefinedCategory): TaskCategory {
    return new TaskCategory(category)
  }

  /**
   * Gets the string value
   */
  get value(): string {
    return this._value
  }

  /**
   * Checks equality with another TaskCategory
   * @param other TaskCategory to compare
   * @returns True if equal
   */
  equals(other: TaskCategory): boolean {
    return this._value.toLowerCase() === other._value.toLowerCase()
  }

  /**
   * Returns formatted display value
   */
  toDisplayString(): string {
    return this._value.charAt(0).toUpperCase() + this._value.slice(1).toLowerCase()
  }

  /**
   * Returns string representation
   */
  toString(): string {
    return this._value
  }
}

/**
 * Predefined task categories for common use cases
 */
export enum PredefinedCategory {
  WORK = 'Trabalho',
  PERSONAL = 'Pessoal',
  HEALTH = 'Saúde',
  FINANCE = 'Finanças',
  EDUCATION = 'Educação',
  FAMILY = 'Família',
  HOBBIES = 'Hobbies',
  SHOPPING = 'Compras',
  TRAVEL = 'Viagem',
  HOME = 'Casa',
  GOALS = 'Metas',
  PROJECTS = 'Projetos'
}

/**
 * Color mappings for predefined categories
 */
export const CategoryColors: Readonly<Record<PredefinedCategory, string>> = {
  [PredefinedCategory.WORK]: 'blue',
  [PredefinedCategory.PERSONAL]: 'green',
  [PredefinedCategory.HEALTH]: 'red',
  [PredefinedCategory.FINANCE]: 'yellow',
  [PredefinedCategory.EDUCATION]: 'purple',
  [PredefinedCategory.FAMILY]: 'pink',
  [PredefinedCategory.HOBBIES]: 'indigo',
  [PredefinedCategory.SHOPPING]: 'orange',
  [PredefinedCategory.TRAVEL]: 'teal',
  [PredefinedCategory.HOME]: 'brown',
  [PredefinedCategory.GOALS]: 'emerald',
  [PredefinedCategory.PROJECTS]: 'violet'
} as const

/**
 * Enterprise service for TaskCategory operations
 */
export class TaskCategoryService {
  /**
   * Get all predefined categories
   * @returns Array of predefined categories
   */
  static getPredefinedCategories(): PredefinedCategory[] {
    return Object.values(PredefinedCategory)
  }

  /**
   * Check if category is predefined
   * @param category Category to check
   * @returns True if predefined
   */
  static isPredefined(category: TaskCategory): boolean {
    return Object.values(PredefinedCategory).some(
      predefined => predefined.toLowerCase() === category.value.toLowerCase()
    )
  }

  /**
   * Get color for category
   * @param category TaskCategory
   * @returns Color string
   */
  static getColor(category: TaskCategory): string {
    const predefined = Object.values(PredefinedCategory).find(
      p => p.toLowerCase() === category.value.toLowerCase()
    )
    return predefined ? CategoryColors[predefined] : 'gray'
  }

  /**
   * Validate category string
   * @param value String to validate
   * @returns Validation result
   */
  static validate(value: string): { isValid: boolean; error?: string } {
    try {
      TaskCategory.create(value)
      return { isValid: true }
    } catch (error) {
      return { 
        isValid: false, 
        error: error instanceof Error ? error.message : 'Invalid category'
      }
    }
  }
} 