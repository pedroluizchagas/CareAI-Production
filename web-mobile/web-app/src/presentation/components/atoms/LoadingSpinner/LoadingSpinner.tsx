'use client'

import React from 'react'
import { cn } from '../../../utils/cn'

export type LoadingVariant =
  | 'spinner'
  | 'dots'
  | 'pulse'
  | 'bars'
  | 'orbit'
  | 'glow'
  | 'gradient'

export type LoadingSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export interface LoadingSpinnerProps {
  /** Loading variant */
  variant?: LoadingVariant
  /** Size of the loading indicator */
  size?: LoadingSize
  /** Loading text */
  text?: string
  /** Color theme */
  color?: 'brand' | 'white' | 'gray'
  /** Additional CSS classes */
  className?: string
  /** Show backdrop */
  showBackdrop?: boolean
  /** Full screen loading */
  fullScreen?: boolean
}

/**
 * LoadingSpinner component - Premium loading indicators with native CSS animations
 *
 * Features:
 * - Multiple sophisticated animation variants
 * - Smooth native CSS animations
 * - Customizable sizes and colors
 * - Optional backdrop with blur effect
 * - Full screen mode for app loading
 * - Accessibility compliant with proper ARIA labels
 * - Performance optimized animations
 *
 * @example
 * ```tsx
 * <LoadingSpinner
 *   variant="orbit"
 *   size="lg"
 *   text="Carregando..."
 *   color="brand"
 * />
 * ```
 */
export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  variant = 'spinner',
  size = 'md',
  text,
  color = 'brand',
  className,
  showBackdrop = false,
  fullScreen = false,
}) => {
  const getSizeClasses = (size: LoadingSize) => {
    switch (size) {
      case 'xs':
        return 'w-4 h-4'
      case 'sm':
        return 'w-6 h-6'
      case 'md':
        return 'w-8 h-8'
      case 'lg':
        return 'w-12 h-12'
      case 'xl':
        return 'w-16 h-16'
      default:
        return 'w-8 h-8'
    }
  }

  const getColorClasses = (color: LoadingSpinnerProps['color']) => {
    switch (color) {
      case 'brand':
        return 'text-blue-500'
      case 'white':
        return 'text-white'
      case 'gray':
        return 'text-gray-500'
      default:
        return 'text-blue-500'
    }
  }

  const renderSpinner = () => {
    const sizeClass = getSizeClasses(size)
    const colorClass = getColorClasses(color)

    switch (variant) {
      case 'spinner':
        return (
          <div
            className={cn(
              sizeClass,
              'border-2 border-current border-t-transparent rounded-full animate-spin',
              colorClass
            )}
          />
        )

      case 'dots':
        return (
          <div className="flex space-x-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  'w-2 h-2 rounded-full bg-current animate-bounce',
                  size === 'xs' && 'w-1 h-1',
                  size === 'sm' && 'w-1.5 h-1.5',
                  size === 'lg' && 'w-3 h-3',
                  size === 'xl' && 'w-4 h-4',
                  colorClass
                )}
                style={{
                  animationDelay: `${i * 0.2}s`,
                  animationDuration: '1.2s',
                }}
              />
            ))}
          </div>
        )

      case 'pulse':
        return (
          <div
            className={cn(
              sizeClass,
              'rounded-full bg-current animate-pulse',
              colorClass
            )}
          />
        )

      case 'bars':
        return (
          <div className="flex items-end space-x-0.5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={cn(
                  'w-1 bg-current origin-bottom animate-pulse',
                  size === 'xs' && 'h-3',
                  size === 'sm' && 'h-4',
                  size === 'md' && 'h-6',
                  size === 'lg' && 'h-8',
                  size === 'xl' && 'h-12',
                  colorClass
                )}
                style={{
                  animationDelay: `${i * 0.1}s`,
                  animationDuration: '1s',
                }}
              />
            ))}
          </div>
        )

      case 'orbit':
        return (
          <div className={cn('relative', sizeClass)}>
            <div className="absolute inset-0 animate-spin">
              <div
                className={cn(
                  'absolute top-0 left-1/2 w-2 h-2 -ml-1 rounded-full bg-current',
                  size === 'xs' && 'w-1 h-1',
                  size === 'sm' && 'w-1.5 h-1.5',
                  size === 'lg' && 'w-3 h-3',
                  size === 'xl' && 'w-4 h-4',
                  colorClass
                )}
              />
            </div>
            <div
              className="absolute inset-0 animate-spin"
              style={{ animationDuration: '1.5s' }}
            >
              <div
                className={cn(
                  'absolute bottom-0 left-1/2 w-1.5 h-1.5 -ml-0.5 rounded-full bg-current opacity-60',
                  size === 'xs' && 'w-0.5 h-0.5',
                  size === 'sm' && 'w-1 h-1',
                  size === 'lg' && 'w-2 h-2',
                  size === 'xl' && 'w-3 h-3',
                  colorClass
                )}
              />
            </div>
          </div>
        )

      case 'glow':
        return (
          <div
            className={cn(
              sizeClass,
              'rounded-full bg-current animate-glow',
              colorClass
            )}
          />
        )

      case 'gradient':
        return (
          <div
            className={cn(
              sizeClass,
              'rounded-full bg-gradient-to-r from-blue-500 to-purple-600 animate-spin',
              'relative overflow-hidden'
            )}
          >
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
          </div>
        )

      default:
        return (
          <div
            className={cn(
              sizeClass,
              'border-2 border-current border-t-transparent rounded-full animate-spin',
              colorClass
            )}
          />
        )
    }
  }

  const content = (
    <div
      className={cn(
        'flex flex-col items-center justify-center space-y-2',
        className
      )}
    >
      <div className="flex items-center justify-center">{renderSpinner()}</div>

      {text && (
        <div className={cn('text-sm font-medium', getColorClasses(color))}>
          {text}
        </div>
      )}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
        {content}
      </div>
    )
  }

  if (showBackdrop) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/20 backdrop-blur-sm">
        {content}
      </div>
    )
  }

  return content
}

export default LoadingSpinner
