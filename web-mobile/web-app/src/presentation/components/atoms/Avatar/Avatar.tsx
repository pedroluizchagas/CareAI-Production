'use client'

import React, { useState } from 'react'
import { cn } from '../../../utils/cn'

export interface AvatarProps {
  /** Image source URL */
  src?: string
  /** Alternative text for image */
  alt?: string
  /** Size variant */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  /** Shape variant */
  shape?: 'circle' | 'square'
  /** Fallback content (usually initials) */
  fallback?: string
  /** Color variant for fallback background */
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'error'
  /** Additional CSS classes */
  className?: string
  /** Click handler */
  onClick?: () => void
  /** Whether avatar is clickable */
  clickable?: boolean
}

const sizeClasses = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
  '2xl': 'w-20 h-20 text-xl',
} as const

const shapeClasses = {
  circle: 'rounded-full',
  square: 'rounded-lg',
} as const

const variantClasses = {
  primary: 'bg-blue-500 text-white',
  secondary: 'bg-gray-500 text-white',
  success: 'bg-green-500 text-white',
  warning: 'bg-amber-500 text-white',
  error: 'bg-red-500 text-white',
} as const

/**
 * Avatar component - Atomic level component for user profile images
 *
 * Features:
 * - Multiple sizes (xs, sm, md, lg, xl, 2xl)
 * - Circle or square shapes
 * - Automatic fallback to initials
 * - Color variants for fallback states
 * - Click interaction support
 * - Accessibility features
 *
 * @example
 * ```tsx
 * <Avatar
 *   src="/user-photo.jpg"
 *   alt="John Doe"
 *   size="md"
 *   fallback="JD"
 * />
 *
 * <Avatar
 *   fallback="AI"
 *   variant="primary"
 *   size="lg"
 *   clickable
 *   onClick={() => console.log('Avatar clicked')}
 * />
 * ```
 */
export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = '',
  size = 'md',
  shape = 'circle',
  fallback,
  variant = 'primary',
  className,
  onClick,
  clickable = false,
}) => {
  const [imageError, setImageError] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)

  const handleImageError = () => {
    setImageError(true)
  }

  const handleImageLoad = () => {
    setImageLoaded(true)
    setImageError(false)
  }

  const showImage = src && !imageError && imageLoaded
  const showFallback = !src || imageError || !imageLoaded

  const baseClasses = cn(
    'relative inline-flex items-center justify-center',
    'font-medium select-none overflow-hidden',
    'transition-all duration-200',
    sizeClasses[size],
    shapeClasses[shape],
    clickable && [
      'cursor-pointer',
      'hover:scale-105 hover:shadow-md',
      'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
    ],
    showFallback && variantClasses[variant],
    className
  )

  const Component = clickable ? 'button' : 'div'

  return (
    <Component
      className={baseClasses}
      onClick={clickable ? onClick : undefined}
      type={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      role={clickable ? 'button' : undefined}
      aria-label={clickable ? `Avatar: ${alt || fallback}` : undefined}
    >
      {/* Background Image */}
      {src && (
        <img
          src={src}
          alt={alt}
          className={cn(
            'w-full h-full object-cover',
            'transition-opacity duration-200',
            showImage ? 'opacity-100' : 'opacity-0'
          )}
          onError={handleImageError}
          onLoad={handleImageLoad}
        />
      )}

      {/* Fallback Content */}
      {showFallback && fallback && (
        <span className="uppercase font-semibold">{fallback}</span>
      )}

      {/* Default Fallback Icon */}
      {showFallback && !fallback && (
        <svg
          className="w-3/5 h-3/5 text-current"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      )}
    </Component>
  )
}

Avatar.displayName = 'Avatar'
