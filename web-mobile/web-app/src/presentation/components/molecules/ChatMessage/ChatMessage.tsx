'use client'

import React, { useState } from 'react'
import { cn } from '../../../utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  SpeakerWaveIcon,
  ClipboardDocumentIcon,
  HeartIcon,
  ChatBubbleOvalLeftEllipsisIcon,
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'

export interface ChatMessageProps {
  /** Message unique identifier */
  id: string
  /** Message content */
  content: string
  /** Message role */
  role: 'user' | 'assistant' | 'system'
  /** Message timestamp */
  timestamp: Date
  /** Message status */
  status?: 'sending' | 'sent' | 'delivered' | 'error'
  /** Message metadata */
  metadata?: {
    intent?: string
    confidence?: number
    processingTime?: number
    model?: string
  }
  /** Avatar configuration */
  avatar?: {
    src?: string
    alt?: string
    fallback?: string
  }
  /** Additional CSS classes */
  className?: string
  /** Retry handler for failed messages */
  onRetry?: () => void
  /** Copy handler */
  onCopy?: (content: string) => void
  /** Like handler */
  onLike?: (messageId: string) => void
  /** Voice playback handler */
  onPlayVoice?: (content: string) => void
  /** Whether message is liked */
  isLiked?: boolean
  /** Whether message is being processed */
  isProcessing?: boolean
}

/**
 * ChatMessage component - Premium message display with advanced features
 *
 * Features:
 * - Glass morphism design with role-based styling
 * - Smooth animations and micro-interactions
 * - Message status indicators with loading states
 * - Interactive actions (copy, like, voice, retry)
 * - Responsive design with touch optimization
 * - Accessibility compliant
 * - Advanced typography with gradient effects
 * - Processing indicators with shimmer effects
 *
 * @example
 * ```tsx
 * <ChatMessage
 *   id="msg-1"
 *   content="Como posso ajudar você hoje?"
 *   role="assistant"
 *   timestamp={new Date()}
 *   status="delivered"
 *   onCopy={handleCopy}
 *   onLike={handleLike}
 * />
 * ```
 */
export const ChatMessage: React.FC<ChatMessageProps> = ({
  id,
  content,
  role,
  timestamp,
  status = 'delivered',
  metadata,
  avatar,
  className,
  onRetry,
  onCopy,
  onLike,
  onPlayVoice,
  isLiked = false,
  isProcessing = false,
}) => {
  const [showActions, setShowActions] = useState(false)
  const [isCopied, setIsCopied] = useState(false)

  const isUser = role === 'user'
  const isAssistant = role === 'assistant'
  const isSystem = role === 'system'

  const handleCopy = async () => {
    if (!onCopy) return

    try {
      await navigator.clipboard.writeText(content)
      onCopy(content)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy message:', error)
    }
  }

  const handleLike = () => {
    if (onLike) {
      onLike(id)
    }
  }

  const handlePlayVoice = () => {
    if (onPlayVoice) {
      onPlayVoice(content)
    }
  }

  const getStatusIcon = () => {
    switch (status) {
      case 'sending':
        return <ClockIcon className="h-4 w-4 text-gray-400 animate-pulse" />
      case 'sent':
        return <CheckIcon className="h-4 w-4 text-gray-400" />
      case 'delivered':
        return (
          <div className="flex">
            <CheckIcon className="h-4 w-4 text-brand-500" />
            <CheckIcon className="h-4 w-4 text-brand-500 -ml-2" />
          </div>
        )
      case 'error':
        return <ExclamationTriangleIcon className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }

  const getMessageClasses = () => {
    if (isUser) {
      return 'message-user ml-auto'
    } else if (isAssistant) {
      return 'message-assistant mr-auto'
    } else {
      return 'message-system mx-auto'
    }
  }

  const getAvatar = () => {
    if (avatar?.src) {
      return (
        <img
          src={avatar.src}
          alt={avatar.alt || `${role} avatar`}
          className="w-8 h-8 rounded-full object-cover"
        />
      )
    }

    const fallback =
      avatar?.fallback || (isUser ? '👤' : isAssistant ? '🤖' : '⚙️')

    return (
      <div
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold',
          isUser && 'bg-brand-500 text-white',
          isAssistant && 'bg-emerald-500 text-white',
          isSystem && 'bg-gray-500 text-white'
        )}
      >
        {fallback}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.5,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn(
        'group relative flex items-start space-x-3 max-w-4xl',
        isUser && 'flex-row-reverse space-x-reverse',
        className
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Avatar */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="flex-shrink-0"
      >
        {getAvatar()}
      </motion.div>

      {/* Message content */}
      <div
        className={cn('flex-1 min-w-0', isUser && 'flex flex-col items-end')}
      >
        {/* Message bubble */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className={cn(
            'relative px-4 py-3 max-w-lg',
            getMessageClasses(),
            'backdrop-blur-sm border transition-all duration-300 group-hover:shadow-lg',
            isProcessing && 'animate-pulse'
          )}
        >
          {/* Processing shimmer effect */}
          <AnimatePresence>
            {isProcessing && (
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                exit={{ x: '100%' }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              />
            )}
          </AnimatePresence>

          {/* Message text */}
          <div
            className={cn(
              'text-sm leading-relaxed',
              isUser && 'text-white',
              isAssistant && 'text-white',
              isSystem && 'text-gray-700'
            )}
          >
            {content}
          </div>

          {/* Metadata for assistant messages */}
          {isAssistant && metadata && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ delay: 0.5, duration: 0.3 }}
              className="mt-2 pt-2 border-t border-white/20 text-xs text-white/70"
            >
              {metadata.intent && (
                <div className="flex items-center space-x-1">
                  <ChatBubbleOvalLeftEllipsisIcon className="h-3 w-3" />
                  <span>Intent: {metadata.intent}</span>
                  {metadata.confidence && (
                    <span className="ml-2 opacity-60">
                      ({Math.round(metadata.confidence * 100)}%)
                    </span>
                  )}
                </div>
              )}
              {metadata.processingTime && (
                <div className="mt-1 opacity-60">
                  Processado em {metadata.processingTime}ms
                </div>
              )}
            </motion.div>
          )}
        </motion.div>

        {/* Message actions */}
        <AnimatePresence>
          {showActions && !isProcessing && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'flex items-center space-x-1 mt-2',
                isUser && 'justify-end'
              )}
            >
              {/* Copy button */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleCopy}
                className="p-1.5 rounded-lg bg-white/80 backdrop-blur-sm border border-white/20 shadow-soft hover:shadow-medium transition-all duration-200"
                aria-label="Copiar mensagem"
              >
                <ClipboardDocumentIcon
                  className={cn(
                    'h-4 w-4 transition-colors duration-200',
                    isCopied ? 'text-emerald-500' : 'text-gray-600'
                  )}
                />
              </motion.button>

              {/* Like button (only for assistant messages) */}
              {isAssistant && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleLike}
                  className="p-1.5 rounded-lg bg-white/80 backdrop-blur-sm border border-white/20 shadow-soft hover:shadow-medium transition-all duration-200"
                  aria-label={isLiked ? 'Remover curtida' : 'Curtir mensagem'}
                >
                  {isLiked ? (
                    <HeartSolidIcon className="h-4 w-4 text-red-500" />
                  ) : (
                    <HeartIcon className="h-4 w-4 text-gray-600" />
                  )}
                </motion.button>
              )}

              {/* Voice playback button */}
              {onPlayVoice && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handlePlayVoice}
                  className="p-1.5 rounded-lg bg-white/80 backdrop-blur-sm border border-white/20 shadow-soft hover:shadow-medium transition-all duration-200"
                  aria-label="Reproduzir mensagem"
                >
                  <SpeakerWaveIcon className="h-4 w-4 text-gray-600" />
                </motion.button>
              )}

              {/* Retry button (only for error status) */}
              {status === 'error' && onRetry && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onRetry}
                  className="p-1.5 rounded-lg bg-red-500/80 backdrop-blur-sm border border-red-300/20 shadow-soft hover:shadow-medium transition-all duration-200"
                  aria-label="Tentar novamente"
                >
                  <ArrowPathIcon className="h-4 w-4 text-white" />
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Timestamp and status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.3 }}
          className={cn(
            'flex items-center space-x-2 mt-1 text-xs text-gray-500',
            isUser && 'justify-end'
          )}
        >
          <span>
            {timestamp.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          {isUser && getStatusIcon()}
        </motion.div>
      </div>
    </motion.div>
  )
}

ChatMessage.displayName = 'ChatMessage'
