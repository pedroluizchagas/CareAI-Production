/**
 * TaskStatus Value Object
 * 
 * Represents the different states a task can be in.
 * Provides type safety and clear business logic around task lifecycle.
 */
export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  ON_HOLD = 'ON_HOLD'
}

export const TaskStatusDisplay: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: 'Para Fazer',
  [TaskStatus.IN_PROGRESS]: 'Em Andamento',
  [TaskStatus.COMPLETED]: 'Concluída',
  [TaskStatus.CANCELLED]: 'Cancelada',
  [TaskStatus.ON_HOLD]: 'Em Pausa'
}

export const TaskStatusColors: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: 'gray',
  [TaskStatus.IN_PROGRESS]: 'blue',
  [TaskStatus.COMPLETED]: 'green',
  [TaskStatus.CANCELLED]: 'red',
  [TaskStatus.ON_HOLD]: 'yellow'
}

/**
 * Utility functions for TaskStatus
 */
export class TaskStatusUtils {
  /**
   * Check if a task status represents a completed state
   */
  static isCompleted(status: TaskStatus): boolean {
    return status === TaskStatus.COMPLETED
  }

  /**
   * Check if a task status represents an active state
   */
  static isActive(status: TaskStatus): boolean {
    return status === TaskStatus.TODO || status === TaskStatus.IN_PROGRESS
  }

  /**
   * Get all available statuses for transitions
   */
  static getAvailableTransitions(currentStatus: TaskStatus): TaskStatus[] {
    switch (currentStatus) {
      case TaskStatus.TODO:
        return [TaskStatus.IN_PROGRESS, TaskStatus.COMPLETED, TaskStatus.CANCELLED]
      case TaskStatus.IN_PROGRESS:
        return [TaskStatus.TODO, TaskStatus.COMPLETED, TaskStatus.ON_HOLD, TaskStatus.CANCELLED]
      case TaskStatus.ON_HOLD:
        return [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.CANCELLED]
      case TaskStatus.COMPLETED:
        return [TaskStatus.TODO, TaskStatus.IN_PROGRESS]
      case TaskStatus.CANCELLED:
        return [TaskStatus.TODO, TaskStatus.IN_PROGRESS]
      default:
        return []
    }
  }
} 