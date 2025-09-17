'use client'

import React, { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../utils/cn'
import { useImageLazyLoad } from '../../hooks/usePerformance'

const lazyImageVariants = cva('transition-all duration-300 ease-in-out', {
  variants: {
    variant: {
      default: 'object-cover',
      contain: 'object-contain',
      fill: 'object-fill',
      'scale-down': 'object-scale-down',
      none: 'object-none',
    },
    aspect: {
      square: 'aspect-square',
      video: 'aspect-video',
      '4/3': 'aspect-[4/3]',
      '3/2': 'aspect-[3/2]',
      '16/9': 'aspect-[16/9]',
      '21/9': 'aspect-[21/9]',
    },
    rounded: {
      none: 'rounded-none',
      sm: 'rounded-sm',
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
      '2xl': 'rounded-2xl',
      '3xl': 'rounded-3xl',
      full: 'rounded-full',
    },
    loading: {
      true: 'animate-pulse bg-muted',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    rounded: 'none',
    loading: false,
  },
})

const placeholderVariants = cva(
  'flex items-center justify-center bg-muted text-muted-foreground',
  {
    variants: {
      size: {
        sm: 'text-xs p-2',
        md: 'text-sm p-4',
        lg: 'text-base p-6',
        xl: 'text-lg p-8',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
)

export interface LazyImageProps
  extends Omit<
      React.ImgHTMLAttributes<HTMLImageElement>,
      'onLoad' | 'onError' | 'loading'
    >,
    Omit<VariantProps<typeof lazyImageVariants>, 'loading'> {
  src: string
  alt: string
  placeholder?: string
  placeholderComponent?: React.ReactNode
  fallbackComponent?: React.ReactNode
  threshold?: number
  rootMargin?: string
  onLoad?: () => void
  onError?: (error: Event) => void
  showPlaceholder?: boolean
  containerClassName?: string
  errorMessage?: string
  retryOnError?: boolean
  maxRetries?: number
}

const DefaultPlaceholder: React.FC<{ size?: 'sm' | 'md' | 'lg' | 'xl' }> = ({
  size,
}) => (
  <div className={placeholderVariants({ size })}>
    <svg
      className="w-8 h-8 text-current"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  </div>
)

const DefaultError: React.FC<{
  message?: string
  onRetry?: () => void
  showRetry?: boolean
}> = ({ message, onRetry, showRetry }) => (
  <div className="flex flex-col items-center justify-center bg-destructive/10 text-destructive p-4 rounded-md">
    <svg
      className="w-8 h-8 mb-2"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
      />
    </svg>
    <p className="text-sm text-center mb-2">
      {message || 'Failed to load image'}
    </p>
    {showRetry && onRetry && (
      <button
        onClick={onRetry}
        className="text-xs px-2 py-1 bg-destructive text-destructive-foreground rounded hover:bg-destructive/90 transition-colors"
      >
        Retry
      </button>
    )}
  </div>
)

export const LazyImage = forwardRef<HTMLImageElement, LazyImageProps>(
  (
    {
      src,
      alt,
      className,
      containerClassName,
      variant,
      aspect,
      rounded,
      placeholder,
      placeholderComponent,
      fallbackComponent,
      threshold = 0.1,
      rootMargin = '50px',
      onLoad,
      onError,
      showPlaceholder = true,
      errorMessage,
      retryOnError = true,
      maxRetries = 3,
      ...props
    },
    ref
  ) => {
    const [retryCount, setRetryCount] = React.useState(0)
    const [shouldRetry, setShouldRetry] = React.useState(true)

    const { imageSrc, isLoading, error, imgRef } = useImageLazyLoad(src, {
      ...(placeholder && { placeholder }),
      threshold,
      rootMargin,
      ...(onLoad && { onLoad }),
      onError: (error: Event) => {
        if (retryOnError && retryCount < maxRetries && shouldRetry) {
          setTimeout(
            () => {
              setRetryCount((prev) => prev + 1)
              setShouldRetry(false)
              setTimeout(() => setShouldRetry(true), 1000)
            },
            1000 * (retryCount + 1)
          ) // Exponential backoff
        }
        onError?.(error)
      },
    })

    const handleRetry = () => {
      if (retryCount < maxRetries) {
        setRetryCount((prev) => prev + 1)
        setShouldRetry(true)
      }
    }

    const showRetryButton = retryOnError && retryCount < maxRetries
    const isPlaceholderShown = isLoading && showPlaceholder && !error
    const isErrorShown = error && !isLoading

    return (
      <div
        className={cn(
          'relative overflow-hidden',
          aspect && lazyImageVariants({ aspect }),
          rounded && lazyImageVariants({ rounded }),
          containerClassName
        )}
        ref={imgRef}
      >
        {isPlaceholderShown && (
          <div
            className={cn(
              'absolute inset-0 z-10',
              lazyImageVariants({ loading: true, rounded })
            )}
          >
            {placeholderComponent || <DefaultPlaceholder />}
          </div>
        )}

        {isErrorShown && (
          <div
            className={cn(
              'absolute inset-0 z-10',
              lazyImageVariants({ rounded })
            )}
          >
            {fallbackComponent || (
              <DefaultError
                {...(errorMessage && { message: errorMessage })}
                onRetry={handleRetry}
                showRetry={showRetryButton}
              />
            )}
          </div>
        )}

        {imageSrc && (
          <img
            ref={ref}
            src={imageSrc}
            alt={alt}
            className={cn(
              lazyImageVariants({ variant, rounded }),
              'w-full h-full',
              isLoading && 'opacity-0',
              !isLoading && 'opacity-100',
              className
            )}
            {...props}
          />
        )}
      </div>
    )
  }
)

LazyImage.displayName = 'LazyImage'

export { lazyImageVariants, placeholderVariants }
