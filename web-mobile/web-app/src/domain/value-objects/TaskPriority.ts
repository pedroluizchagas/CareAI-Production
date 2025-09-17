/**
 * TaskPriority Value Object
 *
 * Represents task priority levels with business logic and display mappings.
 * Follows enterprise patterns with immutability and type safety.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

/**
 * Display mappings for TaskPriority - separation of concerns
 */
export const TaskPriorityDisplay: Readonly<Record<TaskPriority, string>> = {
  [TaskPriority.LOW]: 'Baixa',
  [TaskPriority.MEDIUM]: 'Média',
  [TaskPriority.HIGH]: 'Alta',
  [TaskPriority.CRITICAL]: 'Crítica',
} as const

/**
 * Color mappings for UI representation
 */
export const TaskPriorityColors: Readonly<Record<TaskPriority, string>> = {
  [TaskPriority.LOW]: 'gray',
  [TaskPriority.MEDIUM]: 'blue',
  [TaskPriority.HIGH]: 'orange',
  [TaskPriority.CRITICAL]: 'red',
} as const

/**
 * Numeric weight for sorting and comparison operations
 */
export const TaskPriorityWeight: Readonly<Record<TaskPriority, number>> = {
  [TaskPriority.LOW]: 1,
  [TaskPriority.MEDIUM]: 2,
  [TaskPriority.HIGH]: 3,
  [TaskPriority.CRITICAL]: 4,
} as const

/**
 * Enterprise utility class for TaskPriority operations
 * Follows Single Responsibility Principle
 */
export class TaskPriorityService {
  /**
   * Compare two priorities for sorting
   * @param a First priority
   * @param b Second priority
   * @returns Comparison result (-1, 0, 1)
   */
  static compare(a: TaskPriority, b: TaskPriority): number {
    const weightA = TaskPriorityWeight[a]
    const weightB = TaskPriorityWeight[b]
    return weightB - weightA // Higher priority first
  }

  /**
   * Check if priority is high or critical
   * @param priority Priority to check
   * @returns True if high priority
   */
  static isHighPriority(priority: TaskPriority): boolean {
    return priority === TaskPriority.HIGH || priority === TaskPriority.CRITICAL
  }

  /**
   * Check if priority requires immediate attention
   * @param priority Priority to check
   * @returns True if critical
   */
  static isCritical(priority: TaskPriority): boolean {
    return priority === TaskPriority.CRITICAL
  }

  /**
   * Get all priorities sorted by weight (highest first)
   * @returns Sorted array of priorities
   */
  static getAllSorted(): TaskPriority[] {
    return Object.values(TaskPriority).sort(this.compare)
  }

  /**
   * Validate if string is valid TaskPriority
   * @param value String to validate
   * @returns True if valid
   */
  static isValid(value: string): value is TaskPriority {
    return Object.values(TaskPriority).includes(value as TaskPriority)
  }
}
