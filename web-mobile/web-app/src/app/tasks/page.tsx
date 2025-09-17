'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  PlusIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ListBulletIcon,
  Squares2X2Icon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ChartBarIcon,
  CalendarDaysIcon,
  TagIcon,
  BoltIcon,
  StarIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline'
import {
  CheckCircleIcon as CheckCircleSolidIcon,
  StarIcon as StarSolidIcon,
} from '@heroicons/react/24/solid'

import { AppLayout } from '../../presentation/components/templates/AppLayout/AppLayout'
import { Button } from '../../presentation/components/atoms/Button/Button'
import { Text } from '../../presentation/components/atoms/Text/Text'
import { cn } from '../../presentation/utils/cn'

// Enhanced Types for Enterprise Task Management
type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'ON_HOLD'
type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
type ViewMode = 'list' | 'grid'
type FilterType = 'all' | 'active' | 'completed' | 'overdue' | 'today'
type SortType = 'priority' | 'dueDate' | 'created' | 'alphabetical'

interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  category: string
  dueDate?: Date
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
  tags: string[]
  estimatedMinutes?: number
  actualMinutes?: number
  isStarred: boolean
  isOverdue: boolean
  isDueToday: boolean
}

interface TaskFilters {
  search: string
  status: FilterType
  priority: TaskPriority[]
  categories: string[]
  tags: string[]
  dateRange: {
    start?: Date
    end?: Date
  }
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [filters, setFilters] = useState<TaskFilters>({
    search: '',
    status: 'all',
    priority: [],
    categories: [],
    tags: [],
    dateRange: {},
  })
  const [sortBy, setSortBy] = useState<SortType>('priority')
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set())
  const [showFilters, setShowFilters] = useState(false)
  const [loading, setLoading] = useState(false)

  // Mock data - will be replaced with real API calls
  useEffect(() => {
    setLoading(true)
    // Simulate API call
    setTimeout(() => {
      setTasks(mockTasks)
      setLoading(false)
    }, 1000)
  }, [])

  // Task statistics
  const stats = {
    total: tasks.length,
    completed: tasks.filter((t) => t.status === 'COMPLETED').length,
    active: tasks.filter(
      (t) => t.status === 'TODO' || t.status === 'IN_PROGRESS'
    ).length,
    overdue: tasks.filter((t) => t.isOverdue).length,
    dueToday: tasks.filter((t) => t.isDueToday).length,
  }

  // Filter and sort tasks
  const filteredTasks = tasks
    .filter((task) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        const matchesSearch =
          task.title.toLowerCase().includes(searchLower) ||
          task.description.toLowerCase().includes(searchLower) ||
          task.tags.some((tag) => tag.toLowerCase().includes(searchLower))
        if (!matchesSearch) return false
      }

      // Status filter
      switch (filters.status) {
        case 'active':
          return task.status === 'TODO' || task.status === 'IN_PROGRESS'
        case 'completed':
          return task.status === 'COMPLETED'
        case 'overdue':
          return task.isOverdue
        case 'today':
          return task.isDueToday
        default:
          return true
      }
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          const priorityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
          return priorityOrder[b.priority] - priorityOrder[a.priority]
        case 'dueDate':
          if (!a.dueDate && !b.dueDate) return 0
          if (!a.dueDate) return 1
          if (!b.dueDate) return -1
          return a.dueDate.getTime() - b.dueDate.getTime()
        case 'created':
          return b.createdAt.getTime() - a.createdAt.getTime()
        case 'alphabetical':
          return a.title.localeCompare(b.title)
        default:
          return 0
      }
    })

  // Event handlers
  const handleCreateTask = () => {
    // TODO: Open create task modal or navigate to create page
    console.log('Create new task')
  }

  const handleToggleComplete = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED',
              completedAt: task.status === 'COMPLETED' ? undefined : new Date(),
              updatedAt: new Date(),
            }
          : task
      )
    )
  }

  const handleToggleStar = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? { ...task, isStarred: !task.isStarred, updatedAt: new Date() }
          : task
      )
    )
  }

  const handleBulkComplete = () => {
    setTasks((prev) =>
      prev.map((task) =>
        selectedTasks.has(task.id)
          ? {
              ...task,
              status: 'COMPLETED' as TaskStatus,
              completedAt: new Date(),
              updatedAt: new Date(),
            }
          : task
      )
    )
    setSelectedTasks(new Set())
  }

  const handleBulkDelete = () => {
    setTasks((prev) => prev.filter((task) => !selectedTasks.has(task.id)))
    setSelectedTasks(new Set())
  }

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'CRITICAL':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'HIGH':
        return 'text-orange-600 bg-orange-50 border-orange-200'
      case 'MEDIUM':
        return 'text-blue-600 bg-blue-50 border-blue-200'
      case 'LOW':
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'COMPLETED':
        return 'text-green-600 bg-green-50'
      case 'IN_PROGRESS':
        return 'text-blue-600 bg-blue-50'
      case 'ON_HOLD':
        return 'text-yellow-600 bg-yellow-50'
      case 'CANCELLED':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50">
        {/* Header */}
        <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-200/50">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between mb-6">
              <div>
                <Text
                  variant="h1"
                  className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent"
                >
                  Minhas Tarefas
                </Text>
                <Text variant="body" className="text-gray-600 mt-1">
                  Gerencie suas tarefas com eficiência
                </Text>
              </div>

              <Button
                onClick={handleCreateTask}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
              >
                <PlusIcon className="w-5 h-5 mr-2" />
                Nova Tarefa
              </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <ListBulletIcon className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Total
                    </Text>
                    <Text
                      variant="h3"
                      className="text-xl font-bold text-gray-900"
                    >
                      {stats.total}
                    </Text>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-green-100">
                    <CheckCircleIcon className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Concluídas
                    </Text>
                    <Text
                      variant="h3"
                      className="text-xl font-bold text-gray-900"
                    >
                      {stats.completed}
                    </Text>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <ClockIcon className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Ativas
                    </Text>
                    <Text
                      variant="h3"
                      className="text-xl font-bold text-gray-900"
                    >
                      {stats.active}
                    </Text>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-red-100">
                    <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Atrasadas
                    </Text>
                    <Text
                      variant="h3"
                      className="text-xl font-bold text-gray-900"
                    >
                      {stats.overdue}
                    </Text>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-yellow-100">
                    <CalendarDaysIcon className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Hoje
                    </Text>
                    <Text
                      variant="h3"
                      className="text-xl font-bold text-gray-900"
                    >
                      {stats.dueToday}
                    </Text>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Controls */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-4 md:space-y-0">
              {/* Search and filters */}
              <div className="flex items-center space-x-4 flex-1">
                <div className="relative flex-1 max-w-md">
                  <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Buscar tarefas..."
                    value={filters.search}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        search: e.target.value,
                      }))
                    }
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <Button
                  variant={showFilters ? 'primary' : 'secondary'}
                  onClick={() => setShowFilters(!showFilters)}
                  className="px-4 py-2"
                >
                  <FunnelIcon className="w-5 h-5 mr-2" />
                  Filtros
                </Button>
              </div>

              {/* View controls */}
              <div className="flex items-center space-x-4">
                {/* Bulk actions */}
                {selectedTasks.size > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center space-x-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2"
                  >
                    <Text variant="body" className="text-blue-600 text-sm">
                      {selectedTasks.size} selecionada(s)
                    </Text>
                    <Button
                      onClick={handleBulkComplete}
                      variant="secondary"
                      size="sm"
                    >
                      <CheckCircleIcon className="w-4 h-4 mr-1" />
                      Concluir
                    </Button>
                    <Button
                      onClick={handleBulkDelete}
                      variant="secondary"
                      size="sm"
                      className="text-red-600 hover:bg-red-50"
                    >
                      Excluir
                    </Button>
                  </motion.div>
                )}

                {/* Sort */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortType)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="priority">Prioridade</option>
                  <option value="dueDate">Data de Vencimento</option>
                  <option value="created">Data de Criação</option>
                  <option value="alphabetical">Alfabética</option>
                </select>

                {/* View mode */}
                <div className="flex items-center bg-gray-100 rounded-lg p-1">
                  <Button
                    variant={viewMode === 'list' ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                    className="px-3 py-1"
                  >
                    <ListBulletIcon className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'grid' ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                    className="px-3 py-1"
                  >
                    <Squares2X2Icon className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Filter Panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Status filter */}
                    <div>
                      <Text
                        variant="body"
                        className="text-sm font-medium text-gray-700 mb-2"
                      >
                        Status
                      </Text>
                      <select
                        value={filters.status}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            status: e.target.value as FilterType,
                          }))
                        }
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="all">Todas</option>
                        <option value="active">Ativas</option>
                        <option value="completed">Concluídas</option>
                        <option value="overdue">Atrasadas</option>
                        <option value="today">Vence Hoje</option>
                      </select>
                    </div>

                    {/* Priority filter */}
                    <div>
                      <Text
                        variant="body"
                        className="text-sm font-medium text-gray-700 mb-2"
                      >
                        Prioridade
                      </Text>
                      <div className="space-y-2">
                        {(
                          [
                            'CRITICAL',
                            'HIGH',
                            'MEDIUM',
                            'LOW',
                          ] as TaskPriority[]
                        ).map((priority) => (
                          <label key={priority} className="flex items-center">
                            <input
                              type="checkbox"
                              checked={filters.priority.includes(priority)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setFilters((prev) => ({
                                    ...prev,
                                    priority: [...prev.priority, priority],
                                  }))
                                } else {
                                  setFilters((prev) => ({
                                    ...prev,
                                    priority: prev.priority.filter(
                                      (p) => p !== priority
                                    ),
                                  }))
                                }
                              }}
                              className="mr-2 rounded border-gray-300"
                            />
                            <span
                              className={cn(
                                'text-xs px-2 py-1 rounded-full border',
                                getPriorityColor(priority)
                              )}
                            >
                              {priority}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Task List */}
        <div className="px-6 py-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <ArrowPathIcon className="w-8 h-8 animate-spin text-blue-600" />
              <Text variant="body" className="ml-3 text-gray-600">
                Carregando tarefas...
              </Text>
            </div>
          ) : filteredTasks.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-12"
            >
              <CheckCircleIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <Text variant="h3" className="text-gray-600 mb-2">
                Nenhuma tarefa encontrada
              </Text>
              <Text variant="body" className="text-gray-500 mb-6">
                {filters.search || filters.status !== 'all'
                  ? 'Tente ajustar os filtros ou criar uma nova tarefa.'
                  : 'Comece criando sua primeira tarefa!'}
              </Text>
              <Button onClick={handleCreateTask} variant="primary">
                <PlusIcon className="w-5 h-5 mr-2" />
                Criar Primeira Tarefa
              </Button>
            </motion.div>
          ) : (
            <div
              className={cn(
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-3'
              )}
            >
              <AnimatePresence>
                {filteredTasks.map((task, index) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    viewMode={viewMode}
                    index={index}
                    isSelected={selectedTasks.has(task.id)}
                    onToggleSelect={(selected) => {
                      const newSelected = new Set(selectedTasks)
                      if (selected) {
                        newSelected.add(task.id)
                      } else {
                        newSelected.delete(task.id)
                      }
                      setSelectedTasks(newSelected)
                    }}
                    onToggleComplete={() => handleToggleComplete(task.id)}
                    onToggleStar={() => handleToggleStar(task.id)}
                    getPriorityColor={getPriorityColor}
                    getStatusColor={getStatusColor}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

// Task Card Component
interface TaskCardProps {
  task: Task
  viewMode: ViewMode
  index: number
  isSelected: boolean
  onToggleSelect: (selected: boolean) => void
  onToggleComplete: () => void
  onToggleStar: () => void
  getPriorityColor: (priority: TaskPriority) => string
  getStatusColor: (status: TaskStatus) => string
}

function TaskCard({
  task,
  viewMode,
  index,
  isSelected,
  onToggleSelect,
  onToggleComplete,
  onToggleStar,
  getPriorityColor,
  getStatusColor,
}: TaskCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ delay: index * 0.05 }}
      className={cn(
        'group bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200/50 hover:border-gray-300/50 hover:shadow-lg transition-all duration-200',
        isSelected && 'ring-2 ring-blue-500 border-blue-300',
        task.status === 'COMPLETED' && 'opacity-75',
        viewMode === 'grid' ? 'p-6' : 'p-4'
      )}
    >
      <div
        className={cn(
          'flex items-start',
          viewMode === 'grid' ? 'flex-col space-y-4' : 'space-x-4'
        )}
      >
        {/* Checkbox and status indicator */}
        <div
          className={cn(
            'flex items-center',
            viewMode === 'grid' ? 'self-start' : 'flex-shrink-0'
          )}
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onToggleSelect(e.target.checked)}
            className="mr-3 rounded border-gray-300"
          />

          <button
            onClick={onToggleComplete}
            className={cn(
              'w-6 h-6 rounded-full border-2 transition-all duration-200',
              task.status === 'COMPLETED'
                ? 'bg-green-500 border-green-500 text-white'
                : 'border-gray-300 hover:border-blue-500'
            )}
          >
            {task.status === 'COMPLETED' && (
              <CheckCircleSolidIcon className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div
            className={cn(
              'flex items-start justify-between',
              viewMode === 'grid' ? 'flex-col space-y-2' : 'mb-2'
            )}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <Text
                  variant="h4"
                  className={cn(
                    'font-semibold truncate',
                    task.status === 'COMPLETED'
                      ? 'line-through text-gray-500'
                      : 'text-gray-900'
                  )}
                >
                  {task.title}
                </Text>
                {task.isStarred && (
                  <StarSolidIcon className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                )}
              </div>

              {task.description && (
                <Text
                  variant="body"
                  className={cn(
                    'text-sm line-clamp-2',
                    task.status === 'COMPLETED'
                      ? 'text-gray-400'
                      : 'text-gray-600'
                  )}
                >
                  {task.description}
                </Text>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={onToggleStar}
                className={cn(
                  'p-1 rounded-full transition-colors',
                  task.isStarred
                    ? 'text-yellow-500'
                    : 'text-gray-400 hover:text-yellow-500'
                )}
              >
                {task.isStarred ? (
                  <StarSolidIcon className="w-4 h-4" />
                ) : (
                  <StarIcon className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Meta information */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {/* Priority */}
            <span
              className={cn(
                'text-xs px-2 py-1 rounded-full border font-medium',
                getPriorityColor(task.priority)
              )}
            >
              {task.priority}
            </span>

            {/* Status */}
            <span
              className={cn(
                'text-xs px-2 py-1 rounded-full font-medium',
                getStatusColor(task.status)
              )}
            >
              {task.status === 'TODO'
                ? 'A FAZER'
                : task.status.replace('_', ' ')}
            </span>

            {/* Category */}
            <span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              {task.category}
            </span>

            {/* Due date */}
            {task.dueDate && (
              <div
                className={cn(
                  'flex items-center text-xs px-2 py-1 rounded-full',
                  task.isOverdue
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : task.isDueToday
                      ? 'bg-yellow-50 text-yellow-600 border border-yellow-200'
                      : 'bg-gray-50 text-gray-600 border border-gray-200'
                )}
              >
                <CalendarDaysIcon className="w-3 h-3 mr-1" />
                {task.dueDate.toLocaleDateString('pt-BR')}
              </div>
            )}

            {/* Tags */}
            {task.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-1 rounded-full bg-purple-50 text-purple-600 border border-purple-200"
              >
                #{tag}
              </span>
            ))}
            {task.tags.length > 2 && (
              <span className="text-xs text-gray-500">
                +{task.tags.length - 2} tags
              </span>
            )}
          </div>

          {/* Progress and time tracking */}
          {(task.estimatedMinutes || task.actualMinutes) && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <div className="flex items-center justify-between text-xs text-gray-500">
                {task.estimatedMinutes && (
                  <span>Estimado: {task.estimatedMinutes}min</span>
                )}
                {task.actualMinutes && (
                  <span>Realizado: {task.actualMinutes}min</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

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
    dueDate: new Date(Date.now() + 86400000), // Tomorrow
    createdAt: new Date(Date.now() - 172800000), // 2 days ago
    updatedAt: new Date(),
    tags: ['backend', 'segurança', 'api'],
    estimatedMinutes: 240,
    actualMinutes: 120,
    isStarred: true,
    isOverdue: false,
    isDueToday: false,
  },
  {
    id: '2',
    title: 'Revisar código do módulo de usuários',
    description: 'Code review detalhado do módulo de gerenciamento de usuários',
    status: 'TODO',
    priority: 'MEDIUM',
    category: 'Code Review',
    dueDate: new Date(), // Today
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
    createdAt: new Date(Date.now() - 259200000), // 3 days ago
    updatedAt: new Date(Date.now() - 86400000),
    completedAt: new Date(Date.now() - 86400000),
    tags: ['docs', 'swagger'],
    estimatedMinutes: 90,
    actualMinutes: 85,
    isStarred: false,
    isOverdue: false,
    isDueToday: false,
  },
  {
    id: '4',
    title: 'Corrigir bug no sistema de notificações',
    description:
      'Usuários não estão recebendo notificações push em dispositivos iOS',
    status: 'TODO',
    priority: 'CRITICAL',
    category: 'Bug Fix',
    dueDate: new Date(Date.now() - 86400000), // Yesterday (overdue)
    createdAt: new Date(Date.now() - 172800000),
    updatedAt: new Date(),
    tags: ['bug', 'ios', 'notificações'],
    estimatedMinutes: 180,
    isStarred: true,
    isOverdue: true,
    isDueToday: false,
  },
]
