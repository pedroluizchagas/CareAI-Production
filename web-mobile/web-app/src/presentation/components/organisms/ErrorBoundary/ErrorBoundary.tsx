'use client'

import React, { Component, ReactNode } from 'react'
import { Text } from '../../atoms/Text/Text'

import { ErrorAlert } from '../../molecules/ErrorAlert/ErrorAlert'

export interface ErrorBoundaryProps {
  /** Child components */
  children: ReactNode
  /** Custom fallback component */
  fallback?: React.ComponentType<ErrorFallbackProps>
  /** Error handler callback */
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
  /** Whether to show error details in development */
  showErrorDetails?: boolean
}

export interface ErrorFallbackProps {
  /** The error that occurred */
  error: Error
  /** React error info */
  errorInfo: React.ErrorInfo | null
  /** Function to reset the error state */
  resetError: () => void
  /** Whether to show error details */
  showDetails?: boolean
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: React.ErrorInfo | null
}

/**
 * ErrorBoundary component - Organism level component for handling JavaScript errors
 *
 * Features:
 * - Catches JavaScript errors anywhere in child component tree
 * - Logs error information for debugging
 * - Displays fallback UI when errors occur
 * - Provides error reset functionality
 * - Development vs production error display
 * - Custom fallback component support
 *
 * @example
 * ```tsx
 * <ErrorBoundary
 *   onError={(error, errorInfo) => {
 *     console.error('Error caught by boundary:', error)
 *     // Send to error reporting service
 *   }}
 *   showErrorDetails={process.env.NODE_ENV === 'development'}
 * >
 *   <App />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    }
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    }
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    })

    // Call error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }

    // Log error in development
    if (process.env.NODE_ENV === 'development') {
      console.group('🚨 Error Boundary Caught Error')
      console.error('Error:', error)
      console.error('Error Info:', errorInfo)
      console.error('Component Stack:', errorInfo.componentStack)
      console.groupEnd()
    }
  }

  resetError = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    })
  }

  override render() {
    if (this.state.hasError) {
      const { fallback: FallbackComponent } = this.props

      if (FallbackComponent) {
        return (
          <FallbackComponent
            error={this.state.error!}
            errorInfo={this.state.errorInfo}
            resetError={this.resetError}
            showDetails={this.props.showErrorDetails ?? false}
          />
        )
      }

      return (
        <DefaultErrorFallback
          error={this.state.error!}
          errorInfo={this.state.errorInfo}
          resetError={this.resetError}
          showDetails={this.props.showErrorDetails ?? false}
        />
      )
    }

    return this.props.children
  }
}

/**
 * Default error fallback component
 */
const DefaultErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  errorInfo,
  resetError,
  showDetails = false,
}) => {
  const handleReload = () => {
    window.location.reload()
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full space-y-6">
        {/* Error Alert */}
        <ErrorAlert
          variant="error"
          title="Algo deu errado"
          message="Ocorreu um erro inesperado. Nossa equipe foi notificada e está trabalhando para resolver o problema."
          dismissible={false}
          actions={[
            {
              label: 'Tentar Novamente',
              onClick: resetError,
              variant: 'primary',
            },
            {
              label: 'Recarregar Página',
              onClick: handleReload,
              variant: 'outline',
            },
          ]}
        />

        {/* Error Details (Development Only) */}
        {showDetails && (
          <div className="bg-white border rounded-lg p-4 space-y-4">
            <Text variant="heading-6" color="error">
              Detalhes do Erro (Desenvolvimento)
            </Text>

            <div className="space-y-2">
              <Text variant="label-md" color="secondary">
                Mensagem:
              </Text>
              <Text
                variant="body-sm"
                className="font-mono bg-gray-100 p-2 rounded"
              >
                {error.message}
              </Text>
            </div>

            {error.stack && (
              <div className="space-y-2">
                <Text variant="label-md" color="secondary">
                  Stack Trace:
                </Text>
                <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto max-h-32">
                  {error.stack}
                </pre>
              </div>
            )}

            {errorInfo?.componentStack && (
              <div className="space-y-2">
                <Text variant="label-md" color="secondary">
                  Component Stack:
                </Text>
                <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto max-h-32">
                  {errorInfo.componentStack}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Contact Support */}
        <div className="text-center">
          <Text variant="body-sm" color="tertiary">
            Se o problema persistir, entre em contato com nosso suporte.
          </Text>
        </div>
      </div>
    </div>
  )
}

// Note: DisplayName is not supported on class components in TypeScript
