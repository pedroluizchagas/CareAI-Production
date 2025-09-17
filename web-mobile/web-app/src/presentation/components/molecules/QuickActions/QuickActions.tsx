'use client'

import React, { useState } from 'react'
import { cn } from '../../../utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
  PencilSquareIcon,
  BanknotesIcon,
  ChartBarIcon,
  CogIcon,
  UserIcon,
  BellIcon,
  SparklesIcon,
  PlusIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline'

export interface QuickAction {
  /** Unique identifier */
  id: string
  /** Display label */
  label: string
  /** Action value/command */
  value: string
  /** Description text */
  description?: string
  /** Icon name */
  icon?: string
  /** Custom icon component */
  iconComponent?: React.ComponentType<{ className?: string }>
  /** Action category */
  category?:
    | 'tasks'
    | 'calendar'
    | 'notes'
    | 'finance'
    | 'analytics'
    | 'settings'
  /** Whether action is premium */
  isPremium?: boolean
  /** Whether action is popular */
  isPopular?: boolean
  /** Custom styling */
  color?: 'brand' | 'emerald' | 'amber' | 'rose' | 'purple' | 'blue'
}

export interface QuickActionsProps {
  /** Available quick actions */
  actions: QuickAction[]
  /** Action click handler */
  onActionClick: (action: QuickAction) => void
  /** Show categories */
  showCategories?: boolean
  /** Maximum actions to show */
  maxActions?: number
  /** Layout variant */
  variant?: 'grid' | 'carousel' | 'list'
  /** Additional CSS classes */
  className?: string
  /** Whether to show the "add custom" button */
  showAddCustom?: boolean
  /** Add custom action handler */
  onAddCustom?: () => void
  /** Loading state */
  isLoading?: boolean
}

/**
 * QuickActions component - Premium quick actions with advanced visual design
 *
 * Features:
 * - Beautiful card-based design with glass morphism
 * - Smooth animations and hover effects
 * - Category-based organization with color coding
 * - Premium badges and popularity indicators
 * - Responsive grid layout with touch optimization
 * - Loading states with skeleton placeholders
 * - Custom action creation
 * - Accessibility compliant
 *
 * @example
 * ```tsx
 * <QuickActions
 *   actions={quickActions}
 *   onActionClick={handleActionClick}
 *   variant="grid"
 *   showCategories
 * />
 * ```
 */
export const QuickActions: React.FC<QuickActionsProps> = ({
  actions,
  onActionClick,

  maxActions,
  variant = 'grid',
  className,
  showAddCustom = false,
  onAddCustom,
  isLoading = false,
}) => {
  const [hoveredAction, setHoveredAction] = useState<string | null>(null)

  const displayActions = maxActions ? actions.slice(0, maxActions) : actions

  const getCategoryIcon = (category: QuickAction['category']) => {
    switch (category) {
      case 'tasks':
        return ClipboardDocumentListIcon
      case 'calendar':
        return CalendarDaysIcon
      case 'notes':
        return PencilSquareIcon
      case 'finance':
        return BanknotesIcon
      case 'analytics':
        return ChartBarIcon
      case 'settings':
        return CogIcon
      default:
        return SparklesIcon
    }
  }

  const getCategoryColor = (category: QuickAction['category']) => {
    switch (category) {
      case 'tasks':
        return 'from-blue-500 to-blue-600'
      case 'calendar':
        return 'from-emerald-500 to-emerald-600'
      case 'notes':
        return 'from-amber-500 to-amber-600'
      case 'finance':
        return 'from-rose-500 to-rose-600'
      case 'analytics':
        return 'from-purple-500 to-purple-600'
      case 'settings':
        return 'from-gray-500 to-gray-600'
      default:
        return 'from-brand-500 to-brand-600'
    }
  }

  const getActionColor = (action: QuickAction) => {
    if (action.color) {
      switch (action.color) {
        case 'brand':
          return 'from-brand-500 to-brand-600'
        case 'emerald':
          return 'from-emerald-500 to-emerald-600'
        case 'amber':
          return 'from-amber-500 to-amber-600'
        case 'rose':
          return 'from-rose-500 to-rose-600'
        case 'purple':
          return 'from-purple-500 to-purple-600'
        case 'blue':
          return 'from-blue-500 to-blue-600'
        default:
          return 'from-brand-500 to-brand-600'
      }
    }
    return getCategoryColor(action.category)
  }

  const renderActionCard = (action: QuickAction, index: number) => {
    const IconComponent =
      action.iconComponent || getCategoryIcon(action.category)
    const isHovered = hoveredAction === action.id

    return (
      <motion.button
        key={action.id}
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={{
          scale: 1.02,
          y: -2,
        }}
        whileTap={{ scale: 0.98 }}
        transition={{
          duration: 0.3,
          delay: index * 0.05,
          ease: [0.16, 1, 0.3, 1],
        }}
        onClick={() => onActionClick(action)}
        onMouseEnter={() => setHoveredAction(action.id)}
        onMouseLeave={() => setHoveredAction(null)}
        className={cn(
          'group relative p-4 rounded-2xl transition-all duration-300',
          'bg-white/80 backdrop-blur-xl border border-white/20 shadow-soft',
          'hover:shadow-medium hover:border-white/30',
          'focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:ring-offset-2',
          'text-left w-full touch-target'
        )}
        aria-label={`${action.label}: ${action.description}`}
      >
        {/* Background gradient on hover */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 0.05 : 0 }}
          transition={{ duration: 0.2 }}
          className={cn(
            'absolute inset-0 rounded-2xl bg-gradient-to-br',
            getActionColor(action)
          )}
        />

        {/* Premium/Popular badges */}
        <div className="absolute top-2 right-2 flex space-x-1">
          <AnimatePresence>
            {action.isPremium && (
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, rotate: 180 }}
                transition={{ duration: 0.3 }}
                className="px-2 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-white text-xs font-semibold shadow-glow-sm"
              >
                PRO
              </motion.div>
            )}
            {action.isPopular && (
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, rotate: 180 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="px-2 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 text-white text-xs font-semibold shadow-glow-sm"
              >
                ⭐ Popular
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Icon */}
        <motion.div
          animate={{
            scale: isHovered ? 1.1 : 1,
            rotate: isHovered ? 5 : 0,
          }}
          transition={{ duration: 0.2 }}
          className="relative mb-3"
        >
          <div
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center',
              'bg-gradient-to-br shadow-medium',
              getActionColor(action),
              'group-hover:shadow-glow transition-all duration-300'
            )}
          >
            <IconComponent className="h-6 w-6 text-white" />
          </div>
        </motion.div>

        {/* Content */}
        <div className="relative">
          <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-gray-800 transition-colors duration-200">
            {action.label}
          </h3>
          {action.description && (
            <p className="text-sm text-gray-600 group-hover:text-gray-700 transition-colors duration-200">
              {action.description}
            </p>
          )}
        </div>

        {/* Hover effect shimmer */}
        <motion.div
          initial={{ x: '-100%', opacity: 0 }}
          animate={{
            x: isHovered ? '100%' : '-100%',
            opacity: isHovered ? 0.3 : 0,
          }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent pointer-events-none"
        />
      </motion.button>
    )
  }

  const renderAddCustomCard = () => {
    if (!showAddCustom || !onAddCustom) return null

    return (
      <motion.button
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={{
          scale: 1.02,
          y: -2,
        }}
        whileTap={{ scale: 0.98 }}
        transition={{
          duration: 0.3,
          delay: displayActions.length * 0.05,
          ease: [0.16, 1, 0.3, 1],
        }}
        onClick={onAddCustom}
        className={cn(
          'group relative p-4 rounded-2xl transition-all duration-300',
          'bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-dashed border-gray-300',
          'hover:border-brand-400 hover:from-brand-50 hover:to-brand-100',
          'focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:ring-offset-2',
          'text-left w-full touch-target'
        )}
        aria-label="Adicionar ação personalizada"
      >
        {/* Icon */}
        <div className="mb-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gray-200 group-hover:bg-brand-200 transition-colors duration-300">
            <PlusIcon className="h-6 w-6 text-gray-500 group-hover:text-brand-600" />
          </div>
        </div>

        {/* Content */}
        <div>
          <h3 className="font-semibold text-gray-700 mb-1 group-hover:text-brand-800 transition-colors duration-200">
            Criar Ação
          </h3>
          <p className="text-sm text-gray-500 group-hover:text-brand-600 transition-colors duration-200">
            Adicione uma ação personalizada
          </p>
        </div>
      </motion.button>
    )
  }

  const renderSkeletonCard = (index: number) => (
    <div
      key={`skeleton-${index}`}
      className="p-4 rounded-2xl bg-white/50 backdrop-blur-sm border border-white/20"
    >
      <div className="animate-pulse">
        <div className="w-12 h-12 bg-gray-200 rounded-xl mb-3" />
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
        <div className="h-3 bg-gray-200 rounded w-full" />
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, index) =>
            renderSkeletonCard(index)
          )}
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn('space-y-6', className)}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h2 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <RocketLaunchIcon className="h-5 w-5 text-brand-500" />
            <span>Ações Rápidas</span>
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Execute comandos frequentes com um clique
          </p>
        </motion.div>
      </div>

      {/* Actions grid */}
      <div
        className={cn(
          'grid gap-4',
          variant === 'grid' && 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
          variant === 'list' && 'grid-cols-1',
          variant === 'carousel' && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
        )}
      >
        {displayActions.map((action, index) => renderActionCard(action, index))}
        {renderAddCustomCard()}
      </div>

      {/* Show more indicator */}
      {maxActions && actions.length > maxActions && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center"
        >
          <span className="text-sm text-gray-500">
            +{actions.length - maxActions} ações disponíveis
          </span>
        </motion.div>
      )}
    </motion.div>
  )
}

QuickActions.displayName = 'QuickActions'
