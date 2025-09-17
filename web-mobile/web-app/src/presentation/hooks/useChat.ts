'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { Message } from '../../domain/entities/Message'
import { Conversation } from '../../domain/entities/Conversation'

import { UserId } from '../../domain/value-objects/UserId'
import { SendMessageUseCase } from '../../application/use-cases/chat/SendMessageUseCase'
import { CreateConversationUseCase } from '../../application/use-cases/chat/CreateConversationUseCase'

export interface ChatMessage {
  id: string
  content: string
  role: 'user' | 'assistant' | 'system'
  timestamp: Date
  status: 'sending' | 'sent' | 'delivered' | 'error'
  metadata?: Record<string, unknown>
}

export interface ChatState {
  messages: ChatMessage[]
  conversation: Conversation | null
  isLoading: boolean
  error: string | null
}

export interface UseChatProps {
  userId: UserId
  sendMessageUseCase: SendMessageUseCase
  createConversationUseCase: CreateConversationUseCase
}

export function useChat({
  userId,
  sendMessageUseCase,
  createConversationUseCase,
}: UseChatProps) {
  const [state, setState] = useState<ChatState>({
    messages: [],
    conversation: null,
    isLoading: false,
    error: null,
  })

  const abortControllerRef = useRef<AbortController | null>(null)

  const mapMessageToUI = useCallback(
    (message: Message): ChatMessage => ({
      id: message.id.value,
      content: message.content,
      role: message.role,
      timestamp: message.createdAt,
      status: message.status,
      ...(message.metadata && { metadata: message.metadata }),
    }),
    []
  )

  const startNewConversation = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }))

      const result = await createConversationUseCase.execute({
        userId,
        title: 'Nova Conversa',
      })

      setState((prev) => ({
        ...prev,
        conversation: result.conversation,
        messages: [],
        isLoading: false,
      }))

      return result.conversation
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        isLoading: false,
      }))
      throw error
    }
  }, [userId, createConversationUseCase])

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim()) return

      // Cancel any ongoing request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      abortControllerRef.current = new AbortController()

      try {
        // Ensure we have a conversation
        let conversation = state.conversation
        if (!conversation) {
          conversation = await startNewConversation()
        }

        setState((prev) => ({ ...prev, isLoading: true, error: null }))

        // Add optimistic user message
        const tempUserMessage: ChatMessage = {
          id: `temp-${Date.now()}`,
          content,
          role: 'user',
          timestamp: new Date(),
          status: 'sending',
        }

        setState((prev) => ({
          ...prev,
          messages: [...prev.messages, tempUserMessage],
        }))

        // Send message through use case
        const result = await sendMessageUseCase.execute({
          conversationId: conversation.id,
          userId,
          content,
        })

        // Replace optimistic message with real ones
        const userMessage = mapMessageToUI(result.userMessage)
        const assistantMessage = mapMessageToUI(result.assistantMessage)

        setState((prev) => ({
          ...prev,
          messages: [
            ...prev.messages.filter((m) => m.id !== tempUserMessage.id),
            userMessage,
            assistantMessage,
          ],
          isLoading: false,
        }))
      } catch (error) {
        // Remove optimistic message on error
        setState((prev) => ({
          ...prev,
          messages: prev.messages.filter((m) => m.status !== 'sending'),
          error:
            error instanceof Error ? error.message : 'Erro ao enviar mensagem',
          isLoading: false,
        }))
      }
    },
    [
      state.conversation,
      userId,
      sendMessageUseCase,
      startNewConversation,
      mapMessageToUI,
    ]
  )

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  return {
    ...state,
    sendMessage,
    startNewConversation,
    clearError: useCallback(() => {
      setState((prev) => ({ ...prev, error: null }))
    }, []),
  }
}
