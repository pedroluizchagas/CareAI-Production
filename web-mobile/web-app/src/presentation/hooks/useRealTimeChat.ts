'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { WebSocketChatService } from '../../infrastructure/services/WebSocketChatService'

export interface ChatMessage {
  id: string
  content: string
  role: 'user' | 'assistant' | 'system'
  timestamp: Date
  status: 'sending' | 'sent' | 'delivered' | 'error'
  metadata?: Record<string, unknown>
}

export interface UseRealTimeChatProps {
  userId: string
  authToken?: string
  autoConnect?: boolean
}

export function useRealTimeChat({
  userId,
  authToken,
  autoConnect = true,
}: UseRealTimeChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const wsService = useRef<WebSocketChatService | null>(null)
  const unsubscribeMessage = useRef<(() => void) | null>(null)
  const unsubscribeConnection = useRef<(() => void) | null>(null)

  // Initialize WebSocket service
  useEffect(() => {
    wsService.current = new WebSocketChatService()

    return () => {
      if (wsService.current) {
        wsService.current.disconnect()
      }
    }
  }, [])

  // Handle incoming messages
  const handleMessage = useCallback((data: any) => {
    console.log('📨 Received message from chat-gateway:', data)

    const newMessage: ChatMessage = {
      id: data.id || crypto.randomUUID(),
      content: data.content || data.message || '',
      role: data.role || 'assistant',
      timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
      status: 'delivered',
      metadata: data.metadata,
    }

    setMessages((prev) => [...prev, newMessage])
  }, [])

  // Handle connection changes
  const handleConnectionChange = useCallback((connected: boolean) => {
    setIsConnected(connected)
    setIsConnecting(false)

    if (!connected) {
      setError('Conexão perdida com o servidor de chat')
    } else {
      setError(null)
    }
  }, [])

  // Connect to WebSocket
  const connect = useCallback(async () => {
    if (!wsService.current || isConnecting) return

    try {
      setIsConnecting(true)
      setError(null)

      await wsService.current.connect(userId, authToken)

      // Subscribe to events
      unsubscribeMessage.current = wsService.current.onMessage(handleMessage)
      unsubscribeConnection.current = wsService.current.onConnectionChange(
        handleConnectionChange
      )

      setIsConnected(true)
      console.log('✅ Connected to chat-gateway WebSocket')
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Falha ao conectar'
      setError(errorMessage)
      console.error('❌ Failed to connect to chat-gateway:', error)
    } finally {
      setIsConnecting(false)
    }
  }, [userId, authToken, handleMessage, handleConnectionChange, isConnecting])

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    if (wsService.current) {
      wsService.current.disconnect()
    }

    // Cleanup subscriptions
    if (unsubscribeMessage.current) {
      unsubscribeMessage.current()
      unsubscribeMessage.current = null
    }

    if (unsubscribeConnection.current) {
      unsubscribeConnection.current()
      unsubscribeConnection.current = null
    }

    setIsConnected(false)
    setIsConnecting(false)
  }, [])

  // Send message
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || !wsService.current?.isConnected) {
      console.warn('⚠️ Cannot send message: WebSocket not connected')
      return
    }

    const tempMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      content,
      role: 'user',
      timestamp: new Date(),
      status: 'sending',
    }

    // Add optimistic message
    setMessages((prev) => [...prev, tempMessage])

    try {
      wsService.current.sendMessage({
        content,
        type: 'text',
        correlation_id: tempMessage.id,
      })

      // Update message status
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempMessage.id ? { ...msg, status: 'sent' as const } : msg
        )
      )
    } catch (error) {
      // Update message with error status
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempMessage.id ? { ...msg, status: 'error' as const } : msg
        )
      )

      const errorMessage =
        error instanceof Error ? error.message : 'Erro ao enviar mensagem'
      setError(errorMessage)
    }
  }, [])

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect && userId && !isConnected && !isConnecting) {
      connect()
    }
  }, [autoConnect, userId, isConnected, isConnecting, connect])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect()
    }
  }, [disconnect])

  return {
    messages,
    isConnected,
    isConnecting,
    error,
    sendMessage,
    connect,
    disconnect,
    clearError: useCallback(() => setError(null), []),
    clearMessages: useCallback(() => setMessages([]), []),
  }
}
