/**
 * Real WebSocket Chat Service
 * Connects to Go chat-gateway backend on port 4000
 */
export class WebSocketChatService {
  private ws: WebSocket | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectInterval = 1000
  private messageQueue: any[] = []
  private eventHandlers: Map<string, Function[]> = new Map()

  constructor(
    private readonly url = process.env['NEXT_PUBLIC_CHAT_GATEWAY_URL'] ||
      'ws://localhost:4000/ws'
  ) {}

  connect(userId: string, authToken?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Close existing connection
        if (this.ws) {
          this.ws.close()
        }

        // Build WebSocket URL with auth
        const wsUrl = new URL(this.url)
        wsUrl.searchParams.set('user_id', userId)
        if (authToken) {
          wsUrl.searchParams.set('token', authToken)
        }

        this.ws = new WebSocket(wsUrl.toString())

        this.ws.onopen = () => {
          console.log('✅ WebSocket connected to chat-gateway')
          this.reconnectAttempts = 0
          this.processMessageQueue()
          resolve()
        }

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            this.handleMessage(data)
          } catch (error) {
            console.error('❌ Error parsing WebSocket message:', error)
          }
        }

        this.ws.onclose = (event) => {
          console.log('🔌 WebSocket disconnected:', event.code, event.reason)
          this.handleReconnect()
        }

        this.ws.onerror = (error) => {
          console.error('❌ WebSocket error:', error)
          reject(error)
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  sendMessage(message: {
    content: string
    type: 'text' | 'voice'
    correlation_id?: string
  }): void {
    const payload = {
      id: crypto.randomUUID(),
      content: message.content,
      type: message.type,
      timestamp: new Date().toISOString(),
      correlation_id: message.correlation_id || crypto.randomUUID(),
    }

    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload))
    } else {
      // Queue message for when connection is ready
      this.messageQueue.push(payload)
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
        console.warn('⚠️ WebSocket not connected, attempting to reconnect...')
      }
    }
  }

  onMessage(callback: (message: any) => void): () => void {
    const handlers = this.eventHandlers.get('message') || []
    handlers.push(callback)
    this.eventHandlers.set('message', handlers)

    // Return unsubscribe function
    return () => {
      const currentHandlers = this.eventHandlers.get('message') || []
      const index = currentHandlers.indexOf(callback)
      if (index > -1) {
        currentHandlers.splice(index, 1)
      }
    }
  }

  onConnectionChange(callback: (connected: boolean) => void): () => void {
    const handlers = this.eventHandlers.get('connection') || []
    handlers.push(callback)
    this.eventHandlers.set('connection', handlers)

    return () => {
      const currentHandlers = this.eventHandlers.get('connection') || []
      const index = currentHandlers.indexOf(callback)
      if (index > -1) {
        currentHandlers.splice(index, 1)
      }
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close(1000, 'Client disconnecting')
      this.ws = null
    }
  }

  private handleMessage(data: any): void {
    const handlers = this.eventHandlers.get('message') || []
    handlers.forEach((handler) => {
      try {
        handler(data)
      } catch (error) {
        console.error('❌ Error in message handler:', error)
      }
    })
  }

  private handleReconnect(): void {
    const handlers = this.eventHandlers.get('connection') || []
    handlers.forEach((handler) => handler(false))

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      const delay =
        this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1)

      console.log(
        `🔄 Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`
      )

      setTimeout(() => {
        // Note: Would need to store userId and token for reconnection
        // this.connect(storedUserId, storedToken)
      }, delay)
    } else {
      console.error('❌ Max reconnection attempts reached')
    }
  }

  private processMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift()
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(message))
      }
    }
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }
}
