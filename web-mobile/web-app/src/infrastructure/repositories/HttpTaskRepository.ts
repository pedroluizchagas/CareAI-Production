import { injectable } from 'inversify'
import {
  ITaskRepository,
  TaskQueryOptions,
  TaskQueryResult,
  TaskSearchCriteria,
  TaskStatistics,
  RepositoryError,
} from '../../application/interfaces/repositories/ITaskRepository'
import { Task } from '../../domain/entities/Task'
import { TaskId } from '../../domain/value-objects/TaskId'
import { UserId } from '../../domain/value-objects/UserId'
import { TaskStatus } from '../../domain/value-objects/TaskStatus'
import { TaskPriority } from '../../domain/value-objects/TaskPriority'
import { TaskCategory } from '../../domain/value-objects/TaskCategory'
import { ApiClient } from '../http/ApiClient'
import { authService } from '../services/AuthService'

/**
 * HTTP Task Repository
 *
 * Implementa ITaskRepository conectando com a API Go do backend.
 * Fornece operações CRUD para tarefas via HTTP REST API.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
@injectable()
export class HttpTaskRepository implements ITaskRepository {
  private readonly apiClient: ApiClient

  constructor() {
    this.apiClient = new ApiClient(
      process.env['NEXT_PUBLIC_API_BASE_URL'] || 'http://localhost:4000'
    )

    // Configure authentication token if available
    const token = authService.getToken()
    if (token) {
      this.apiClient.setAuthToken(token)
    }

    // Log initialization
    if (process.env['NEXT_PUBLIC_DEBUG_API'] === 'true') {
      console.log('HttpTaskRepository initialized with API:', this.apiClient)
      console.log('Auth token configured:', !!token)
    }
  }

  /**
   * Save a task (create or update)
   */
  async save(task: Task): Promise<void> {
    try {
      const taskData = this.mapTaskToApiFormat(task)

      if (await this.exists(task.id)) {
        // Update existing task
        await this.apiClient.put(
          `/api/users/${task.userId.value}/tasks/${task.id.value}`,
          taskData
        )
      } else {
        // Create new task
        await this.apiClient.post(
          `/api/users/${task.userId.value}/tasks`,
          taskData
        )
      }
    } catch (error) {
      throw new RepositoryError(
        `Failed to save task ${task.id.value}`,
        'save',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Find task by ID
   */
  async findById(id: TaskId): Promise<Task | null> {
    try {
      // We need userId for the API call, but the interface doesn't provide it
      // This is a limitation of the current interface design
      // For now, we'll need to get it from context or make a different API call
      throw new Error('findById requires userId - interface limitation')
    } catch (error) {
      throw new RepositoryError(
        `Failed to find task ${id.value}`,
        'findById',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Find all tasks for a user
   */
  async findByUserId(
    userId: UserId,
    options?: TaskQueryOptions
  ): Promise<TaskQueryResult> {
    try {
      const queryParams = this.buildQueryParams(options)
      const response = await this.apiClient.get<{
        tasks: any[]
        total: number
        offset: number
        limit: number
      }>(`/api/users/${userId.value}/tasks${queryParams}`)

      const tasks = response.tasks.map((apiTask) =>
        this.mapApiTaskToDomain(apiTask)
      )

      return {
        tasks,
        total: response.total,
        hasMore: response.total > response.offset + response.limit,
        offset: response.offset,
        limit: response.limit,
      }
    } catch (error) {
      throw new RepositoryError(
        `Failed to find tasks for user ${userId.value}`,
        'findByUserId',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Find tasks by multiple criteria
   */
  async findByCriteria(criteria: TaskSearchCriteria): Promise<TaskQueryResult> {
    return this.findByUserId(criteria.userId, criteria)
  }

  /**
   * Delete a task
   */
  async delete(id: TaskId): Promise<void> {
    try {
      // Similar issue: we need userId but interface doesn't provide it
      // This is a design limitation that needs to be addressed
      throw new Error('delete requires userId - interface limitation')
    } catch (error) {
      throw new RepositoryError(
        `Failed to delete task ${id.value}`,
        'delete',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Delete a task (alternative method with userId)
   */
  async deleteTask(userId: UserId, taskId: TaskId): Promise<void> {
    try {
      await this.apiClient.delete(
        `/api/users/${userId.value}/tasks/${taskId.value}`
      )
    } catch (error) {
      throw new RepositoryError(
        `Failed to delete task ${taskId.value}`,
        'deleteTask',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Check if task exists
   */
  async exists(id: TaskId): Promise<boolean> {
    try {
      // This also has the userId limitation
      // For now, return false as we can't check without userId
      return false
    } catch (error) {
      throw new RepositoryError(
        `Failed to check if task ${id.value} exists`,
        'exists',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Get task statistics for user
   */
  async getStatistics(userId: UserId): Promise<TaskStatistics> {
    try {
      const response = await this.apiClient.get<any>(
        `/api/users/${userId.value}/tasks/statistics`
      )

      return {
        total: response.total || 0,
        completed: response.completed || 0,
        pending: response.pending || 0,
        overdue: response.overdue || 0,
        inProgress: response.in_progress || 0,
        onHold: response.on_hold || 0,
        cancelled: response.cancelled || 0,
        priorityBreakdown: response.priority_breakdown || {},
        categoryBreakdown: response.category_breakdown || {},
        totalEstimatedMinutes: response.total_estimated_minutes || 0,
        totalActualMinutes: response.total_actual_minutes || 0,
        averageCompletionTime: response.average_completion_time || 0,
        completionRate: response.completion_rate || 0,
        onTimeCompletionRate: response.on_time_completion_rate || 0,
        tasksCreatedThisWeek: response.tasks_created_this_week || 0,
        tasksCompletedThisWeek: response.tasks_completed_this_week || 0,
        productivityTrend: response.productivity_trend || 'stable',
      }
    } catch (error) {
      throw new RepositoryError(
        `Failed to get statistics for user ${userId.value}`,
        'getStatistics',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Get tasks due within date range
   */
  async findDueBetween(
    userId: UserId,
    fromDate: Date,
    toDate: Date
  ): Promise<Task[]> {
    try {
      const options: TaskQueryOptions = {
        dueAfter: fromDate,
        dueBefore: toDate,
      }

      const result = await this.findByUserId(userId, options)
      return result.tasks
    } catch (error) {
      throw new RepositoryError(
        `Failed to find tasks due between ${fromDate.toISOString()} and ${toDate.toISOString()}`,
        'findDueBetween',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Get overdue tasks for user
   */
  async findOverdue(userId: UserId): Promise<Task[]> {
    try {
      const options: TaskQueryOptions = {
        dueBefore: new Date(),
      }

      const result = await this.findByUserId(userId, options)
      return result.tasks.filter(
        (task) =>
          task.status !== TaskStatus.COMPLETED &&
          task.status !== TaskStatus.CANCELLED
      )
    } catch (error) {
      throw new RepositoryError(
        `Failed to find overdue tasks for user ${userId.value}`,
        'findOverdue',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  // ===============================
  // UTILITY METHODS
  // ===============================

  /**
   * Build query parameters from options
   */
  private buildQueryParams(options?: TaskQueryOptions): string {
    if (!options) return ''

    const params = new URLSearchParams()

    if (options.status?.length) {
      params.append('status', options.status.join(','))
    }

    if (options.priority?.length) {
      params.append('priority', options.priority.join(','))
    }

    if (options.category?.length) {
      params.append('category', options.category.map((c) => c.value).join(','))
    }

    if (options.tags?.length) {
      params.append('tags', options.tags.join(','))
    }

    if (options.dueBefore) {
      params.append('due_before', options.dueBefore.toISOString())
    }

    if (options.dueAfter) {
      params.append('due_after', options.dueAfter.toISOString())
    }

    if (options.searchText) {
      params.append('search', options.searchText)
    }

    if (options.sortBy) {
      params.append('sort_by', options.sortBy)
    }

    if (options.sortOrder) {
      params.append('sort_order', options.sortOrder)
    }

    if (options.limit) {
      params.append('limit', options.limit.toString())
    }

    if (options.offset) {
      params.append('offset', options.offset.toString())
    }

    return params.toString() ? `?${params.toString()}` : ''
  }

  /**
   * Map domain Task to API format
   */
  private mapTaskToApiFormat(task: Task): any {
    return {
      id: task.id.value,
      user_id: task.userId.value,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      category: task.category.value,
      due_date: task.dueDate?.toISOString(),
      estimated_minutes: task.estimatedMinutes,
      actual_minutes: task.actualMinutes,
      tags: task.tags,
      created_at: task.createdAt.toISOString(),
      updated_at: task.updatedAt.toISOString(),
      completed_at: task.completedAt?.toISOString(),
    }
  }

  /**
   * Map API response to domain Task
   */
  private mapApiTaskToDomain(apiTask: any): Task {
    const restoreProps: any = {
      id: apiTask.id,
      title: apiTask.title,
      description: apiTask.description || '',
      status: apiTask.status as TaskStatus,
      priority: apiTask.priority as TaskPriority,
      category: TaskCategory.create(apiTask.category),
      userId: apiTask.user_id,
      createdAt: new Date(apiTask.created_at),
      updatedAt: new Date(apiTask.updated_at),
      tags: apiTask.tags || [],
      estimatedMinutes: apiTask.estimated_minutes,
      actualMinutes: apiTask.actual_minutes,
    }

    if (apiTask.due_date) {
      restoreProps.dueDate = new Date(apiTask.due_date)
    }

    if (apiTask.completed_at) {
      restoreProps.completedAt = new Date(apiTask.completed_at)
    }

    return Task.restore(restoreProps)
  }
}
