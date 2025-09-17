'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { HttpTaskRepository } from '../../infrastructure/repositories/HttpTaskRepository'
import { authService } from '../../infrastructure/services/AuthService'
import { UserId } from '../../domain/value-objects/UserId'
import { Task as DomainTask } from '../../domain/entities/Task'
import { TaskId } from '../../domain/value-objects/TaskId'
import { TaskStatus as DomainTaskStatus } from '../../domain/value-objects/TaskStatus'
import { TaskPriority as DomainTaskPriority } from '../../domain/value-objects/TaskPriority'
import { TaskCategory as DomainTaskCategory } from '../../domain/value-objects/TaskCategory'

// Types para compatibilidade com o componente TaskCard existente
export interface Task {
  id: string
  title: string
  description: string
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  category: string
  dueDate?: Date
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
  tags: string[]
  estimatedMinutes?: number
  actualMinutes?: number
  isStarred?: boolean
  progress?: number
  isOverdue?: boolean
  isDueToday?: boolean
}

export type TaskStatus = Task['status']
export type TaskPriority = Task['priority']

export interface TaskFilters {
  search: string
  status: TaskStatus[]
  priority: TaskPriority[]
  categories: string[]
  tags: string[]
  dueBefore?: Date
  dueAfter?: Date
  isStarred?: boolean
}

export interface TaskSort {
  field: 'title' | 'priority' | 'dueDate' | 'createdAt' | 'updatedAt'
  direction: 'asc' | 'desc'
}

export interface UseTasksOptions {
  initialFilters?: Partial<TaskFilters>
  initialSort?: TaskSort
  autoSave?: boolean
  persistFilters?: boolean
}

export interface TaskStatistics {
  total: number
  completed: number
  active: number
  overdue: number
  dueToday: number
  byPriority: Record<TaskPriority, number>
  byStatus: Record<TaskStatus, number>
  byCategory: Record<string, number>
}

/**
 * Hook para integração real com API
 *
 * Conecta diretamente com o backend Go para operações CRUD de tarefas.
 * Inclui fallback para modo offline e tratamento robusto de erros.
 */
export const useTasksWithApi = (options: UseTasksOptions = {}) => {
  const {
    initialFilters = {},
    initialSort = { field: 'priority', direction: 'desc' },
    autoSave = true,
    persistFilters = true,
  } = options

  // State management
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [filters, setFilters] = useState<TaskFilters>({
    search: '',
    status: [],
    priority: [],
    categories: [],
    tags: [],
    isStarred: false,
    ...initialFilters,
  })
  const [sort, setSort] = useState<TaskSort>(initialSort)
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set())

  // Check if API integration is enabled and user is authenticated
  const apiEnabled =
    process.env['NEXT_PUBLIC_ENABLE_HTTP_REPOSITORIES'] === 'true'
  const isAuthenticated = authService.isAuthenticated()

  // Create HTTP task repository instance
  const taskRepository = useMemo(() => new HttpTaskRepository(), [])

  // Get current user for API calls
  const currentUser = authService.getCurrentUser()

  // Health check for API connectivity
  const checkApiHealth = useCallback(async (): Promise<boolean> => {
    if (!apiEnabled) return false

    try {
      const response = await fetch(
        `${process.env['NEXT_PUBLIC_API_BASE_URL'] || 'http://localhost:4000'}/health`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(5000),
        }
      )

      return response.ok
    } catch (error) {
      console.warn('API health check failed:', error)
      return false
    }
  }, [apiEnabled])

  // Map API task to frontend format
  const mapApiTaskToFrontend = useCallback((apiTask: any): Task => {
    const task: Task = {
      id: apiTask.id,
      title: apiTask.title,
      description: apiTask.description || '',
      status: apiTask.status,
      priority: apiTask.priority,
      category: apiTask.category,
      createdAt: new Date(apiTask.created_at),
      updatedAt: new Date(apiTask.updated_at),
      tags: apiTask.tags || [],
      estimatedMinutes: apiTask.estimated_minutes,
      actualMinutes: apiTask.actual_minutes,
      isStarred: apiTask.is_starred || false,
      progress: apiTask.progress || 0,
      isOverdue: apiTask.due_date
        ? new Date(apiTask.due_date) < new Date() &&
          apiTask.status !== 'COMPLETED'
        : false,
      isDueToday: apiTask.due_date
        ? new Date(apiTask.due_date).toDateString() ===
          new Date().toDateString()
        : false,
    }

    if (apiTask.due_date) {
      task.dueDate = new Date(apiTask.due_date)
    }

    if (apiTask.completed_at) {
      task.completedAt = new Date(apiTask.completed_at)
    }

    return task
  }, [])

  // Load tasks from API or fallback to mock data
  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      // Check API health first
      const apiHealthy = await checkApiHealth()
      setIsOnline(apiHealthy)

      if (apiHealthy && isAuthenticated && currentUser) {
        console.log('Loading tasks from API...')

        // Use HttpTaskRepository to fetch tasks
        const userId = UserId.create(currentUser.id)
        const result = await taskRepository.findByUserId(userId)

        // Convert domain tasks to frontend format
        const mappedTasks: Task[] = result.tasks.map((domainTask) => {
          const task: Task = {
            id: domainTask.id.value,
            title: domainTask.title,
            description: domainTask.description,
            status: domainTask.status as any,
            priority: domainTask.priority as any,
            category: domainTask.category.value,
            createdAt: domainTask.createdAt,
            updatedAt: domainTask.updatedAt,
            tags: domainTask.tags as string[],
            estimatedMinutes: domainTask.estimatedMinutes || 0,
            actualMinutes: domainTask.actualMinutes || 0,
            isStarred: false, // Domain task doesn't have this field yet
            progress: 0, // Domain task doesn't have this field yet
            isOverdue: domainTask.dueDate
              ? domainTask.dueDate < new Date() &&
                domainTask.status.toString() !== 'COMPLETED'
              : false,
            isDueToday: domainTask.dueDate
              ? domainTask.dueDate.toDateString() === new Date().toDateString()
              : false,
          }

          if (domainTask.dueDate) {
            task.dueDate = domainTask.dueDate
          }

          if (domainTask.completedAt) {
            task.completedAt = domainTask.completedAt
          }

          return task
        })

        setTasks(mappedTasks)
        console.log(`✅ Loaded ${mappedTasks.length} tasks from API`)
      } else if (!isAuthenticated) {
        console.log('🔒 User not authenticated, using mock data...')
        const mockTasks = await loadMockTasks()
        setTasks(mockTasks)
      } else {
        console.log('💾 API not available, using mock data...')
        // Fallback to mock data
        const mockTasks = await loadMockTasks()
        setTasks(mockTasks)
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Erro ao carregar tarefas'
      setError(errorMessage)
      console.error('❌ Error loading tasks:', err)

      // Fallback to mock data on error
      try {
        const mockTasks = await loadMockTasks()
        setTasks(mockTasks)
        setError(`${errorMessage} - Usando dados offline`)
      } catch (mockError) {
        console.error('❌ Failed to load mock data:', mockError)
      }
    } finally {
      setLoading(false)
    }
  }, [checkApiHealth, filters, mapApiTaskToFrontend])

  // Load mock data for fallback
  const loadMockTasks = useCallback(async (): Promise<Task[]> => {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    return [
      {
        id: '1',
        title: 'Implementar autenticação JWT',
        description:
          'Configurar sistema de autenticação com tokens JWT para melhor segurança',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        category: 'Desenvolvimento',
        dueDate: new Date(Date.now() + 86400000),
        createdAt: new Date(Date.now() - 172800000),
        updatedAt: new Date(),
        tags: ['backend', 'segurança', 'api'],
        estimatedMinutes: 240,
        actualMinutes: 120,
        isStarred: true,
        progress: 65,
        isOverdue: false,
        isDueToday: false,
      },
      {
        id: '2',
        title: 'Revisar código do módulo de usuários',
        description:
          'Code review detalhado do módulo de gerenciamento de usuários',
        status: 'TODO',
        priority: 'MEDIUM',
        category: 'Code Review',
        dueDate: new Date(),
        createdAt: new Date(Date.now() - 86400000),
        updatedAt: new Date(),
        tags: ['review', 'usuários'],
        estimatedMinutes: 60,
        isStarred: false,
        isOverdue: false,
        isDueToday: true,
        progress: 0,
      },
      {
        id: '3',
        title: 'Corrigir bug no sistema de notificações',
        description:
          'Usuários não estão recebendo notificações push em dispositivos iOS',
        status: 'TODO',
        priority: 'CRITICAL',
        category: 'Bug Fix',
        dueDate: new Date(Date.now() - 86400000),
        createdAt: new Date(Date.now() - 172800000),
        updatedAt: new Date(),
        tags: ['bug', 'ios', 'notificações'],
        estimatedMinutes: 180,
        isStarred: true,
        isOverdue: true,
        isDueToday: false,
        progress: 0,
      },
    ]
  }, [])

  // Task operations
  const createTask = useCallback(
    async (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (isOnline && isAuthenticated && currentUser) {
        try {
          // Create domain task entity
          const domainTask = DomainTask.create({
            userId: UserId.create(currentUser.id),
            title: taskData.title,
            description: taskData.description,
            priority:
              DomainTaskPriority[
                taskData.priority as keyof typeof DomainTaskPriority
              ],
            category: DomainTaskCategory.create(taskData.category),
            dueDate: taskData.dueDate,
          })

          // Save using repository
          await taskRepository.save(domainTask)

          // Add to local state (optimistic update)
          const newTask: Task = {
            id: domainTask.id.value,
            title: domainTask.title,
            description: domainTask.description,
            status: taskData.status,
            priority: taskData.priority,
            category: domainTask.category.value,
            createdAt: domainTask.createdAt,
            updatedAt: domainTask.updatedAt,
            tags: taskData.tags,
            estimatedMinutes: taskData.estimatedMinutes,
            actualMinutes: taskData.actualMinutes,
            isStarred: taskData.isStarred,
            progress: taskData.progress,
            isOverdue: taskData.isOverdue,
            isDueToday: taskData.isDueToday,
          }

          if (taskData.dueDate) {
            newTask.dueDate = taskData.dueDate
          }

          if (taskData.completedAt) {
            newTask.completedAt = taskData.completedAt
          }

          setTasks((prev) => [newTask, ...prev])
          return newTask
        } catch (error) {
          console.error('Error creating task:', error)
          throw error
        }
      } else {
        // Offline mode - local creation
        const newTask: Task = {
          ...taskData,
          id: `offline-${Date.now()}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          progress: 0,
          isOverdue: false,
          isDueToday: false,
        }

        setTasks((prev) => [newTask, ...prev])
        return newTask
      }
    },
    [isOnline, mapApiTaskToFrontend]
  )

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<Task>) => {
      // Optimistic update
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? { ...task, ...updates, updatedAt: new Date() }
            : task
        )
      )

      if (isOnline) {
        try {
          const response = await apiClient.updateTask(taskId, updates)

          if (!response.success) {
            // Rollback optimistic update
            loadTasks()
            throw new Error(response.error || 'Failed to update task')
          }
        } catch (error) {
          // Rollback optimistic update
          loadTasks()
          console.error('❌ Error updating task:', error)
          throw error
        }
      }
    },
    [isOnline, loadTasks]
  )

  const deleteTask = useCallback(
    async (taskId: string) => {
      const originalTasks = tasks

      // Optimistic update
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
      setSelectedTasks((prev) => {
        const newSet = new Set(prev)
        newSet.delete(taskId)
        return newSet
      })

      if (isOnline) {
        try {
          const response = await apiClient.deleteTask(taskId)

          if (!response.success) {
            // Rollback optimistic update
            setTasks(originalTasks)
            throw new Error(response.error || 'Failed to delete task')
          }
        } catch (error) {
          // Rollback optimistic update
          setTasks(originalTasks)
          console.error('❌ Error deleting task:', error)
          throw error
        }
      }
    },
    [isOnline, tasks]
  )

  const toggleTaskComplete = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId)
      if (!task) return

      const isCompleting = task.status !== 'COMPLETED'
      const updates: Partial<Task> = {
        status: isCompleting ? 'COMPLETED' : 'TODO',
        progress: isCompleting ? 100 : 0,
      }

      if (isCompleting) {
        updates.completedAt = new Date()
      }

      await updateTask(taskId, updates)
    },
    [tasks, updateTask]
  )

  // Load tasks on mount and when filters change
  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  // Filtered and sorted tasks
  const filteredAndSortedTasks = useMemo(() => {
    let filtered = tasks.filter((task) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        const matchesSearch =
          task.title.toLowerCase().includes(searchLower) ||
          task.description.toLowerCase().includes(searchLower) ||
          task.tags.some((tag) => tag.toLowerCase().includes(searchLower)) ||
          task.category.toLowerCase().includes(searchLower)
        if (!matchesSearch) return false
      }

      // Status filter
      if (filters.status.length > 0 && !filters.status.includes(task.status)) {
        return false
      }

      // Priority filter
      if (
        filters.priority.length > 0 &&
        !filters.priority.includes(task.priority)
      ) {
        return false
      }

      // Category filter
      if (
        filters.categories.length > 0 &&
        !filters.categories.includes(task.category)
      ) {
        return false
      }

      // Starred filter
      if (filters.isStarred && !task.isStarred) {
        return false
      }

      return true
    })

    // Sort tasks
    filtered.sort((a, b) => {
      let aValue: any
      let bValue: any

      switch (sort.field) {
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

      if (aValue < bValue) return sort.direction === 'asc' ? -1 : 1
      if (aValue > bValue) return sort.direction === 'asc' ? 1 : -1
      return 0
    })

    return filtered
  }, [tasks, filters, sort])

  // Task statistics
  const statistics = useMemo((): TaskStatistics => {
    const stats: TaskStatistics = {
      total: tasks.length,
      completed: 0,
      active: 0,
      overdue: 0,
      dueToday: 0,
      byPriority: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
      byStatus: {
        TODO: 0,
        IN_PROGRESS: 0,
        COMPLETED: 0,
        ON_HOLD: 0,
        CANCELLED: 0,
      },
      byCategory: {},
    }

    tasks.forEach((task) => {
      // Status counts
      stats.byStatus[task.status]++

      if (task.status === 'COMPLETED') {
        stats.completed++
      } else if (task.status === 'TODO' || task.status === 'IN_PROGRESS') {
        stats.active++
      }

      // Priority counts
      stats.byPriority[task.priority]++

      // Category counts
      stats.byCategory[task.category] =
        (stats.byCategory[task.category] || 0) + 1

      // Date-based counts
      if (task.isOverdue) stats.overdue++
      if (task.isDueToday) stats.dueToday++
    })

    return stats
  }, [tasks])

  return {
    // Data
    tasks: filteredAndSortedTasks,
    allTasks: tasks,
    statistics,

    // State
    loading,
    error,
    isOnline,
    filters,
    sort,
    selectedTasks,

    // Operations
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    loadTasks,

    // Filtering and sorting
    updateFilters: setFilters,
    clearFilters: useCallback(() => {
      setFilters({
        search: '',
        status: [],
        priority: [],
        categories: [],
        tags: [],
        isStarred: false,
      })
    }, []),
    setSort,

    // Selection
    toggleTaskSelection: useCallback((taskId: string) => {
      setSelectedTasks((prev) => {
        const newSet = new Set(prev)
        if (newSet.has(taskId)) {
          newSet.delete(taskId)
        } else {
          newSet.add(taskId)
        }
        return newSet
      })
    }, []),
    selectAllTasks: useCallback(() => {
      setSelectedTasks(new Set(filteredAndSortedTasks.map((t) => t.id)))
    }, [filteredAndSortedTasks]),
    clearSelection: useCallback(() => {
      setSelectedTasks(new Set())
    }, []),

    // Utilities
    clearError: () => setError(null),
    retryConnection: loadTasks,
  }
}
