'use client'

import React, { forwardRef, useState } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../utils/cn'
import { Logger } from '../../../domain/common/Logger'

const logger = Logger.getInstance()

const inputVariants = cva(
  'flex w-full rounded-lg border bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200',
  {
    variants: {
      variant: {
        default: 'border-input',
        error: 'border-destructive focus-visible:ring-destructive',
        success: 'border-success-500 focus-visible:ring-success-500',
        warning: 'border-warning-500 focus-visible:ring-warning-500',
      },
      size: {
        sm: 'h-8 px-2 text-xs',
        md: 'h-10 px-3 py-2',
        lg: 'h-12 px-4 py-3 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

const labelVariants = cva(
  'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  {
    variants: {
      variant: {
        default: 'text-foreground',
        error: 'text-destructive',
        success: 'text-success-600',
        warning: 'text-warning-600',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

const helperTextVariants = cva('text-xs mt-1', {
  variants: {
    variant: {
      default: 'text-muted-foreground',
      error: 'text-destructive',
      success: 'text-success-600',
      warning: 'text-warning-600',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  label?: string
  helperText?: string
  error?: string
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
  containerClassName?: string
  labelClassName?: string
  helperTextClassName?: string
  trackingId?: string
  onValueChange?: (value: string) => void
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      labelClassName,
      helperTextClassName,
      variant,
      size,
      label,
      helperText,
      error,
      startIcon,
      endIcon,
      trackingId,
      onValueChange,
      onChange,
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false)
    const actualVariant = error ? 'error' : variant
    const actualHelperText = error || helperText
    const hasIcons = startIcon || endIcon

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value

      // Analytics tracking
      if (trackingId) {
        logger.debug('Input changed', {
          component: 'Input',
          trackingId,
          valueLength: value.length,
          variant: actualVariant,
          size,
        })
      }

      // Call custom onChange handler
      if (onValueChange) {
        onValueChange(value)
      }

      // Call original onChange
      if (onChange) {
        onChange(e)
      }
    }

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true)
      if (props.onFocus) {
        props.onFocus(e)
      }
    }

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false)
      if (props.onBlur) {
        props.onBlur(e)
      }
    }

    const inputId =
      props.id || `input-${Math.random().toString(36).substr(2, 9)}`

    return (
      <div className={cn('space-y-1', containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              labelVariants({ variant: actualVariant }),
              labelClassName
            )}
          >
            {label}
            {props.required && <span className="text-destructive ml-1">*</span>}
          </label>
        )}

        <div className="relative">
          {startIcon && (
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
              {startIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            className={cn(
              inputVariants({ variant: actualVariant, size }),
              hasIcons && startIcon && 'pl-10',
              hasIcons && endIcon && 'pr-10',
              isFocused && 'ring-2 ring-ring ring-offset-2',
              className
            )}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            aria-invalid={!!error}
            aria-describedby={
              actualHelperText ? `${inputId}-helper` : undefined
            }
            {...props}
          />

          {endIcon && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
              {endIcon}
            </div>
          )}
        </div>

        {actualHelperText && (
          <p
            id={`${inputId}-helper`}
            className={cn(
              helperTextVariants({ variant: actualVariant }),
              helperTextClassName
            )}
            role={error ? 'alert' : 'status'}
            aria-live={error ? 'assertive' : 'polite'}
          >
            {actualHelperText}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export { inputVariants, labelVariants, helperTextVariants }
