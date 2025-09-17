'use client'

import React from 'react'
import { cn } from '../../../utils/cn'
import { AppHeader } from '../../organisms/AppHeader/AppHeader'
import { ChatContainer } from '../../organisms/ChatContainer/ChatContainer'
import { ErrorBoundary } from '../../organisms/ErrorBoundary/ErrorBoundary'
import type { AppHeaderProps } from '../../organisms/AppHeader/AppHeader'
import type { ChatContainerProps } from '../../organisms/ChatContainer/ChatContainer'

export interface ChatPageTemplateProps {
  /** Header configuration */
  header: Omit<AppHeaderProps, 'className'>
  /** Chat container configuration */
  chat: Omit<ChatContainerProps, 'className'>
  /** Whether to show header */
  showHeader?: boolean
  /** Additional CSS classes */
  className?: string
  /** Error boundary configuration */
  errorBoundary?: {
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void
    showErrorDetails?: boolean
  }
}

/**
 * ChatPageTemplate component - Template level component for chat page layout
 *
 * Features:
 * - Complete page layout with header and chat
 * - Error boundary integration
 * - Responsive design
 * - Clean separation of concerns
 * - Enterprise-level structure
 *
 * @example
 * ```tsx
 * <ChatPageTemplate
 *   header={{
 *     title: "CareAI",
 *     subtitle: "Seu assistente pessoal",
 *     onNewConversation: handleNewChat
 *   }}
 *   chat={{
 *     messages: messages,
 *     inputValue: inputValue,
 *     onInputChange: setInputValue,
 *     onSendMessage: handleSendMessage,
 *     isLoading: isLoading
 *   }}
 * />
 * ```
 */
export const ChatPageTemplate: React.FC<ChatPageTemplateProps> = ({
  header,
  chat,
  showHeader = true,
  className,
  errorBoundary,
}) => {
  return (
    <ErrorBoundary
      {...(errorBoundary?.onError && { onError: errorBoundary.onError })}
      {...(errorBoundary?.showErrorDetails !== undefined && {
        showErrorDetails: errorBoundary.showErrorDetails,
      })}
    >
      <div className={cn('h-screen flex flex-col bg-gray-50', className)}>
        {/* Header */}
        {showHeader && <AppHeader {...header} className="flex-shrink-0" />}

        {/* Main Chat Area */}
        <main className="flex-1 min-h-0">
          <ChatContainer {...chat} className="h-full" />
        </main>
      </div>
    </ErrorBoundary>
  )
}

ChatPageTemplate.displayName = 'ChatPageTemplate'
