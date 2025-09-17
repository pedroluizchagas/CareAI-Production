import { Task } from '../../../domain/entities/Task'
import { TaskId } from '../../../domain/value-objects/TaskId'
import { UserId } from '../../../domain/value-objects/UserId'
import { TaskStatus } from '../../../domain/value-objects/TaskStatus'
import { TaskPriority } from '../../../domain/value-objects/TaskPriority'
import { TaskCategory } from '../../../domain/value-objects/TaskCategory'

/**
 * Task Repository Interface
 *
 * Defines the contract for task persistence operations.
 * Follows Repository Pattern and Dependency Inversion Principle.
 * Enables clean separation between domain and infrastructure layers.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export interface ITaskRepository {
  /**
   * Save a task (create or update)
   * @param task Task entity to save
   * @throws RepositoryError if operation fails
   */
  save(task: Task): Promise<void>

  /**
   * Find task by ID
   * @param id Task identifier
   * @returns Task if found, null otherwise
   * @throws RepositoryError if operation fails
   */
  findById(id: TaskId): Promise<Task | null>

  /**
   * Find all tasks for a user
   * @param userId User identifier
   * @param options Optional filtering and pagination
   * @returns Array of tasks
   * @throws RepositoryError if operation fails
   */
  findByUserId(
    userId: UserId,
    options?: TaskQueryOptions
  ): Promise<TaskQueryResult>

  /**
   * Find tasks by multiple criteria
   * @param criteria Search criteria
   * @returns Array of matching tasks
   * @throws RepositoryError if operation fails
   */
  findByCriteria(criteria: TaskSearchCriteria): Promise<TaskQueryResult>

  /**
   * Delete a task
   * @param id Task identifier
   * @throws RepositoryError if operation fails
   */
  delete(id: TaskId): Promise<void>

  /**
   * Check if task exists
   * @param id Task identifier
   * @returns True if exists
   * @throws RepositoryError if operation fails
   */
  exists(id: TaskId): Promise<boolean>

  /**
   * Get task statistics for user
   * @param userId User identifier
   * @returns Task statistics
   * @throws RepositoryError if operation fails
   */
  getStatistics(userId: UserId): Promise<TaskStatistics>

  /**
   * Get tasks due within date range
   * @param userId User identifier
   * @param fromDate Start date
   * @param toDate End date
   * @returns Array of tasks
   * @throws RepositoryError if operation fails
   */
  findDueBetween(userId: UserId, fromDate: Date, toDate: Date): Promise<Task[]>

  /**
   * Get overdue tasks for user
   * @param userId User identifier
   * @returns Array of overdue tasks
   * @throws RepositoryError if operation fails
   */
  findOverdue(userId: UserId): Promise<Task[]>
}

/**
 * Task query options for filtering and pagination
 */
export interface TaskQueryOptions {
  // Filtering
  status?: TaskStatus[]
  priority?: TaskPriority[]
  category?: TaskCategory[]
  tags?: string[]
  dueBefore?: Date
  dueAfter?: Date
  createdBefore?: Date
  createdAfter?: Date
  searchText?: string

  // Sorting
  sortBy?: 'createdAt' | 'updatedAt' | 'dueDate' | 'priority' | 'title'
  sortOrder?: 'asc' | 'desc'

  // Pagination
  limit?: number
  offset?: number
}

/**
 * Task search criteria for complex queries
 */
export interface TaskSearchCriteria extends TaskQueryOptions {
  userId: UserId
}

/**
 * Task query result with pagination metadata
 */
export interface TaskQueryResult {
  tasks: Task[]
  total: number
  hasMore: boolean
  offset: number
  limit: number
}

/**
 * Task statistics for dashboard and analytics
 */
export interface TaskStatistics {
  total: number
  completed: number
  pending: number
  overdue: number
  inProgress: number
  onHold: number
  cancelled: number

  // Priority breakdown
  priorityBreakdown: Record<TaskPriority, number>

  // Category breakdown
  categoryBreakdown: Record<string, number>

  // Time tracking
  totalEstimatedMinutes: number
  totalActualMinutes: number
  averageCompletionTime: number

  // Performance metrics
  completionRate: number
  onTimeCompletionRate: number

  // Trends
  tasksCreatedThisWeek: number
  tasksCompletedThisWeek: number
  productivityTrend: 'up' | 'down' | 'stable'
}

/**
 * Repository error for consistent error handling
 */
export class RepositoryError extends Error {
  constructor(
    message: string,
    public readonly operation: string,
    public readonly originalError?: Error
  ) {
    super(message)
    this.name = 'RepositoryError'
  }
}
