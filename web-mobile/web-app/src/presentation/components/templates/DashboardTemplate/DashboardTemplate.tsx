'use client'

import React, { useState, useEffect } from 'react'
import { cn } from '../../../utils/cn'
import { motion } from 'framer-motion'
import {
  ChartBarIcon,
  CurrencyDollarIcon,
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
  BellIcon,
  SparklesIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ArrowTopRightOnSquareIcon,
  EyeIcon,
  PlusIcon,
} from '@heroicons/react/24/outline'

export interface DashboardStats {
  id: string
  title: string
  value: string | number
  change?: {
    value: number
    type: 'increase' | 'decrease'
    period: string
  }
  icon: React.ComponentType<{ className?: string }>
  color: 'brand' | 'emerald' | 'amber' | 'rose' | 'purple' | 'blue'
  trend?: number[]
}

export interface DashboardWidget {
  id: string
  title: string
  subtitle?: string
  content: React.ReactNode
  size: 'small' | 'medium' | 'large'
  priority: number
}

export interface DashboardTemplateProps {
  /** Page title */
  title: string
  /** Page subtitle */
  subtitle?: string
  /** Dashboard statistics */
  stats: DashboardStats[]
  /** Dashboard widgets */
  widgets: DashboardWidget[]
  /** Whether data is loading */
  isLoading?: boolean
  /** Additional CSS classes */
  className?: string
  /** Current user name */
  userName?: string
  /** Quick actions */
  quickActions?: Array<{
    id: string
    label: string
    icon: React.ComponentType<{ className?: string }>
    onClick: () => void
  }>
}

/**
 * DashboardTemplate component - Premium dashboard with modern design
 *
 * Features:
 * - Beautiful glass morphism cards with floating effects
 * - Advanced statistics with trend indicators
 * - Smooth animations and micro-interactions
 * - Responsive grid system
 * - Loading states with skeleton placeholders
 * - Interactive widgets with hover effects
 * - Premium color schemes and gradients
 * - Accessibility compliant
 * - Mobile-optimized layout
 *
 * @example
 * ```tsx
 * <DashboardTemplate
 *   title="Dashboard"
 *   subtitle="Visão geral das suas atividades"
 *   stats={dashboardStats}
 *   widgets={dashboardWidgets}
 *   userName="João Silva"
 * />
 * ```
 */
export const DashboardTemplate: React.FC<DashboardTemplateProps> = ({
  subtitle,
  stats,
  widgets,
  isLoading = false,
  className,
  userName,
  quickActions = [],
}) => {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [greeting, setGreeting] = useState('')
  const [mounted, setMounted] = useState(false) // Fix hydration error

  // Update time and greeting
  useEffect(() => {
    setMounted(true) // Mark as mounted to avoid hydration errors

    const updateTime = () => {
      const now = new Date()
      setCurrentTime(now)

      const hour = now.getHours()
      if (hour < 12) {
        setGreeting('Bom dia')
      } else if (hour < 18) {
        setGreeting('Boa tarde')
      } else {
        setGreeting('Boa noite')
      }
    }

    updateTime()
    const timer = setInterval(updateTime, 60000)
    return () => clearInterval(timer)
  }, [])

  const getStatColor = (color: DashboardStats['color']) => {
    switch (color) {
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
        return 'from-gray-500 to-gray-600'
    }
  }

  const renderStatCard = (stat: DashboardStats, index: number) => (
    <motion.div
      key={stat.id}
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{
        y: -4,
        scale: 1.02,
      }}
      transition={{
        duration: 0.4,
        delay: index * 0.1,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group relative"
    >
      {/* Background glow effect */}
      <motion.div
        className={cn(
          'absolute -inset-0.5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm',
          'bg-gradient-to-r',
          getStatColor(stat.color)
        )}
        animate={{
          scale: [1, 1.02, 1],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <div className="relative card-premium p-6 h-full">
        {/* Icon */}
        <div className="flex items-center justify-between mb-4">
          <div
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center',
              'bg-gradient-to-br shadow-medium',
              getStatColor(stat.color)
            )}
          >
            <stat.icon className="h-6 w-6 text-white" />
          </div>

          {/* Change indicator */}
          {stat.change && (
            <div
              className={cn(
                'flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-semibold',
                stat.change.type === 'increase'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-red-100 text-red-700'
              )}
            >
              {stat.change.type === 'increase' ? (
                <ArrowTrendingUpIcon className="h-3 w-3" />
              ) : (
                <ArrowTrendingDownIcon className="h-3 w-3" />
              )}
              <span>{Math.abs(stat.change.value)}%</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">
            {stat.title}
          </h3>
          <p className="text-2xl font-bold text-gray-900 mb-2">
            {typeof stat.value === 'number'
              ? stat.value.toLocaleString()
              : stat.value}
          </p>
          {stat.change && (
            <p className="text-xs text-gray-500">{stat.change.period}</p>
          )}
        </div>

        {/* Mini trend chart */}
        {stat.trend && (
          <div className="mt-4">
            <div className="flex items-end space-x-0.5 h-8">
              {stat.trend.map((value, i) => (
                <motion.div
                  key={i}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: value / 100 }}
                  transition={{ delay: 0.1 * i, duration: 0.3 }}
                  className={cn(
                    'w-1 rounded-full opacity-60',
                    'bg-gradient-to-t',
                    getStatColor(stat.color)
                  )}
                  style={{ height: `${value}%` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )

  const renderWidget = (widget: DashboardWidget, index: number) => (
    <motion.div
      key={widget.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: (index + stats.length) * 0.1,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn(
        'card-premium h-full',
        widget.size === 'small' && 'col-span-1',
        widget.size === 'medium' && 'col-span-1 md:col-span-2',
        widget.size === 'large' && 'col-span-1 md:col-span-2 lg:col-span-3'
      )}
    >
      <div className="p-6 h-full flex flex-col">
        {/* Widget header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {widget.title}
            </h3>
            {widget.subtitle && (
              <p className="text-sm text-gray-600 mt-1">{widget.subtitle}</p>
            )}
          </div>
          <button className="p-2 rounded-lg hover:bg-gray-100/80 transition-colors duration-200">
            <ArrowTopRightOnSquareIcon className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Widget content */}
        <div className="flex-1">{widget.content}</div>
      </div>
    </motion.div>
  )

  const renderSkeletonStat = (index: number) => (
    <div key={`skeleton-stat-${index}`} className="card-premium p-6">
      <div className="animate-pulse">
        <div className="w-12 h-12 bg-gray-200 rounded-xl mb-4" />
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
        <div className="h-6 bg-gray-200 rounded w-1/2 mb-2" />
        <div className="h-3 bg-gray-200 rounded w-2/3" />
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <div
        className={cn(
          'min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100',
          className
        )}
      >
        <div className="page-container py-8">
          {/* Header skeleton */}
          <div className="mb-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/4" />
            </div>
          </div>

          {/* Stats skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {Array.from({ length: 4 }).map((_, index) =>
              renderSkeletonStat(index)
            )}
          </div>

          {/* Widgets skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={`skeleton-widget-${index}`}
                className="card-premium p-6"
              >
                <div className="animate-pulse">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-4" />
                  <div className="h-32 bg-gray-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100',
        className
      )}
    >
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-brand-100/20 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-emerald-100/20 to-transparent rounded-full blur-3xl" />
      </div>

      <div className="relative page-container py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <motion.h1
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.5 }}
                className="text-3xl font-bold gradient-text mb-2"
              >
                {greeting}, {userName || 'Usuário'}! 👋
              </motion.h1>
              <motion.p
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="text-gray-600"
              >
                {subtitle || `Aqui está um resumo das suas atividades de hoje.`}
              </motion.p>
            </div>

            <motion.div
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="text-right"
            >
              <p className="text-sm text-gray-500">
                {mounted
                  ? currentTime.toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : '...'}
              </p>
              <p className="text-lg font-semibold text-gray-900">
                {mounted
                  ? currentTime.toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '--:--'}
              </p>
            </motion.div>
          </div>
        </motion.div>

        {/* Quick Actions */}
        {quickActions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="mb-8"
          >
            <div className="flex items-center space-x-3 overflow-x-auto pb-2">
              {quickActions.map((action, index) => (
                <motion.button
                  key={action.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ delay: 0.1 * index, duration: 0.3 }}
                  onClick={action.onClick}
                  className="flex items-center space-x-2 px-4 py-2 bg-white/80 backdrop-blur-sm border border-white/20 rounded-xl shadow-soft hover:shadow-medium transition-all duration-200 whitespace-nowrap"
                >
                  <action.icon className="h-4 w-4 text-brand-500" />
                  <span className="text-sm font-medium text-gray-700">
                    {action.label}
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Statistics cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {stats.map((stat, index) => renderStatCard(stat, index))}
        </motion.div>

        {/* Widgets grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {widgets
            .sort((a, b) => a.priority - b.priority)
            .map((widget, index) => renderWidget(widget, index))}
        </motion.div>
      </div>
    </div>
  )
}

DashboardTemplate.displayName = 'DashboardTemplate'
