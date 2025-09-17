import { useState, useCallback, useEffect, useMemo } from 'react'
import { authService } from '../../infrastructure/services/AuthService'
import { apiClient } from '../../lib/api-client'

// Simple task interface for frontend use
export interface SimpleTask {
  id: string
  title: string
  description: string
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  category: string
  dueDate?: Date
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
  tags: string[]
  isStarred: boolean
  isOverdue: boolean
  isDueToday: boolean
}

// Task statistics interface
export interface TaskStats {
  total: number
  pending: number
  completed: number
  overdue: number
}

/**
 * Hook simplificado para gerenciar tasks com backend real
 *
 * Conecta diretamente com a API Go usando o apiClient atualizado
 */
export const useTasksSimple = () => {
  const [tasks, setTasks] = useState<SimpleTask[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(false)

  // Auth info
  const isAuthenticated = authService.isAuthenticated()
  const currentUser = authService.getCurrentUser()

  // API Base URL
  const apiBaseUrl =
    process.env['NEXT_PUBLIC_API_BASE_URL'] || 'http://localhost:4000'

  // Health check
  const checkHealth = useCallback(async (): Promise<boolean> => {
    try {
      const response = await fetch(`${apiBaseUrl}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000),
      })
      return response.ok
    } catch {
      return false
    }
  }, [apiBaseUrl])

  // Load tasks from API
  const loadTasks = useCallback(async () => {
    if (!isAuthenticated || !currentUser) {
      setError('User not authenticated')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Check API health first
      const healthy = await checkHealth()
      setIsOnline(healthy)

      if (!healthy) {
        setError('API not available')
        setTasks([])
        return
      }

      // Fetch tasks using the updated apiClient
      const response = await apiClient.getTasks()

      if (response.data) {
        // Transform API tasks to SimpleTask format
        const transformedTasks: SimpleTask[] = response.data.map(
          (apiTask: any) => ({
            id: apiTask.id,
            title: apiTask.title,
            description: apiTask.description || '',
            status: apiTask.completed ? 'COMPLETED' : 'TODO',
            priority: apiTask.priority || 'MEDIUM',
            category: apiTask.category || 'General',
            dueDate: apiTask.due_date ? new Date(apiTask.due_date) : undefined,
            createdAt: new Date(apiTask.created_at),
            updatedAt: new Date(apiTask.updated_at),
            completedAt: apiTask.completed_at
              ? new Date(apiTask.completed_at)
              : undefined,
            tags: [],
            isStarred: false,
            isOverdue: apiTask.due_date
              ? new Date(apiTask.due_date) < new Date() && !apiTask.completed
              : false,
            isDueToday: apiTask.due_date
              ? new Date(apiTask.due_date).toDateString() ===
                new Date().toDateString()
              : false,
          })
        )

        setTasks(transformedTasks)
        console.log(`Loaded ${transformedTasks.length} tasks from API`)
      } else {
        setTasks([])
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load tasks'
      setError(message)
      console.error('Error loading tasks:', message)
      setTasks([])
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, currentUser, checkHealth])

  // Create task
  const createTask = useCallback(
    async (taskData: {
      title: string
      description?: string
      priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
      category: string
      dueDate?: Date
    }): Promise<SimpleTask | null> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot create task: not authenticated or offline')
        return null
      }

      setLoading(true)
      try {
        const payload = {
          title: taskData.title,
          description: taskData.description || '',
          priority: taskData.priority || 'MEDIUM',
          category: taskData.category,
          due_date: taskData.dueDate?.toISOString(),
        }

        const response = await apiClient.createTask(payload)

        if (response.data) {
          const createdTask = response.data

          // Transform to SimpleTask
          const newTask: SimpleTask = {
            id: createdTask.id,
            title: createdTask.title,
            description: createdTask.description || '',
            status: createdTask.completed ? 'COMPLETED' : 'TODO',
            priority: createdTask.priority || 'MEDIUM',
            category: createdTask.category || 'General',
            createdAt: new Date(createdTask.created_at),
            updatedAt: new Date(createdTask.updated_at),
            tags: [],
            isStarred: false,
            isOverdue: false,
            isDueToday: false,
          }

          // Add optional properties conditionally
          if (createdTask.due_date) {
            newTask.dueDate = new Date(createdTask.due_date)
          }

          if (createdTask.completed_at) {
            newTask.completedAt = new Date(createdTask.completed_at)
          }

          // Add to local state (optimistic update)
          setTasks((prev) => [newTask, ...prev])

          console.log('Task created successfully:', newTask.id)
          return newTask
        } else {
          throw new Error('Invalid response from server')
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to create task'
        setError(message)
        console.error('Error creating task:', err)
        return null
      } finally {
        setLoading(false)
      }
    },
    [isAuthenticated, isOnline]
  )

  // Update task
  const updateTask = useCallback(
    async (
      taskId: string,
      updates: Partial<
        Pick<
          SimpleTask,
          'title' | 'description' | 'priority' | 'category' | 'status'
        >
      >
    ): Promise<boolean> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot update task: not authenticated or offline')
        return false
      }

      try {
        const payload: any = {}
        if (updates.title !== undefined) payload.title = updates.title
        if (updates.description !== undefined)
          payload.description = updates.description
        if (updates.priority !== undefined) payload.priority = updates.priority
        if (updates.category !== undefined) payload.category = updates.category
        if (updates.status !== undefined)
          payload.completed = updates.status === 'COMPLETED'

        const response = await apiClient.updateTask(taskId, payload)

        if (response.data) {
          // Update local state
          setTasks((prev) =>
            prev.map((task) =>
              task.id === taskId
                ? { ...task, ...updates, updatedAt: new Date() }
                : task
            )
          )

          console.log('Task updated successfully:', taskId)
          return true
        } else {
          throw new Error('Invalid response from server')
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to update task'
        setError(message)
        console.error('Error updating task:', err)
        return false
      }
    },
    [isAuthenticated, isOnline]
  )

  // Delete task
  const deleteTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot delete task: not authenticated or offline')
        return false
      }

      try {
        await apiClient.deleteTask(taskId)

        // Remove from local state
        setTasks((prev) => prev.filter((task) => task.id !== taskId))

        console.log('Task deleted successfully:', taskId)
        return true
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to delete task'
        setError(message)
        console.error('Error deleting task:', err)
        return false
      }
    },
    [isAuthenticated, isOnline]
  )

  // Toggle task completion
  const toggleTaskComplete = useCallback(
    async (taskId: string): Promise<boolean> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot toggle task: not authenticated or offline')
        return false
      }

      try {
        const response = await apiClient.toggleTaskComplete(taskId)

        if (response.data) {
          const updatedTask = response.data

          // Update local state
          setTasks((prev) =>
            prev.map((task) =>
              task.id === taskId
                ? {
                    ...task,
                    status: updatedTask.completed ? 'COMPLETED' : 'TODO',
                    completedAt: updatedTask.completed_at
                      ? new Date(updatedTask.completed_at)
                      : undefined,
                    updatedAt: new Date(updatedTask.updated_at),
                  }
                : task
            )
          )

          console.log('Task status toggled successfully:', taskId)
          return true
        } else {
          throw new Error('Invalid response from server')
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to toggle task status'
        setError(message)
        console.error('Error toggling task:', err)
        return false
      }
    },
    [isAuthenticated, isOnline]
  )

  // Calculate statistics
  const stats = useMemo((): TaskStats => {
    return {
      total: tasks.length,
      pending: tasks.filter((t) => t.status !== 'COMPLETED').length,
      completed: tasks.filter((t) => t.status === 'COMPLETED').length,
      overdue: tasks.filter((t) => t.isOverdue).length,
    }
  }, [tasks])

  // Load tasks on mount and when authentication changes
  useEffect(() => {
    if (isAuthenticated) {
      loadTasks()
    }
  }, [isAuthenticated, loadTasks])

  return {
    // State
    tasks,
    loading,
    error,
    isOnline,
    stats,

    // Actions
    loadTasks,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,

    // Computed
    isAuthenticated,
    currentUser,
  }
}

export default useTasksSimple
