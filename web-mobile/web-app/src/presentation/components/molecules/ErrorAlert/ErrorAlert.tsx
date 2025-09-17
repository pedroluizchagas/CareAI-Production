'use client'

import React from 'react'
import { cn } from '../../../utils/cn'
import { Text } from '../../atoms/Text/Text'
import { Button } from '../../atoms/Button/Button'

export interface ErrorAlertProps {
  /** Error message */
  message: string
  /** Error title */
  title?: string
  /** Alert variant */
  variant?: 'error' | 'warning' | 'info'
  /** Whether alert can be dismissed */
  dismissible?: boolean
  /** Dismiss handler */
  onDismiss?: () => void
  /** Retry action */
  onRetry?: () => void
  /** Retry button label */
  retryLabel?: string
  /** Additional actions */
  actions?: Array<{
    label: string
    onClick: () => void
    variant?: 'primary' | 'secondary' | 'outline'
  }>
  /** Additional CSS classes */
  className?: string
}

const variantConfig = {
  error: {
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    iconColor: 'text-red-500',
    titleColor: 'text-red-800',
    messageColor: 'text-red-700',
    icon: '❌',
  },
  warning: {
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    iconColor: 'text-amber-500',
    titleColor: 'text-amber-800',
    messageColor: 'text-amber-700',
    icon: '⚠️',
  },
  info: {
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    iconColor: 'text-blue-500',
    titleColor: 'text-blue-800',
    messageColor: 'text-blue-700',
    icon: 'ℹ️',
  },
} as const

/**
 * ErrorAlert component - Molecular level component for error/warning/info alerts
 *
 * Features:
 * - Multiple variants (error, warning, info)
 * - Dismissible alerts
 * - Retry actions
 * - Custom action buttons
 * - Icon display
 * - Accessibility support
 *
 * @example
 * ```tsx
 * <ErrorAlert
 *   variant="error"
 *   title="Erro de Conexão"
 *   message="Não foi possível conectar com o servidor."
 *   dismissible
 *   onDismiss={handleDismiss}
 *   onRetry={handleRetry}
 *   retryLabel="Tentar Novamente"
 * />
 * ```
 */
export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  message,
  title,
  variant = 'error',
  dismissible = true,
  onDismiss,
  onRetry,
  retryLabel = 'Tentar Novamente',
  actions = [],
  className,
}) => {
  const config = variantConfig[variant]

  const handleDismiss = () => {
    onDismiss?.()
  }

  const handleRetry = () => {
    onRetry?.()
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        'rounded-lg border p-4',
        config.bgColor,
        config.borderColor,
        'animate-in slide-in-from-top-2 duration-300',
        className
      )}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className="flex-shrink-0 mt-0.5">
          <span
            className={cn('text-sm', config.iconColor)}
            role="img"
            aria-hidden="true"
          >
            {config.icon}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          {title && (
            <Text
              variant="body-md"
              className={cn('font-medium mb-1', config.titleColor)}
            >
              {title}
            </Text>
          )}

          {/* Message */}
          <Text variant="body-sm" className={config.messageColor}>
            {message}
          </Text>

          {/* Actions */}
          {(onRetry || actions.length > 0) && (
            <div className="flex items-center gap-2 mt-3">
              {onRetry && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  className="text-xs"
                >
                  {retryLabel}
                </Button>
              )}

              {actions.map((action, index) => (
                <Button
                  key={index}
                  variant={action.variant || 'outline'}
                  size="sm"
                  onClick={action.onClick}
                  className="text-xs"
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Dismiss Button */}
        {dismissible && onDismiss && (
          <div className="flex-shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className={cn(
                'p-1 h-auto w-auto -m-1',
                config.iconColor,
                'hover:bg-white/50'
              )}
              aria-label="Fechar alerta"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

ErrorAlert.displayName = 'ErrorAlert'
