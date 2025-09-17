// Organism components - Complex UI sections that combine molecules and atoms
export { ChatContainer } from './ChatContainer/ChatContainer'
export { AppHeader } from './AppHeader/AppHeader'
export { ErrorBoundary } from './ErrorBoundary/ErrorBoundary'

// Re-export types
export type {
  ChatContainerProps,
  ChatMessage,
} from './ChatContainer/ChatContainer'
export type { AppHeaderProps } from './AppHeader/AppHeader'
export type {
  ErrorBoundaryProps,
  ErrorFallbackProps,
} from './ErrorBoundary/ErrorBoundary'
