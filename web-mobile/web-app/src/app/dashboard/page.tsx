'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  CheckCircleIcon,
  CalendarDaysIcon,
  TrophyIcon,
  ChartBarIcon,
  PlusIcon,
  ClipboardDocumentListIcon,
  DocumentTextIcon,
  BanknotesIcon,
  EyeIcon,
  ArrowRightIcon,
  SparklesIcon,
  BoltIcon,
  FireIcon,
} from '@heroicons/react/24/outline'

import { Button } from '../../presentation/components/atoms/Button/Button'
import { Text } from '../../presentation/components/atoms/Text/Text'
import { AppLayout } from '../../presentation/components/templates/AppLayout/AppLayout'
import { cn } from '../../presentation/utils/cn'
import { useAuth } from '../../presentation/hooks/useAuth'
import {
  useTasksSimple,
  SimpleTask,
} from '../../presentation/hooks/useTasksSimple'

// Clean, minimal color system
const colors = {
  background: 'bg-neutral-950',
  surface: 'bg-neutral-900',
  surfaceHover: 'bg-neutral-800',
  border: 'border-neutral-800',
  text: {
    primary: 'text-white',
    secondary: 'text-neutral-400',
    muted: 'text-neutral-500',
  },
  accent: 'text-blue-400',
  success: 'text-green-400',
  warning: 'text-yellow-400',
}

export default function DashboardPage() {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')

  // Auth and tasks hooks
  const { user, isAuthenticated, logout } = useAuth()
  const {
    tasks,
    loading,
    error,
    isOnline,
    stats,
    createTask,
    toggleTaskComplete,
    loadTasks,
  } = useTasksSimple()

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = '/auth/login'
    }
  }, [isAuthenticated])

  // Real metrics from backend data
  const metrics = useMemo(
    () => [
      {
        id: 'tasks',
        label: 'Tarefas Pendentes',
        value: stats.pending.toString(),
        change: `+${stats.pending - stats.completed}`,
        icon: ClipboardDocumentListIcon,
      },
      {
        id: 'completed',
        label: 'Tarefas Concluídas',
        value: stats.completed.toString(),
        change: '+0',
        icon: CheckCircleIcon,
      },
      {
        id: 'total',
        label: 'Total de Tarefas',
        value: stats.total.toString(),
        change: `+${stats.total}`,
        icon: ClipboardDocumentListIcon,
      },
      {
        id: 'overdue',
        label: 'Tarefas Atrasadas',
        value: stats.overdue.toString(),
        change: stats.overdue > 0 ? `+${stats.overdue}` : '0',
        icon: ChartBarIcon,
      },
    ],
    [stats]
  )

  // Today's tasks from real data
  const todaysTasks = useMemo(() => {
    const today = new Date()
    return tasks
      .filter((task) => {
        // Tasks due today or overdue
        if (task.dueDate) {
          const dueDate = new Date(task.dueDate)
          return (
            dueDate.toDateString() === today.toDateString() || task.isOverdue
          )
        }
        // Recent tasks if no due date
        const createdToday =
          new Date(task.createdAt).toDateString() === today.toDateString()
        return createdToday
      })
      .slice(0, 4) // Limit to 4 tasks
      .map((task) => ({
        id: task.id,
        title: task.title,
        time: task.dueDate
          ? new Date(task.dueDate).toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Sem prazo',
        urgent: task.priority === 'CRITICAL' || task.priority === 'HIGH',
        completed: task.status === 'COMPLETED',
        priority: task.priority,
        category: task.category,
      }))
  }, [tasks])

  // Handle create task
  const handleCreateTask = useCallback(async () => {
    if (!newTaskTitle.trim()) return

    await createTask({
      title: newTaskTitle,
      description: '',
      priority: 'MEDIUM',
      category: 'Geral',
    })

    setNewTaskTitle('')
    setShowCreateTask(false)
  }, [newTaskTitle, createTask])

  // Handle toggle task completion
  const handleToggleTask = useCallback(
    async (taskId: string) => {
      await toggleTaskComplete(taskId)
    },
    [toggleTaskComplete]
  )

  // Quick actions data (now functional)
  const quickActions = useMemo(
    () => [
      {
        id: 'new-task',
        title: 'Nova Tarefa',
        description: 'Adicionar tarefa rápida',
        icon: PlusIcon,
        action: () => setShowCreateTask(true),
      },
      {
        id: 'refresh-tasks',
        title: 'Atualizar',
        description: 'Recarregar dados',
        icon: ArrowRightIcon,
        action: () => loadTasks(),
      },
      {
        id: 'view-all-tasks',
        title: 'Ver Todas',
        description: 'Todas as tarefas',
        icon: ClipboardDocumentListIcon,
        action: () => (window.location.href = '/tasks'),
      },
    ],
    [loadTasks]
  )

  const formatTime = useCallback((date: Date) => {
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }, [])

  const getGreeting = useCallback(() => {
    const hour = currentTime.getHours()
    if (hour < 12) return 'Bom dia'
    if (hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }, [currentTime])

  // Return early if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Acesso Negado
          </h2>
          <p className="text-gray-600 mb-6">
            Você precisa fazer login para acessar o dashboard.
          </p>
          <Button
            onClick={() => (window.location.href = '/auth/login')}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            Ir para Login
          </Button>
        </div>
      </div>
    )
  }

  return (
    <AppLayout>
      <div className={cn('min-h-screen', colors.background)}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <Text
                  variant="heading-1"
                  className={cn('mb-2', colors.text.primary)}
                >
                  {getGreeting()}, {user?.name || 'Usuário'}
                </Text>
                <div className="flex items-center space-x-4">
                  <Text variant="body-lg" className={colors.text.secondary}>
                    {currentTime.toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}{' '}
                    • {formatTime(currentTime)}
                  </Text>
                  <div
                    className={`px-2 py-1 rounded-full text-xs ${
                      isOnline
                        ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}
                  >
                    {isOnline ? 'Online' : 'Offline'}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={logout}
                  className="text-neutral-400 hover:text-white hover:bg-neutral-800"
                >
                  Sair
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setShowCreateTask(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white border-0"
                  disabled={loading}
                >
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Nova Tarefa
                </Button>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Quick Create Task */}
            {showCreateTask && (
              <div className="mt-4 p-4 rounded-lg bg-neutral-800 border border-neutral-700">
                <div className="flex items-center space-x-3">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Digite o título da tarefa..."
                    className="flex-1 px-3 py-2 bg-neutral-700 border border-neutral-600 rounded text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleCreateTask()
                      }
                    }}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleCreateTask}
                    disabled={!newTaskTitle.trim() || loading}
                    className="bg-blue-600 hover:bg-blue-700 text-white border-0"
                  >
                    Criar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCreateTask(false)}
                    className="text-neutral-400 hover:text-white"
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {metrics.map((metric) => {
              const IconComponent = metric.icon
              return (
                <div
                  key={metric.id}
                  className={cn(
                    'p-6 rounded-lg border transition-colors duration-200 hover:bg-neutral-800',
                    colors.surface,
                    colors.border
                  )}
                >
                  <div className="flex items-center justify-between mb-4">
                    <IconComponent
                      className={cn('w-5 h-5', colors.text.secondary)}
                    />
                    <Text variant="label-sm" className={colors.success}>
                      {metric.change}
                    </Text>
                  </div>
                  <Text
                    variant="display-sm"
                    className={cn('mb-1', colors.text.primary)}
                  >
                    {metric.value}
                  </Text>
                  <Text variant="body-sm" className={colors.text.secondary}>
                    {metric.label}
                  </Text>
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Today's Tasks */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <Text variant="heading-3" className={colors.text.primary}>
                  Tarefas de Hoje
                </Text>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn('text-blue-400 hover:bg-neutral-800')}
                >
                  Ver todas
                  <ArrowRightIcon className="w-4 h-4 ml-1" />
                </Button>
              </div>

              <div className="space-y-3">
                {loading && todaysTasks.length === 0 && (
                  <div
                    className={cn(
                      'p-4 rounded-lg border text-center',
                      colors.surface,
                      colors.border
                    )}
                  >
                    <Text variant="body-sm" className={colors.text.secondary}>
                      Carregando tarefas...
                    </Text>
                  </div>
                )}

                {!loading && todaysTasks.length === 0 && (
                  <div
                    className={cn(
                      'p-4 rounded-lg border text-center',
                      colors.surface,
                      colors.border
                    )}
                  >
                    <Text variant="body-sm" className={colors.text.secondary}>
                      Nenhuma tarefa para hoje. Que tal criar uma?
                    </Text>
                  </div>
                )}

                {todaysTasks.map((task) => (
                  <div
                    key={task.id}
                    className={cn(
                      'p-4 rounded-lg border transition-colors duration-200 hover:bg-neutral-800',
                      colors.surface,
                      colors.border,
                      task.completed && 'opacity-60'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => handleToggleTask(task.id)}
                        disabled={loading}
                        className={cn(
                          'w-5 h-5 rounded border-2 flex items-center justify-center mt-0.5 transition-colors',
                          task.completed
                            ? 'bg-green-500 border-green-500'
                            : cn('border-neutral-600 hover:border-neutral-500'),
                          loading && 'opacity-50 cursor-not-allowed'
                        )}
                      >
                        {task.completed && (
                          <CheckCircleIcon className="w-3 h-3 text-white" />
                        )}
                      </button>
                      <div className="flex-1">
                        <Text
                          variant="body-md"
                          className={cn(
                            colors.text.primary,
                            task.completed && 'line-through'
                          )}
                        >
                          {task.title}
                        </Text>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Text
                            variant="body-sm"
                            className={colors.text.secondary}
                          >
                            {task.time}
                          </Text>
                          {task.urgent && (
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded text-xs font-medium',
                                task.priority === 'CRITICAL'
                                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                  : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                              )}
                            >
                              {task.priority === 'CRITICAL'
                                ? 'Crítica'
                                : 'Alta'}
                            </span>
                          )}
                          {task.category && task.category !== 'Geral' && (
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              {task.category}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div>
              <div className="mb-6">
                <Text variant="heading-3" className={colors.text.primary}>
                  Ações Rápidas
                </Text>
              </div>

              <div className="space-y-3">
                {quickActions.map((action) => {
                  const IconComponent = action.icon
                  return (
                    <button
                      key={action.id}
                      onClick={action.action}
                      className={cn(
                        'w-full p-4 rounded-lg border transition-colors duration-200 text-left',
                        colors.surface,
                        colors.border,
                        'hover:bg-neutral-800'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center',
                            'bg-neutral-800 border border-neutral-700'
                          )}
                        >
                          <IconComponent
                            className={cn('w-5 h-5', colors.text.secondary)}
                          />
                        </div>
                        <div>
                          <Text
                            variant="body-md"
                            className={colors.text.primary}
                          >
                            {action.title}
                          </Text>
                          <Text
                            variant="body-sm"
                            className={colors.text.secondary}
                          >
                            {action.description}
                          </Text>
                        </div>
                        <ArrowRightIcon
                          className={cn('w-4 h-4 ml-auto', colors.text.muted)}
                        />
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Footer Info */}
          <div className="mt-12 text-center">
            <Text variant="body-sm" className={colors.text.muted}>
              Conectado ao backend:{' '}
              {process.env['NEXT_PUBLIC_API_BASE_URL'] ||
                'http://localhost:4000'}
            </Text>
            <div className="flex items-center justify-center mt-2 space-x-4">
              <Text variant="body-sm" className={colors.text.muted}>
                Status: {isOnline ? 'Conectado' : 'Desconectado'}
              </Text>
              <Text variant="body-sm" className={colors.text.muted}>
                Usuário: {user?.email || 'N/A'}
              </Text>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
