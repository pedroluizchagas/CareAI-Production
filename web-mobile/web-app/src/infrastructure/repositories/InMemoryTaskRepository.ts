import { injectable } from 'inversify'
import { Task } from '../../domain/entities/Task'
import { TaskId } from '../../domain/value-objects/TaskId'
import { UserId } from '../../domain/value-objects/UserId'
import { TaskStatus } from '../../domain/value-objects/TaskStatus'
import { TaskPriority } from '../../domain/value-objects/TaskPriority'
import { TaskCategory } from '../../domain/value-objects/TaskCategory'
import {
  ITaskRepository,
  TaskQueryOptions,
  TaskQueryResult,
  TaskSearchCriteria,
  TaskStatistics,
  RepositoryError,
} from '../../application/interfaces/repositories/ITaskRepository'

/**
 * In-Memory Task Repository Implementation
 *
 * Enterprise-grade in-memory implementation for development and testing.
 * Provides full CRUD operations with advanced querying capabilities.
 * Simulates database operations with proper error handling.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
@injectable()
export class InMemoryTaskRepository implements ITaskRepository {
  private tasks: Map<string, Task> = new Map()
  private nextId = 1 // Used for ID generation

  constructor() {
    // Initialize with sample data
    this.initializeSampleData()
  }

  /**
   * Save a task (create or update)
   */
  async save(task: Task): Promise<void> {
    try {
      // Simulate database latency
      await this.simulateDelay(50)

      // Clone task to avoid reference issues
      const taskData = this.taskToStorage(task)
      this.tasks.set(task.id.value, taskData)

      console.log(`Task ${task.id.value} saved successfully`)
    } catch (error) {
      throw new RepositoryError(
        'Failed to save task',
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
      await this.simulateDelay(20)

      const taskData = this.tasks.get(id.value)
      return taskData ? this.storageToTask(taskData) : null
    } catch (error) {
      throw new RepositoryError(
        'Failed to find task by ID',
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
    options: TaskQueryOptions = {}
  ): Promise<TaskQueryResult> {
    try {
      await this.simulateDelay(100)

      const criteria: TaskSearchCriteria = {
        ...options,
        userId,
      }

      return this.findByCriteria(criteria)
    } catch (error) {
      throw new RepositoryError(
        'Failed to find tasks by user ID',
        'findByUserId',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Find tasks by multiple criteria
   */
  async findByCriteria(criteria: TaskSearchCriteria): Promise<TaskQueryResult> {
    try {
      await this.simulateDelay(150)

      let filteredTasks = Array.from(this.tasks.values()).filter(
        (task) => task.userId.value === criteria.userId.value
      )

      // Apply filters
      if (criteria.status && criteria.status.length > 0) {
        filteredTasks = filteredTasks.filter((task) =>
          criteria.status!.includes(task.status)
        )
      }

      if (criteria.priority && criteria.priority.length > 0) {
        filteredTasks = filteredTasks.filter((task) =>
          criteria.priority!.includes(task.priority)
        )
      }

      if (criteria.category && criteria.category.length > 0) {
        filteredTasks = filteredTasks.filter((task) =>
          criteria.category!.some(
            (cat) =>
              cat.value.toLowerCase() === task.category.value.toLowerCase()
          )
        )
      }

      if (criteria.tags && criteria.tags.length > 0) {
        filteredTasks = filteredTasks.filter((task) =>
          criteria.tags!.some((filterTag) =>
            task.tags.some((taskTag) =>
              taskTag.toLowerCase().includes(filterTag.toLowerCase())
            )
          )
        )
      }

      if (criteria.searchText) {
        const searchLower = criteria.searchText.toLowerCase()
        filteredTasks = filteredTasks.filter(
          (task) =>
            task.title.toLowerCase().includes(searchLower) ||
            task.description.toLowerCase().includes(searchLower) ||
            task.tags.some((tag) => tag.toLowerCase().includes(searchLower)) ||
            task.category.value.toLowerCase().includes(searchLower)
        )
      }

      if (criteria.dueBefore) {
        filteredTasks = filteredTasks.filter(
          (task) => task.dueDate && task.dueDate <= criteria.dueBefore!
        )
      }

      if (criteria.dueAfter) {
        filteredTasks = filteredTasks.filter(
          (task) => task.dueDate && task.dueDate >= criteria.dueAfter!
        )
      }

      if (criteria.createdBefore) {
        filteredTasks = filteredTasks.filter(
          (task) => task.createdAt <= criteria.createdBefore!
        )
      }

      if (criteria.createdAfter) {
        filteredTasks = filteredTasks.filter(
          (task) => task.createdAt >= criteria.createdAfter!
        )
      }

      // Apply sorting
      if (criteria.sortBy) {
        filteredTasks.sort((a, b) => {
          let aValue: any
          let bValue: any

          switch (criteria.sortBy) {
            case 'priority':
              const priorityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
              aValue = priorityOrder[a.priority]
              bValue = priorityOrder[b.priority]
              break
            case 'dueDate':
              aValue = a.dueDate?.getTime() || Infinity
              bValue = b.dueDate?.getTime() || Infinity
              break
            case 'createdAt':
              aValue = a.createdAt.getTime()
              bValue = b.createdAt.getTime()
              break
            case 'updatedAt':
              aValue = a.updatedAt.getTime()
              bValue = b.updatedAt.getTime()
              break
            case 'title':
              aValue = a.title.toLowerCase()
              bValue = b.title.toLowerCase()
              break
            default:
              return 0
          }

          const direction = criteria.sortOrder === 'desc' ? -1 : 1
          if (aValue < bValue) return -1 * direction
          if (aValue > bValue) return 1 * direction
          return 0
        })
      }

      // Apply pagination
      const total = filteredTasks.length
      const offset = criteria.offset || 0
      const limit = criteria.limit || total

      const paginatedTasks = filteredTasks.slice(offset, offset + limit)
      const hasMore = offset + limit < total

      // Convert to domain entities
      const tasks = paginatedTasks.map((task) => this.storageToTask(task))

      return {
        tasks,
        total,
        hasMore,
        offset,
        limit,
      }
    } catch (error) {
      throw new RepositoryError(
        'Failed to find tasks by criteria',
        'findByCriteria',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Delete a task
   */
  async delete(id: TaskId): Promise<void> {
    try {
      await this.simulateDelay(30)

      if (!this.tasks.has(id.value)) {
        throw new Error('Task not found')
      }

      this.tasks.delete(id.value)
      console.log(`Task ${id.value} deleted successfully`)
    } catch (error) {
      throw new RepositoryError(
        'Failed to delete task',
        'delete',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  /**
   * Check if task exists
   */
  async exists(id: TaskId): Promise<boolean> {
    try {
      await this.simulateDelay(10)
      return this.tasks.has(id.value)
    } catch (error) {
      throw new RepositoryError(
        'Failed to check task existence',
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
      await this.simulateDelay(100)

      const userTasks = Array.from(this.tasks.values()).filter(
        (task) => task.userId.value === userId.value
      )

      const stats: TaskStatistics = {
        total: userTasks.length,
        completed: 0,
        pending: 0,
        overdue: 0,
        inProgress: 0,
        onHold: 0,
        cancelled: 0,
        priorityBreakdown: {
          LOW: 0,
          MEDIUM: 0,
          HIGH: 0,
          CRITICAL: 0,
        },
        categoryBreakdown: {},
        totalEstimatedMinutes: 0,
        totalActualMinutes: 0,
        averageCompletionTime: 0,
        completionRate: 0,
        onTimeCompletionRate: 0,
        tasksCreatedThisWeek: 0,
        tasksCompletedThisWeek: 0,
        productivityTrend: 'stable',
      }

      const now = new Date()
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      let completedOnTime = 0
      let totalCompletionTime = 0
      let completedCount = 0

      userTasks.forEach((task) => {
        // Status counts
        switch (task.status) {
          case TaskStatus.COMPLETED:
            stats.completed++
            completedCount++
            if (task.completedAt && task.createdAt) {
              totalCompletionTime +=
                task.completedAt.getTime() - task.createdAt.getTime()
              if (!task.dueDate || task.completedAt <= task.dueDate) {
                completedOnTime++
              }
            }
            if (task.completedAt && task.completedAt >= weekAgo) {
              stats.tasksCompletedThisWeek++
            }
            break
          case TaskStatus.IN_PROGRESS:
            stats.inProgress++
            stats.pending++
            break
          case TaskStatus.ON_HOLD:
            stats.onHold++
            stats.pending++
            break
          case TaskStatus.CANCELLED:
            stats.cancelled++
            break
          default:
            stats.pending++
        }

        // Priority breakdown
        stats.priorityBreakdown[task.priority]++

        // Category breakdown
        const categoryKey = task.category.value
        stats.categoryBreakdown[categoryKey] =
          (stats.categoryBreakdown[categoryKey] || 0) + 1

        // Time tracking
        if (task.estimatedMinutes) {
          stats.totalEstimatedMinutes += task.estimatedMinutes
        }
        if (task.actualMinutes) {
          stats.totalActualMinutes += task.actualMinutes
        }

        // Overdue check
        if (
          task.dueDate &&
          task.dueDate < now &&
          task.status !== TaskStatus.COMPLETED
        ) {
          stats.overdue++
        }

        // Created this week
        if (task.createdAt >= weekAgo) {
          stats.tasksCreatedThisWeek++
        }
      })

      // Calculate rates
      if (stats.total > 0) {
        stats.completionRate = (stats.completed / stats.total) * 100
      }

      if (stats.completed > 0) {
        stats.onTimeCompletionRate = (completedOnTime / stats.completed) * 100
        stats.averageCompletionTime = totalCompletionTime / completedCount
      }

      // Simple productivity trend calculation
      const currentWeekCompleted = stats.tasksCompletedThisWeek
      const previousWeekCompleted = userTasks.filter(
        (task) =>
          task.completedAt &&
          task.completedAt < weekAgo &&
          task.completedAt >=
            new Date(weekAgo.getTime() - 7 * 24 * 60 * 60 * 1000)
      ).length

      if (currentWeekCompleted > previousWeekCompleted) {
        stats.productivityTrend = 'up'
      } else if (currentWeekCompleted < previousWeekCompleted) {
        stats.productivityTrend = 'down'
      }

      return stats
    } catch (error) {
      throw new RepositoryError(
        'Failed to get task statistics',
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
      await this.simulateDelay(80)

      const result = await this.findByCriteria({
        userId,
        dueAfter: fromDate,
        dueBefore: toDate,
      })

      return result.tasks
    } catch (error) {
      throw new RepositoryError(
        'Failed to find tasks due between dates',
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
      await this.simulateDelay(60)

      const now = new Date()
      const userTasks = Array.from(this.tasks.values()).filter(
        (task) =>
          task.userId.value === userId.value &&
          task.dueDate &&
          task.dueDate < now &&
          task.status !== TaskStatus.COMPLETED &&
          task.status !== TaskStatus.CANCELLED
      )

      return userTasks.map((task) => this.storageToTask(task))
    } catch (error) {
      throw new RepositoryError(
        'Failed to find overdue tasks',
        'findOverdue',
        error instanceof Error ? error : new Error('Unknown error')
      )
    }
  }

  // Private helper methods

  /**
   * Simulate database latency
   */
  private async simulateDelay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * Convert domain task to storage format
   */
  private taskToStorage(task: Task): any {
    return {
      id: task.id.value,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      category: task.category.value,
      userId: task.userId.value,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      dueDate: task.dueDate,
      completedAt: task.completedAt,
      tags: [...task.tags],
      estimatedMinutes: task.estimatedMinutes,
      actualMinutes: task.actualMinutes,
      notes: task.notes,
    }
  }

  /**
   * Convert storage format to domain task
   */
  private storageToTask(data: any): Task {
    return Task.restore({
      id: data.id,
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      category: TaskCategory.create(data.category),
      userId: data.userId,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      dueDate: data.dueDate,
      completedAt: data.completedAt,
      tags: data.tags || [],
      estimatedMinutes: data.estimatedMinutes,
      actualMinutes: data.actualMinutes,
      notes: data.notes || '',
    })
  }

  /**
   * Initialize with sample data for development
   */
  private initializeSampleData(): void {
    const sampleUserId = UserId.create('sample-user-1')

    const sampleTasks = [
      {
        title: 'Implementar autenticação JWT',
        description:
          'Configurar sistema de autenticação com tokens JWT para melhor segurança',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        category: 'Desenvolvimento',
        dueDate: new Date(Date.now() + 86400000), // Tomorrow
        tags: ['backend', 'segurança', 'api'],
        estimatedMinutes: 240,
        actualMinutes: 120,
      },
      {
        title: 'Revisar código do módulo de usuários',
        description:
          'Code review detalhado do módulo de gerenciamento de usuários',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        category: 'Code Review',
        dueDate: new Date(), // Today
        tags: ['review', 'usuários'],
        estimatedMinutes: 60,
      },
      {
        title: 'Atualizar documentação da API',
        description: 'Atualizar documentação Swagger com novos endpoints',
        status: TaskStatus.COMPLETED,
        priority: TaskPriority.LOW,
        category: 'Documentação',
        tags: ['docs', 'swagger'],
        estimatedMinutes: 90,
        actualMinutes: 85,
      },
      {
        title: 'Corrigir bug no sistema de notificações',
        description:
          'Usuários não estão recebendo notificações push em dispositivos iOS',
        status: TaskStatus.TODO,
        priority: TaskPriority.CRITICAL,
        category: 'Bug Fix',
        dueDate: new Date(Date.now() - 86400000), // Yesterday (overdue)
        tags: ['bug', 'ios', 'notificações'],
        estimatedMinutes: 180,
      },
    ]

    sampleTasks.forEach((taskData) => {
      const task = Task.create({
        title: taskData.title,
        description: taskData.description,
        priority: taskData.priority,
        category: TaskCategory.create(taskData.category),
        userId: sampleUserId,
        dueDate: taskData.dueDate,
        tags: taskData.tags,
        estimatedMinutes: taskData.estimatedMinutes,
      })

      // Set specific status and actual time if provided
      if (taskData.status === TaskStatus.COMPLETED) {
        task.complete()
        if (taskData.actualMinutes) {
          task.recordTimeSpent(taskData.actualMinutes)
        }
      } else if (taskData.status === TaskStatus.IN_PROGRESS) {
        task.start()
        if (taskData.actualMinutes) {
          task.recordTimeSpent(taskData.actualMinutes)
        }
      }

      this.tasks.set(task.id.value, this.taskToStorage(task))
    })

    console.log(`Initialized ${sampleTasks.length} sample tasks`)
  }
}
