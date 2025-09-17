'use client'

import React, { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '../../utils/cn'
import { Logger } from '../../../domain/common/Logger'

const logger = Logger.getInstance()

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary:
          'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 shadow-sm hover:shadow-md active:shadow-inner',
        secondary:
          'bg-secondary-100 text-secondary-900 hover:bg-secondary-200 active:bg-secondary-300 border border-secondary-200 hover:border-secondary-300',
        outline:
          'border border-input bg-background hover:bg-accent hover:text-accent-foreground active:bg-accent/80',
        ghost:
          'hover:bg-accent hover:text-accent-foreground active:bg-accent/80',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80 shadow-sm hover:shadow-md',
        success:
          'bg-success-600 text-white hover:bg-success-700 active:bg-success-800 shadow-sm hover:shadow-md',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 py-2',
        lg: 'h-12 px-6 py-3 text-base',
        xl: 'h-14 px-8 py-4 text-lg',
        icon: 'h-10 w-10',
      },
      loading: {
        true: 'cursor-not-allowed',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      loading: false,
    },
  }
)

interface BaseButtonProps extends VariantProps<typeof buttonVariants> {
  className?: string
  isLoading?: boolean
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
  asChild?: boolean
  trackingId?: string
  trackingData?: Record<string, any>
}

interface ButtonAsButton
  extends BaseButtonProps,
    React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: false
  href?: never
}

interface ButtonAsLink
  extends BaseButtonProps,
    React.AnchorHTMLAttributes<HTMLAnchorElement> {
  asChild?: false
  href: string
}

interface ButtonAsChild extends BaseButtonProps {
  asChild: true
  children: React.ReactElement
}

type ButtonProps = ButtonAsButton | ButtonAsLink | ButtonAsChild

const LoadingSpinner = ({ className }: { className?: string }) => (
  <svg
    className={cn('animate-spin', className)}
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
)

export const Button = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  ButtonProps
>(
  (
    {
      className,
      variant,
      size,
      isLoading,
      startIcon,
      endIcon,
      asChild = false,
      trackingId,
      trackingData,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : (props as any).href ? 'a' : 'button'
    const isDisabled = isLoading || (props as any).disabled

    const handleClick = (e: React.MouseEvent) => {
      if (isDisabled) {
        e.preventDefault()
        return
      }

      // Analytics tracking
      if (trackingId) {
        logger.info('Button clicked', {
          component: 'Button',
          trackingId,
          variant: variant as string,
          size: size as string,
          ...trackingData,
        })
      }

      // Call original onClick if provided
      if ((props as any).onClick && !(props as any).href) {
        ;((props as any).onClick as React.MouseEventHandler<HTMLButtonElement>)(
          e as any
        )
      }
    }

    const iconSize =
      size === 'sm'
        ? 'w-3 h-3'
        : size === 'lg'
          ? 'w-5 h-5'
          : size === 'xl'
            ? 'w-6 h-6'
            : 'w-4 h-4'

    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, loading: isLoading, className })
        )}
        ref={ref as any}
        disabled={isDisabled}
        onClick={handleClick as any}
        aria-disabled={isDisabled}
        {...(props as any)}
      >
        {isLoading ? (
          <LoadingSpinner className={iconSize} />
        ) : startIcon ? (
          <span className={cn('shrink-0', iconSize)}>{startIcon}</span>
        ) : null}

        {!asChild && props.children}
        {asChild && props.children}

        {!isLoading && endIcon && (
          <span className={cn('shrink-0', iconSize)}>{endIcon}</span>
        )}
      </Comp>
    )
  }
)

Button.displayName = 'Button'

export { buttonVariants, type ButtonProps }
