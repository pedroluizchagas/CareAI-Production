import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircleIcon,
  StarIcon,
  CalendarDaysIcon,
  ClockIcon,
  TagIcon,
  EllipsisHorizontalIcon,
  PencilIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  EyeIcon,
  PlayIcon,
  PauseIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import {
  CheckCircleIcon as CheckCircleSolidIcon,
  StarIcon as StarSolidIcon,
  ExclamationTriangleIcon as ExclamationTriangleSolidIcon,
} from '@heroicons/react/24/solid'

import { Text } from '../../atoms/Text/Text'

import { cn } from '../../../utils/cn'

// Types
export type TaskStatus =
  | 'TODO'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'ON_HOLD'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type ViewMode = 'list' | 'grid' | 'compact'

export interface Task {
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
  notes?: string
  progress?: number
}

export interface TaskCardProps {
  task: Task
  viewMode?: ViewMode
  isSelected?: boolean
  showActions?: boolean
  showProgress?: boolean
  showTags?: boolean
  maxTags?: number
  onToggleSelect?: (selected: boolean) => void
  onToggleComplete?: () => void
  onToggleStar?: () => void
  onView?: () => void
  onEdit?: () => void
  onDelete?: () => void
  onDuplicate?: () => void
  onStart?: () => void
  onPause?: () => void
  onCancel?: () => void
  className?: string
}

/**
 * TaskCard Component
 *
 * Enterprise-grade task card component with multiple view modes.
 * Supports comprehensive task management operations and responsive design.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  viewMode = 'list',
  isSelected = false,
  showActions = true,
  showProgress = true,
  showTags = true,
  maxTags = 3,
  onToggleSelect,
  onToggleComplete,
  onToggleStar,
  onView,
  onEdit,
  onDelete,
  onDuplicate,
  onStart,
  onPause,
  onCancel,
  className,
}) => {
  const [showMenu, setShowMenu] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  // Computed properties
  const isCompleted = task.status === 'COMPLETED'
  const isInProgress = task.status === 'IN_PROGRESS'

  const isCancelled = task.status === 'CANCELLED'

  // Style helpers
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
        return 'text-green-600 bg-green-50 border-green-200'
      case 'IN_PROGRESS':
        return 'text-blue-600 bg-blue-50 border-blue-200'
      case 'ON_HOLD':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'CANCELLED':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getPriorityIcon = () => {
    if (task.priority === 'CRITICAL') {
      return <ExclamationTriangleSolidIcon className="w-4 h-4 text-red-500" />
    }
    return null
  }

  const getStatusDisplay = (status: TaskStatus) => {
    switch (status) {
      case 'TODO':
        return 'A Fazer'
      case 'IN_PROGRESS':
        return 'Em Andamento'
      case 'COMPLETED':
        return 'Concluída'
      case 'ON_HOLD':
        return 'Em Pausa'
      case 'CANCELLED':
        return 'Cancelada'
    }
  }

  const formatDueDate = (date: Date) => {
    const now = new Date()
    const diffDays = Math.ceil(
      (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )

    if (diffDays === 0) return 'Hoje'
    if (diffDays === 1) return 'Amanhã'
    if (diffDays === -1) return 'Ontem'
    if (diffDays < -1) return `${Math.abs(diffDays)} dias atrás`
    if (diffDays > 1) return `Em ${diffDays} dias`

    return date.toLocaleDateString('pt-BR')
  }

  const calculateProgress = () => {
    if (task.progress !== undefined) return task.progress
    if (isCompleted) return 100
    if (isInProgress) return 50
    return 0
  }

  // Event handlers
  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation()
    onToggleSelect?.(e.target.checked)
  }

  const handleCompleteToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    onToggleComplete?.()
  }

  const handleStarToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    onToggleStar?.()
  }

  const handleMenuAction = (action: () => void) => {
    action()
    setShowMenu(false)
  }

  // Render methods
  const renderCheckbox = () => {
    if (!onToggleSelect) return null

    return (
      <input
        type="checkbox"
        checked={isSelected}
        onChange={handleCheckboxChange}
        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 focus:ring-offset-0"
      />
    )
  }

  const renderCompleteButton = () => {
    if (!onToggleComplete) return null

    return (
      <button
        onClick={handleCompleteToggle}
        className={cn(
          'w-6 h-6 rounded-full border-2 transition-all duration-200 flex items-center justify-center',
          isCompleted
            ? 'bg-green-500 border-green-500 text-white hover:bg-green-600'
            : 'border-gray-300 hover:border-green-500 hover:bg-green-50'
        )}
        title={isCompleted ? 'Marcar como pendente' : 'Marcar como concluída'}
      >
        {isCompleted && <CheckCircleSolidIcon className="w-6 h-6" />}
      </button>
    )
  }

  const renderStarButton = () => {
    if (!onToggleStar) return null

    return (
      <button
        onClick={handleStarToggle}
        className={cn(
          'p-1 rounded transition-colors',
          task.isStarred
            ? 'text-yellow-500 hover:text-yellow-600'
            : 'text-gray-400 hover:text-yellow-500'
        )}
        title={task.isStarred ? 'Remover destaque' : 'Destacar tarefa'}
      >
        {task.isStarred ? (
          <StarSolidIcon className="w-5 h-5" />
        ) : (
          <StarIcon className="w-5 h-5" />
        )}
      </button>
    )
  }

  const renderActionsMenu = () => {
    if (!showActions) return null

    return (
      <div className="relative">
        <button
          onClick={(e) => {
            e.stopPropagation()
            setShowMenu(!showMenu)
          }}
          className={cn(
            'p-2 rounded-lg transition-colors',
            showMenu
              ? 'bg-gray-100 text-gray-700'
              : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
          )}
        >
          <EllipsisHorizontalIcon className="w-5 h-5" />
        </button>

        {showMenu && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowMenu(false)}
            />

            {/* Menu */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20"
            >
              {onView && (
                <button
                  onClick={() => handleMenuAction(onView)}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                >
                  <EyeIcon className="w-4 h-4 mr-3" />
                  Ver Detalhes
                </button>
              )}

              {onEdit && (
                <button
                  onClick={() => handleMenuAction(onEdit)}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                >
                  <PencilIcon className="w-4 h-4 mr-3" />
                  Editar
                </button>
              )}

              {onDuplicate && (
                <button
                  onClick={() => handleMenuAction(onDuplicate)}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                >
                  <DocumentDuplicateIcon className="w-4 h-4 mr-3" />
                  Duplicar
                </button>
              )}

              {!isCompleted && !isCancelled && (
                <>
                  <div className="border-t border-gray-100 my-1" />

                  {!isInProgress && onStart && (
                    <button
                      onClick={() => handleMenuAction(onStart)}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <PlayIcon className="w-4 h-4 mr-3" />
                      Iniciar
                    </button>
                  )}

                  {isInProgress && onPause && (
                    <button
                      onClick={() => handleMenuAction(onPause)}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <PauseIcon className="w-4 h-4 mr-3" />
                      Pausar
                    </button>
                  )}

                  {onCancel && (
                    <button
                      onClick={() => handleMenuAction(onCancel)}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center"
                    >
                      <XMarkIcon className="w-4 h-4 mr-3" />
                      Cancelar
                    </button>
                  )}
                </>
              )}

              {onDelete && (
                <>
                  <div className="border-t border-gray-100 my-1" />
                  <button
                    onClick={() => handleMenuAction(onDelete)}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center"
                  >
                    <TrashIcon className="w-4 h-4 mr-3" />
                    Excluir
                  </button>
                </>
              )}
            </motion.div>
          </>
        )}
      </div>
    )
  }

  const renderPriority = () => (
    <div className="flex items-center space-x-1">
      {getPriorityIcon()}
      <span
        className={cn(
          'text-xs px-2 py-1 rounded-full border font-medium',
          getPriorityColor(task.priority)
        )}
      >
        {task.priority === 'LOW'
          ? 'Baixa'
          : task.priority === 'MEDIUM'
            ? 'Média'
            : task.priority === 'HIGH'
              ? 'Alta'
              : 'Crítica'}
      </span>
    </div>
  )

  const renderStatus = () => (
    <span
      className={cn(
        'text-xs px-2 py-1 rounded-full border font-medium',
        getStatusColor(task.status)
      )}
    >
      {getStatusDisplay(task.status)}
    </span>
  )

  const renderDueDate = () => {
    if (!task.dueDate) return null

    return (
      <div
        className={cn(
          'flex items-center text-xs px-2 py-1 rounded-full border',
          task.isOverdue
            ? 'bg-red-50 text-red-600 border-red-200'
            : task.isDueToday
              ? 'bg-yellow-50 text-yellow-600 border-yellow-200'
              : 'bg-gray-50 text-gray-600 border-gray-200'
        )}
      >
        <CalendarDaysIcon className="w-3 h-3 mr-1" />
        {formatDueDate(task.dueDate)}
      </div>
    )
  }

  const renderTags = () => {
    if (!showTags || task.tags.length === 0) return null

    const visibleTags = task.tags.slice(0, maxTags)
    const remainingCount = task.tags.length - maxTags

    return (
      <div className="flex items-center space-x-1">
        {visibleTags.map((tag, index) => (
          <span
            key={index}
            className="text-xs px-2 py-1 rounded-full bg-purple-50 text-purple-600 border border-purple-200"
          >
            #{tag}
          </span>
        ))}
        {remainingCount > 0 && (
          <span className="text-xs text-gray-500">+{remainingCount}</span>
        )}
      </div>
    )
  }

  const renderProgress = () => {
    if (!showProgress || isCompleted) return null

    const progress = calculateProgress()

    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>Progresso</span>
          <span>{progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={cn(
              'h-2 rounded-full transition-all duration-300',
              progress > 75
                ? 'bg-green-500'
                : progress > 50
                  ? 'bg-blue-500'
                  : progress > 25
                    ? 'bg-yellow-500'
                    : 'bg-gray-400'
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    )
  }

  const renderTimeInfo = () => {
    if (!task.estimatedMinutes && !task.actualMinutes) return null

    return (
      <div className="flex items-center space-x-3 text-xs text-gray-500">
        {task.estimatedMinutes && (
          <div className="flex items-center">
            <ClockIcon className="w-3 h-3 mr-1" />
            <span>
              Est: {Math.floor(task.estimatedMinutes / 60)}h{' '}
              {task.estimatedMinutes % 60}min
            </span>
          </div>
        )}
        {task.actualMinutes && (
          <div className="flex items-center">
            <span>
              Real: {Math.floor(task.actualMinutes / 60)}h{' '}
              {task.actualMinutes % 60}min
            </span>
          </div>
        )}
      </div>
    )
  }

  // Main render
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ y: -2 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      onClick={onView}
      className={cn(
        'group bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200/50 transition-all duration-200 cursor-pointer',
        'hover:border-gray-300/50 hover:shadow-lg',
        isSelected && 'ring-2 ring-blue-500 border-blue-300',
        (isCompleted || isCancelled) && 'opacity-75',
        viewMode === 'compact' ? 'p-3' : viewMode === 'grid' ? 'p-6' : 'p-4',
        className
      )}
    >
      <div
        className={cn(
          'flex',
          viewMode === 'grid' ? 'flex-col space-y-4' : 'items-start space-x-4'
        )}
      >
        {/* Left section - Checkbox and complete button */}
        <div
          className={cn(
            'flex items-center space-x-3',
            viewMode === 'grid' ? 'self-start' : 'flex-shrink-0'
          )}
        >
          {renderCheckbox()}
          {renderCompleteButton()}
        </div>

        {/* Content section */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <Text
                  variant="heading-4"
                  className={cn(
                    'font-semibold truncate',
                    viewMode === 'compact' ? 'text-sm' : 'text-base',
                    isCompleted || isCancelled
                      ? 'line-through text-gray-500'
                      : 'text-gray-900'
                  )}
                >
                  {task.title}
                </Text>
                {renderStarButton()}
              </div>

              {task.description && viewMode !== 'compact' && (
                <Text
                  variant="body-md"
                  className={cn(
                    'text-sm line-clamp-2',
                    isCompleted || isCancelled
                      ? 'text-gray-400'
                      : 'text-gray-600'
                  )}
                >
                  {task.description}
                </Text>
              )}
            </div>

            {/* Actions menu */}
            <div
              className={cn(
                'transition-opacity',
                isHovered || showMenu ? 'opacity-100' : 'opacity-0'
              )}
            >
              {renderActionsMenu()}
            </div>
          </div>

          {/* Meta information */}
          <div className="flex flex-wrap items-center gap-2">
            {renderPriority()}
            {renderStatus()}
            <span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              {task.category}
            </span>
            {renderDueDate()}
          </div>

          {/* Tags */}
          {renderTags()}

          {/* Progress */}
          {renderProgress()}

          {/* Time information */}
          {renderTimeInfo()}
        </div>
      </div>
    </motion.div>
  )
}
