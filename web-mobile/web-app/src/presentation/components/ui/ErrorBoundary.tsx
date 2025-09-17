'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'
import { Logger } from '../../../domain/common/Logger'
import { Result } from '../../../domain/common/Result'
import { Button } from './Button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './Card'

const logger = Logger.getInstance()

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  errorId: string | null
  retryCount: number
}

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: React.ComponentType<ErrorFallbackProps>
  onError?: (error: Error, errorInfo: ErrorInfo, errorId: string) => void
  resetOnPropsChange?: boolean
  resetKeys?: Array<string | number>
  trackingId?: string
  maxRetries?: number
  showReportButton?: boolean
  reportEndpoint?: string
  level?: 'page' | 'component' | 'feature'
  context?: Record<string, any>
}

interface ErrorFallbackProps {
  error: Error
  errorInfo: ErrorInfo
  errorId: string
  retryCount: number
  onRetry: () => void
  onReport: () => void
  canRetry: boolean
  canReport: boolean
  level: 'page' | 'component' | 'feature'
  context?: Record<string, any>
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private resetTimeoutId: number | null = null

  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: 0,
    }
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    const errorId = `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    return {
      hasError: true,
      error,
      errorId,
    }
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { onError, trackingId, level = 'component', context } = this.props
    const errorId =
      this.state.errorId ||
      `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    // Log structured error
    logger.error('Error Boundary caught error', error, {
      component: 'ErrorBoundary',
      trackingId,
      errorId,
      level,
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
      componentStack: errorInfo.componentStack,
      context,
      retryCount: this.state.retryCount,
    })

    // Update state with error info
    this.setState({
      errorInfo,
      errorId,
    })

    // Call custom error handler
    if (onError) {
      onError(error, errorInfo, errorId)
    }

    // Report to external service (if configured)
    this.reportError(error, errorInfo, errorId)
  }

  override componentDidUpdate(prevProps: ErrorBoundaryProps) {
    const { resetOnPropsChange, resetKeys } = this.props
    const { hasError } = this.state

    if (hasError && resetOnPropsChange) {
      if (resetKeys) {
        const hasResetKeyChanged = resetKeys.some(
          (key, index) => key !== prevProps.resetKeys?.[index]
        )
        if (hasResetKeyChanged) {
          this.resetErrorBoundary()
        }
      }
    }
  }

  override componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId)
    }
  }

  private reportError = async (
    error: Error,
    errorInfo: ErrorInfo,
    errorId: string
  ) => {
    const { reportEndpoint, trackingId, level, context } = this.props

    if (reportEndpoint) {
      try {
        await fetch(reportEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            errorId,
            trackingId,
            level,
            error: {
              name: error.name,
              message: error.message,
              stack: error.stack,
            },
            errorInfo: {
              componentStack: errorInfo.componentStack,
            },
            context,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href,
          }),
        })
      } catch (reportError) {
        logger.error('Failed to report error', reportError, {
          component: 'ErrorBoundary',
          originalErrorId: errorId,
          reportError:
            reportError instanceof Error
              ? reportError.message
              : String(reportError),
        })
      }
    }
  }

  private resetErrorBoundary = () => {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId)
    }

    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: 0,
    })
  }

  private retry = () => {
    const { maxRetries = 3 } = this.props
    const { retryCount } = this.state

    if (retryCount >= maxRetries) {
      logger.warn('Max retries reached', {
        component: 'ErrorBoundary',
        errorId: this.state.errorId,
        retryCount,
        maxRetries,
      })
      return
    }

    logger.info('Retrying after error', {
      component: 'ErrorBoundary',
      errorId: this.state.errorId,
      retryCount: retryCount + 1,
    })

    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: retryCount + 1,
    })
  }

  private report = () => {
    const { error, errorInfo, errorId } = this.state
    if (error && errorInfo && errorId) {
      this.reportError(error, errorInfo, errorId)
    }
  }

  override render() {
    const {
      children,
      fallback: CustomFallback,
      maxRetries = 3,
      showReportButton = true,
      level = 'component',
      context,
    } = this.props
    const { hasError, error, errorInfo, errorId, retryCount } = this.state

    if (hasError && error && errorInfo && errorId) {
      const canRetry = retryCount < maxRetries
      const canReport = showReportButton && !!this.props.reportEndpoint

      if (CustomFallback) {
        return (
          <CustomFallback
            error={error}
            errorInfo={errorInfo}
            errorId={errorId}
            retryCount={retryCount}
            onRetry={this.retry}
            onReport={this.report}
            canRetry={canRetry}
            canReport={canReport}
            level={level}
            context={context}
          />
        )
      }

      return (
        <DefaultErrorFallback
          error={error}
          errorInfo={errorInfo}
          errorId={errorId}
          retryCount={retryCount}
          onRetry={this.retry}
          onReport={this.report}
          canRetry={canRetry}
          canReport={canReport}
          level={level}
          context={context}
        />
      )
    }

    return children
  }
}

// Default fallback UI component
const DefaultErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  errorId,
  retryCount,
  onRetry,
  onReport,
  canRetry,
  canReport,
  level,
}) => {
  const getErrorTitle = () => {
    switch (level) {
      case 'page':
        return 'Oops! Something went wrong'
      case 'feature':
        return 'Feature unavailable'
      case 'component':
      default:
        return 'Component error'
    }
  }

  const getErrorDescription = () => {
    switch (level) {
      case 'page':
        return 'We encountered an unexpected error. Please try refreshing the page or contact support if the problem persists.'
      case 'feature':
        return 'This feature is temporarily unavailable. Please try again later.'
      case 'component':
      default:
        return 'A component failed to render properly. You can try again or continue using other parts of the application.'
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto mt-8" variant="outline">
      <CardHeader align="center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
          <svg
            className="w-6 h-6 text-destructive"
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
        </div>
        <CardTitle size="lg">{getErrorTitle()}</CardTitle>
        <CardDescription>{getErrorDescription()}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            Technical Details
          </summary>
          <div className="mt-2 p-3 bg-muted rounded-md">
            <p className="font-mono text-xs break-all">
              <strong>Error ID:</strong> {errorId}
            </p>
            <p className="font-mono text-xs break-all mt-1">
              <strong>Error:</strong> {error.message}
            </p>
            {retryCount > 0 && (
              <p className="font-mono text-xs break-all mt-1">
                <strong>Retry Count:</strong> {retryCount}
              </p>
            )}
          </div>
        </details>
      </CardContent>

      <CardFooter align="center" className="gap-2">
        {canRetry && (
          <Button onClick={onRetry} size="sm">
            Try Again
          </Button>
        )}
        {canReport && (
          <Button onClick={onReport} variant="outline" size="sm">
            Report Issue
          </Button>
        )}
        <Button
          onClick={() => window.location.reload()}
          variant="ghost"
          size="sm"
        >
          Refresh Page
        </Button>
      </CardFooter>
    </Card>
  )
}

// Hook for using error boundary programmatically
export const useErrorHandler = () => {
  return (error: Error, errorInfo?: ErrorInfo) => {
    const errorId = `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    logger.error('Manual error reported', error, {
      component: 'useErrorHandler',
      errorId,
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
      errorInfo,
    })

    throw error // Re-throw to be caught by nearest error boundary
  }
}

// Utility to create Result from error boundary
export const createErrorResult = <T,>(
  error: Error,
  errorId: string
): Result<T, string> => {
  logger.error('Creating error result', error, {
    component: 'createErrorResult',
    errorId,
    errorMessage: error.message,
  })

  return Result.failure(`Error ${errorId}: ${error.message}`)
}

export default ErrorBoundary
export type { ErrorBoundaryProps, ErrorFallbackProps }
