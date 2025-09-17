import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Task,
  TaskStatus,
  TaskPriority,
} from '../components/organisms/TaskCard'

// Types for hook configuration and filters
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
 * Enterprise-grade React hook for task management
 *
 * Provides comprehensive task operations, filtering, sorting, and state management.
 * Implements optimistic updates, error handling, and performance optimizations.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export const useTasks = (options: UseTasksOptions = {}) => {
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

  // Load filters from localStorage on mount
  useEffect(() => {
    if (persistFilters) {
      const savedFilters = localStorage.getItem('task-filters')
      if (savedFilters) {
        try {
          const parsed = JSON.parse(savedFilters)
          setFilters((prev) => ({ ...prev, ...parsed }))
        } catch (error) {
          console.error('Failed to load saved filters:', error)
        }
      }
    }
  }, [persistFilters])

  // Save filters to localStorage when they change
  useEffect(() => {
    if (persistFilters && Object.keys(filters).length > 0) {
      localStorage.setItem('task-filters', JSON.stringify(filters))
    }
  }, [filters, persistFilters])

  // Mock data loading - replace with real API calls
  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Mock data
      const mockTasks: Task[] = [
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
          isOverdue: false,
          isDueToday: false,
          progress: 65,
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
        },
        {
          id: '3',
          title: 'Atualizar documentação da API',
          description: 'Atualizar documentação Swagger com novos endpoints',
          status: 'COMPLETED',
          priority: 'LOW',
          category: 'Documentação',
          createdAt: new Date(Date.now() - 259200000),
          updatedAt: new Date(Date.now() - 86400000),
          completedAt: new Date(Date.now() - 86400000),
          tags: ['docs', 'swagger'],
          estimatedMinutes: 90,
          actualMinutes: 85,
          isStarred: false,
          isOverdue: false,
          isDueToday: false,
          progress: 100,
        },
        {
          id: '4',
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
        },
      ]

      setTasks(mockTasks)
    } catch (err) {
      setError('Falha ao carregar tarefas')
      console.error('Error loading tasks:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Load tasks on mount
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

      // Tags filter
      if (filters.tags.length > 0) {
        const hasMatchingTag = filters.tags.some((filterTag) =>
          task.tags.some((taskTag) =>
            taskTag.toLowerCase().includes(filterTag.toLowerCase())
          )
        )
        if (!hasMatchingTag) return false
      }

      // Date filters
      if (
        filters.dueBefore &&
        task.dueDate &&
        task.dueDate > filters.dueBefore
      ) {
        return false
      }

      if (filters.dueAfter && task.dueDate && task.dueDate < filters.dueAfter) {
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

  // Task operations
  const createTask = useCallback(
    async (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
      const newTask: Task = {
        ...taskData,
        id: Date.now().toString(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      // Optimistic update
      setTasks((prev) => [newTask, ...prev])

      try {
        // TODO: API call to create task
        console.log('Creating task:', newTask)

        if (autoSave) {
          localStorage.setItem('tasks', JSON.stringify([newTask, ...tasks]))
        }
      } catch (error) {
        // Revert optimistic update on error
        setTasks((prev) => prev.filter((t) => t.id !== newTask.id))
        setError('Falha ao criar tarefa')
        throw error
      }

      return newTask
    },
    [tasks, autoSave]
  )

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<Task>) => {
      const updatedTask = { ...updates, updatedAt: new Date() }

      // Optimistic update
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, ...updatedTask } : task
        )
      )

      try {
        // TODO: API call to update task
        console.log('Updating task:', taskId, updatedTask)

        if (autoSave) {
          const updatedTasks = tasks.map((task) =>
            task.id === taskId ? { ...task, ...updatedTask } : task
          )
          localStorage.setItem('tasks', JSON.stringify(updatedTasks))
        }
      } catch (error) {
        // Revert optimistic update on error
        loadTasks() // Reload to get correct state
        setError('Falha ao atualizar tarefa')
        throw error
      }
    },
    [tasks, autoSave, loadTasks]
  )

  const deleteTask = useCallback(
    async (taskId: string) => {
      const taskToDelete = tasks.find((t) => t.id === taskId)

      // Optimistic update
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
      setSelectedTasks((prev) => {
        const newSet = new Set(prev)
        newSet.delete(taskId)
        return newSet
      })

      try {
        // TODO: API call to delete task
        console.log('Deleting task:', taskId)

        if (autoSave) {
          const updatedTasks = tasks.filter((t) => t.id !== taskId)
          localStorage.setItem('tasks', JSON.stringify(updatedTasks))
        }
      } catch (error) {
        // Revert optimistic update on error
        if (taskToDelete) {
          setTasks((prev) => [...prev, taskToDelete])
        }
        setError('Falha ao excluir tarefa')
        throw error
      }
    },
    [tasks, autoSave]
  )

  const toggleTaskComplete = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId)
      if (!task) return

      const isCompleting = task.status !== 'COMPLETED'
      const updates: Partial<Task> = {
        status: isCompleting ? 'COMPLETED' : 'TODO',
        ...(isCompleting ? { completedAt: new Date() } : {}),
        progress: isCompleting ? 100 : 0,
      }

      await updateTask(taskId, updates)
    },
    [tasks, updateTask]
  )

  const toggleTaskStar = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId)
      if (!task) return

      await updateTask(taskId, { isStarred: !task.isStarred })
    },
    [tasks, updateTask]
  )

  const bulkUpdateTasks = useCallback(
    async (taskIds: string[], updates: Partial<Task>) => {
      // Optimistic update
      setTasks((prev) =>
        prev.map((task) =>
          taskIds.includes(task.id)
            ? { ...task, ...updates, updatedAt: new Date() }
            : task
        )
      )

      try {
        // TODO: API call for bulk update
        console.log('Bulk updating tasks:', taskIds, updates)
      } catch (error) {
        // Revert optimistic update on error
        loadTasks()
        setError('Falha na atualização em lote')
        throw error
      }
    },
    [loadTasks]
  )

  const bulkDeleteTasks = useCallback(
    async (taskIds: string[]) => {
      const tasksToDelete = tasks.filter((t) => taskIds.includes(t.id))

      // Optimistic update
      setTasks((prev) => prev.filter((t) => !taskIds.includes(t.id)))
      setSelectedTasks(new Set())

      try {
        // TODO: API call for bulk delete
        console.log('Bulk deleting tasks:', taskIds)

        if (autoSave) {
          const updatedTasks = tasks.filter((t) => !taskIds.includes(t.id))
          localStorage.setItem('tasks', JSON.stringify(updatedTasks))
        }
      } catch (error) {
        // Revert optimistic update on error
        setTasks((prev) => [...prev, ...tasksToDelete])
        setError('Falha na exclusão em lote')
        throw error
      }
    },
    [tasks, autoSave]
  )

  // Filter and selection utilities
  const updateFilters = useCallback((newFilters: Partial<TaskFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({
      search: '',
      status: [],
      priority: [],
      categories: [],
      tags: [],
      isStarred: false,
    })
  }, [])

  const toggleTaskSelection = useCallback((taskId: string) => {
    setSelectedTasks((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(taskId)) {
        newSet.delete(taskId)
      } else {
        newSet.add(taskId)
      }
      return newSet
    })
  }, [])

  const selectAllTasks = useCallback(() => {
    setSelectedTasks(new Set(filteredAndSortedTasks.map((t) => t.id)))
  }, [filteredAndSortedTasks])

  const clearSelection = useCallback(() => {
    setSelectedTasks(new Set())
  }, [])

  // Computed values
  const hasActiveFilters = useMemo(() => {
    return (
      filters.search !== '' ||
      filters.status.length > 0 ||
      filters.priority.length > 0 ||
      filters.categories.length > 0 ||
      filters.tags.length > 0 ||
      filters.dueBefore !== undefined ||
      filters.dueAfter !== undefined ||
      filters.isStarred
    )
  }, [filters])

  const selectedTasksData = useMemo(() => {
    return tasks.filter((task) => selectedTasks.has(task.id))
  }, [tasks, selectedTasks])

  return {
    // Data
    tasks: filteredAndSortedTasks,
    allTasks: tasks,
    statistics,

    // State
    loading,
    error,
    filters,
    sort,
    selectedTasks,
    selectedTasksData,
    hasActiveFilters,

    // Operations
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    toggleTaskStar,
    bulkUpdateTasks,
    bulkDeleteTasks,
    loadTasks,

    // Filtering and sorting
    updateFilters,
    clearFilters,
    setSort,

    // Selection
    toggleTaskSelection,
    selectAllTasks,
    clearSelection,

    // Utilities
    clearError: () => setError(null),
  }
}
