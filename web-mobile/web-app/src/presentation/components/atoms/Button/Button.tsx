/**
 * Button Component
 *
 * A robust, accessible button component following BigTech patterns.
 * Implements SOLID principles with comprehensive variants and states.
 *
 * Features:
 * - Full accessibility support (ARIA, keyboard navigation)
 * - Multiple variants and sizes
 * - Loading and disabled states
 * - Icon support
 * - Consistent design tokens
 * - Polymorphic API
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */

'use client'

import React, { forwardRef, useState } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../../utils/cn'
import { createComponentLogger } from '../../../../domain/common/Logger'
import { LoadingSpinner } from '../LoadingSpinner'

// Logger for this component
const logger = createComponentLogger('Button')

// Button variant styles using CVA (Class Variance Authority)
const buttonVariants = cva(
  // Base styles - common to all buttons
  [
    'inline-flex',
    'items-center',
    'justify-center',
    'gap-2',
    'font-medium',
    'text-sm',
    'leading-none',
    'whitespace-nowrap',
    'rounded-lg',
    'border',
    'transition-all',
    'duration-200',
    'ease-in-out',
    'outline-none',
    'focus-visible:ring-2',
    'focus-visible:ring-offset-2',
    'focus-visible:ring-offset-dark-50',
    'disabled:pointer-events-none',
    'disabled:opacity-50',
    'disabled:cursor-not-allowed',
    'select-none',
    'touch-manipulation',
    // Accessibility
    'motion-safe:transition-all',
    'motion-reduce:transition-none',
  ],
  {
    variants: {
      variant: {
        // Primary button
        primary: [
          'bg-brand-500',
          'text-dark-50',
          'border-brand-500',
          'hover:bg-brand-600',
          'hover:border-brand-600',
          'active:bg-brand-700',
          'active:border-brand-700',
          'focus-visible:ring-brand-500/50',
          'shadow-sm',
          'hover:shadow-md',
          'active:shadow-sm',
        ],

        // Secondary button
        secondary: [
          'bg-dark-100',
          'text-dark-600',
          'border-dark-200',
          'hover:bg-dark-200',
          'hover:border-dark-300',
          'active:bg-dark-300',
          'active:border-dark-400',
          'focus-visible:ring-dark-500/30',
          'shadow-sm',
          'hover:shadow-md',
          'active:shadow-sm',
        ],

        // Ghost button
        ghost: [
          'bg-transparent',
          'text-dark-600',
          'border-transparent',
          'hover:bg-dark-100',
          'hover:text-dark-700',
          'active:bg-dark-200',
          'focus-visible:ring-dark-500/30',
        ],

        // Outline button
        outline: [
          'bg-transparent',
          'text-dark-600',
          'border-dark-300',
          'hover:bg-dark-100',
          'hover:border-dark-400',
          'active:bg-dark-200',
          'focus-visible:ring-dark-500/30',
        ],

        // Destructive button
        destructive: [
          'bg-error-500',
          'text-error-50',
          'border-error-500',
          'hover:bg-error-600',
          'hover:border-error-600',
          'active:bg-error-700',
          'active:border-error-700',
          'focus-visible:ring-error-500/50',
          'shadow-sm',
          'hover:shadow-md',
          'active:shadow-sm',
        ],

        // Success button
        success: [
          'bg-success-500',
          'text-success-50',
          'border-success-500',
          'hover:bg-success-600',
          'hover:border-success-600',
          'active:bg-success-700',
          'active:border-success-700',
          'focus-visible:ring-success-500/50',
          'shadow-sm',
          'hover:shadow-md',
          'active:shadow-sm',
        ],

        // Link button
        link: [
          'bg-transparent',
          'text-brand-500',
          'border-transparent',
          'underline-offset-4',
          'hover:underline',
          'hover:text-brand-600',
          'active:text-brand-700',
          'focus-visible:ring-brand-500/50',
          'p-0',
          'h-auto',
        ],
      },

      size: {
        sm: ['h-8', 'px-3', 'text-sm', 'rounded-md'],
        md: ['h-10', 'px-4', 'text-sm', 'rounded-lg'],
        lg: ['h-12', 'px-6', 'text-base', 'rounded-lg'],
        xl: ['h-14', 'px-8', 'text-lg', 'rounded-xl'],
        icon: ['h-10', 'w-10', 'p-0', 'rounded-lg'],
      },

      fullWidth: {
        true: 'w-full',
        false: 'w-auto',
      },

      loading: {
        true: 'cursor-wait',
        false: '',
      },
    },

    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
      loading: false,
    },
  }
)

// Button props interface
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Button content */
  children?: React.ReactNode
  /** Icon to display before text */
  startIcon?: React.ReactNode
  /** Icon to display after text */
  endIcon?: React.ReactNode
  /** Loading state */
  loading?: boolean
  /** Loading text to display when loading */
  loadingText?: string
  /** Make button full width */
  fullWidth?: boolean
  /** Custom class name */
  className?: string
  /** Polymorphic component - allows rendering as different element */
  as?: React.ElementType
  /** Href for link buttons */
  href?: string
  /** Analytics tracking data */
  'data-analytics'?: string
  /** Test ID for testing */
  'data-testid'?: string
}

/**
 * Button Component
 *
 * A versatile button component with multiple variants and full accessibility support.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      loading,
      loadingText,
      startIcon,
      endIcon,
      children,
      disabled,
      as: Component = 'button',
      href,
      'data-analytics': analytics,
      'data-testid': testId,
      onClick,
      onKeyDown,
      ...props
    },
    ref
  ) => {
    const [isPressed, setIsPressed] = useState(false)

    // Determine if button should be disabled
    const isDisabled = disabled || loading

    // Handle click events with analytics
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (isDisabled) {
        event.preventDefault()
        return
      }

      // Log interaction for analytics
      if (analytics) {
        logger.info('Button clicked', {
          action: 'button_click',
          metadata: {
            analytics,
            variant,
            size,
          },
        })
      }

      onClick?.(event)
    }

    // Handle keyboard interactions
    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        setIsPressed(true)
      }
      onKeyDown?.(event)
    }

    const handleKeyUp = () => {
      setIsPressed(false)
    }

    // Determine loading spinner size based on button size
    const getSpinnerSize = () => {
      switch (size) {
        case 'sm':
          return 'sm'
        case 'lg':
        case 'xl':
          return 'lg'
        default:
          return 'md'
      }
    }

    // Get appropriate component for rendering
    const ElementComponent = href ? 'a' : Component

    // Common props for all button types
    const commonProps = {
      ref,
      className: cn(
        buttonVariants({ variant, size, fullWidth, loading }),
        {
          'active:scale-95': !isDisabled && variant !== 'link',
          transform: !isDisabled,
          'data-pressed': isPressed,
        },
        className
      ),
      disabled: isDisabled,
      'data-analytics': analytics,
      'data-testid': testId,
      'aria-disabled': isDisabled,
      'aria-busy': loading,
      onKeyDown: handleKeyDown,
      onKeyUp: handleKeyUp,
      ...props,
    }

    // Props specific to buttons
    const buttonProps = {
      ...commonProps,
      type: props.type || 'button',
      onClick: handleClick,
    }

    // Props specific to links
    const linkProps = {
      ...commonProps,
      href,
      role: 'button',
      tabIndex: isDisabled ? -1 : 0,
      onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
        if (isDisabled) {
          event.preventDefault()
          return
        }
        handleClick(event as any)
      },
    }

    // Render content
    const renderContent = () => (
      <>
        {loading && <LoadingSpinner size={getSpinnerSize()} />}
        {!loading && startIcon && (
          <span className="flex-shrink-0" aria-hidden="true">
            {startIcon}
          </span>
        )}
        {children && (
          <span className={cn(loading && 'opacity-0')}>
            {loading && loadingText ? loadingText : children}
          </span>
        )}
        {!loading && endIcon && (
          <span className="flex-shrink-0" aria-hidden="true">
            {endIcon}
          </span>
        )}
      </>
    )

    // Render as link if href is provided
    if (href) {
      return (
        <ElementComponent {...linkProps}>{renderContent()}</ElementComponent>
      )
    }

    // Render as button
    return (
      <ElementComponent {...buttonProps}>{renderContent()}</ElementComponent>
    )
  }
)

Button.displayName = 'Button'

// Export types
export { buttonVariants }

// Export sub-components
export { LoadingSpinner }

// Usage examples for documentation
export const ButtonExamples = {
  // Basic usage
  basic: `<Button>Click me</Button>`,

  // With variants
  variants: `
    <Button variant="primary">Primary</Button>
    <Button variant="secondary">Secondary</Button>
    <Button variant="ghost">Ghost</Button>
    <Button variant="outline">Outline</Button>
    <Button variant="destructive">Delete</Button>
    <Button variant="success">Save</Button>
    <Button variant="link">Link</Button>
  `,

  // With sizes
  sizes: `
    <Button size="sm">Small</Button>
    <Button size="md">Medium</Button>
    <Button size="lg">Large</Button>
    <Button size="xl">Extra Large</Button>
  `,

  // With icons
  withIcons: `
    <Button startIcon={<PlusIcon />}>Add Item</Button>
    <Button endIcon={<ArrowRightIcon />}>Continue</Button>
    <Button size="icon"><HeartIcon /></Button>
  `,

  // Loading states
  loading: `
    <Button loading>Loading...</Button>
    <Button loading loadingText="Saving...">Save</Button>
  `,

  // As link
  asLink: `
    <Button as="a" href="/dashboard">Go to Dashboard</Button>
  `,

  // Full width
  fullWidth: `
    <Button fullWidth>Full Width Button</Button>
  `,

  // With analytics
  withAnalytics: `
    <Button data-analytics="cta_signup">Sign Up</Button>
  `,
}
