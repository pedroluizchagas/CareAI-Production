'use client'

import React, { useRef, useEffect } from 'react'
import { cn } from '../../../utils/cn'
import { ChatMessage } from '../../molecules/ChatMessage/ChatMessage'
import { MessageInput } from '../../molecules/MessageInput/MessageInput'
import { QuickActions } from '../../molecules/QuickActions/QuickActions'
import { ErrorAlert } from '../../molecules/ErrorAlert/ErrorAlert'
import { LoadingSpinner } from '../../atoms/LoadingSpinner/LoadingSpinner'
import { Text } from '../../atoms/Text/Text'
import { Avatar } from '../../atoms/Avatar/Avatar'
import type { QuickAction } from '../../molecules/QuickActions/QuickActions'

export interface ChatMessage {
  id: string
  content: string
  role: 'user' | 'assistant' | 'system'
  timestamp: Date
  status: 'sending' | 'sent' | 'delivered' | 'error'
  metadata?: Record<string, unknown>
}

export interface ChatContainerProps {
  /** List of chat messages */
  messages: ChatMessage[]
  /** Current input value */
  inputValue: string
  /** Input change handler */
  onInputChange: (value: string) => void
  /** Message send handler */
  onSendMessage: (message: string) => void
  /** Quick action click handler */
  onQuickActionClick?: (action: QuickAction) => void
  /** Loading state */
  isLoading?: boolean
  /** Error message */
  error?: string | null
  /** Error dismiss handler */
  onErrorDismiss?: () => void
  /** Retry handler for errors */
  onRetry?: () => void
  /** Quick actions to display when no messages */
  quickActions?: QuickAction[]
  /** Placeholder text for input */
  inputPlaceholder?: string
  /** Welcome message configuration */
  welcomeMessage?: {
    title: string
    subtitle: string
    avatar?: {
      src?: string
      fallback?: string
    }
  }
  /** Additional CSS classes */
  className?: string
}

/**
 * ChatContainer component - Organism level component that manages the entire chat interface
 *
 * Features:
 * - Complete chat interface with messages, input, and quick actions
 * - Auto-scroll to latest messages
 * - Welcome screen for empty states
 * - Error handling with retry functionality
 * - Loading states management
 * - Quick actions integration
 * - Responsive design
 *
 * @example
 * ```tsx
 * <ChatContainer
 *   messages={messages}
 *   inputValue={inputValue}
 *   onInputChange={setInputValue}
 *   onSendMessage={handleSendMessage}
 *   onQuickActionClick={handleQuickAction}
 *   isLoading={isLoading}
 *   error={error}
 *   welcomeMessage={{
 *     title: "Olá! Eu sou o CareAI",
 *     subtitle: "Como posso te ajudar hoje?"
 *   }}
 * />
 * ```
 */
export const ChatContainer: React.FC<ChatContainerProps> = ({
  messages,
  inputValue,
  onInputChange,
  onSendMessage,
  onQuickActionClick,
  isLoading = false,
  error = null,
  onErrorDismiss,
  onRetry,
  quickActions = [],
  inputPlaceholder = 'Digite sua mensagem...',
  welcomeMessage = {
    title: 'Olá! Eu sou o CareAI',
    subtitle: 'Seu assistente pessoal inteligente. Como posso te ajudar hoje?',
  },
  className,
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'end',
      })
    }
  }, [messages, isLoading])

  const handleSendMessage = (message: string) => {
    onSendMessage(message)
  }

  const handleQuickAction = (action: QuickAction) => {
    if (onQuickActionClick) {
      onQuickActionClick(action)
    } else {
      // Fallback: use the action value as a message
      onSendMessage(action.value)
    }
  }

  const showWelcomeScreen = messages.length === 0 && !isLoading
  const hasMessages = messages.length > 0

  return (
    <div className={cn('flex flex-col h-full bg-gray-50', className)}>
      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-4 py-6 scroll-smooth"
      >
        {/* Welcome Screen */}
        {showWelcomeScreen && (
          <div className="max-w-2xl mx-auto text-center space-y-8">
            {/* Welcome Avatar */}
            <div className="flex justify-center">
              <Avatar
                {...(welcomeMessage.avatar?.src && {
                  src: welcomeMessage.avatar.src,
                })}
                fallback={welcomeMessage.avatar?.fallback || '🤖'}
                variant="primary"
                size="2xl"
                className="shadow-lg"
              />
            </div>

            {/* Welcome Text */}
            <div className="space-y-2">
              <Text variant="heading-2" color="primary" align="center">
                {welcomeMessage.title}
              </Text>
              <Text
                variant="body-lg"
                color="secondary"
                align="center"
                className="max-w-lg mx-auto"
              >
                {welcomeMessage.subtitle}
              </Text>
            </div>

            {/* Quick Actions */}
            {quickActions.length > 0 && (
              <QuickActions
                actions={quickActions}
                onActionClick={handleQuickAction}
                isLoading={isLoading}
                variant="grid"
                className="max-w-lg mx-auto"
              />
            )}
          </div>
        )}

        {/* Messages */}
        {hasMessages && (
          <div className="max-w-4xl mx-auto space-y-1">
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                id={message.id}
                content={message.content}
                role={message.role}
                timestamp={message.timestamp}
                status={message.status}
                {...(message.metadata && { metadata: message.metadata as any })}
              />
            ))}
          </div>
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex justify-start mb-4 max-w-4xl mx-auto">
            <div className="flex items-center gap-3">
              <Avatar fallback="🤖" variant="secondary" size="sm" />
              <div className="bg-white border shadow-sm rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex items-center gap-2">
                  <LoadingSpinner size="sm" color="gray" />
                  <Text variant="body-sm" color="secondary">
                    Digitando...
                  </Text>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Error Alert */}
      {error && (
        <div className="px-4 pb-2">
          <ErrorAlert
            variant="error"
            message={error}
            dismissible
            {...(onErrorDismiss && { onDismiss: onErrorDismiss })}
            {...(onRetry && { onRetry })}
            retryLabel="Tentar Novamente"
          />
        </div>
      )}

      {/* Message Input */}
      <MessageInput
        value={inputValue}
        onChange={onInputChange}
        onSend={handleSendMessage}
        placeholder={inputPlaceholder}
        isLoading={isLoading}
        maxLength={1000}
        className="border-t border-gray-200"
      />
    </div>
  )
}

ChatContainer.displayName = 'ChatContainer'
