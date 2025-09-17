'use client'

import React, { forwardRef, useState } from 'react'
import { cn } from '../../../utils/cn'

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Size variant */
  size?: 'sm' | 'md' | 'lg'
  /** Visual variant */
  variant?: 'default' | 'error' | 'success'
  /** Icon to display before input */
  leftIcon?: React.ReactNode
  /** Icon to display after input */
  rightIcon?: React.ReactNode
  /** Additional content after input (e.g., buttons) */
  rightElement?: React.ReactNode
  /** Error state */
  error?: boolean
  /** Success state */
  success?: boolean
  /** Full width input */
  fullWidth?: boolean
}

const sizeClasses = {
  sm: ['h-8 px-3 py-1.5', 'text-sm', 'rounded-md'],
  md: ['h-10 px-3 py-2', 'text-sm', 'rounded-lg'],
  lg: ['h-12 px-4 py-3', 'text-base', 'rounded-lg'],
} as const

const variantClasses = {
  default: [
    'border-gray-300',
    'focus:border-blue-500 focus:ring-blue-500',
    'bg-white',
  ],
  error: [
    'border-red-300',
    'focus:border-red-500 focus:ring-red-500',
    'bg-white',
  ],
  success: [
    'border-green-300',
    'focus:border-green-500 focus:ring-green-500',
    'bg-white',
  ],
} as const

/**
 * Input component - Atomic level form input component
 *
 * Features:
 * - Multiple sizes (sm, md, lg)
 * - Visual states (default, error, success)
 * - Left and right icons support
 * - Custom right elements (buttons, etc.)
 * - Full accessibility support
 * - Form integration ready
 *
 * @example
 * ```tsx
 * <Input
 *   placeholder="Enter your email"
 *   type="email"
 *   size="md"
 * />
 *
 * <Input
 *   leftIcon={<SearchIcon />}
 *   placeholder="Search..."
 *   variant="default"
 * />
 *
 * <Input
 *   error
 *   variant="error"
 *   placeholder="This field has an error"
 * />
 * ```
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      size = 'md',
      variant = 'default',
      leftIcon,
      rightIcon,
      rightElement,
      error = false,
      success = false,
      fullWidth = false,
      disabled = false,
      ...props
    },
    ref
  ) => {
    const [, setIsFocused] = useState(false)

    // Determine variant based on state
    const currentVariant = error ? 'error' : success ? 'success' : variant

    const hasLeftIcon = !!leftIcon
    const hasRightIcon = !!rightIcon
    const hasRightElement = !!rightElement

    return (
      <div
        className={cn(
          'relative',
          fullWidth && 'w-full',
          disabled && 'opacity-50 pointer-events-none'
        )}
      >
        {/* Left Icon */}
        {hasLeftIcon && (
          <div
            className={cn(
              'absolute left-3 top-1/2 -translate-y-1/2',
              'text-gray-400 pointer-events-none',
              size === 'sm' && 'w-4 h-4',
              size === 'md' && 'w-5 h-5',
              size === 'lg' && 'w-5 h-5'
            )}
          >
            {leftIcon}
          </div>
        )}

        {/* Input Field */}
        <input
          ref={ref}
          className={cn(
            // Base styles
            'block w-full border transition-colors duration-200',
            'placeholder:text-gray-400',
            'focus:outline-none focus:ring-1',
            'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed',

            // Size styles
            sizeClasses[size],

            // Variant styles
            variantClasses[currentVariant],

            // Icon padding adjustments
            hasLeftIcon && [
              size === 'sm' && 'pl-9',
              size === 'md' && 'pl-10',
              size === 'lg' && 'pl-12',
            ],

            (hasRightIcon || hasRightElement) && [
              size === 'sm' && 'pr-9',
              size === 'md' && 'pr-10',
              size === 'lg' && 'pr-12',
            ],

            className
          )}
          disabled={disabled}
          onFocus={(e) => {
            setIsFocused(true)
            props.onFocus?.(e)
          }}
          onBlur={(e) => {
            setIsFocused(false)
            props.onBlur?.(e)
          }}
          {...props}
        />

        {/* Right Icon */}
        {hasRightIcon && !hasRightElement && (
          <div
            className={cn(
              'absolute right-3 top-1/2 -translate-y-1/2',
              'text-gray-400 pointer-events-none',
              size === 'sm' && 'w-4 h-4',
              size === 'md' && 'w-5 h-5',
              size === 'lg' && 'w-5 h-5'
            )}
          >
            {rightIcon}
          </div>
        )}

        {/* Right Element */}
        {hasRightElement && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            {rightElement}
          </div>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
