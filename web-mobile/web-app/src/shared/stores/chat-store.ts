import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { devtools } from 'zustand/middleware'

interface Message {
  id: string
  content: string
  role: 'user' | 'assistant'
  timestamp: Date
  isLoading?: boolean
  error?: string
  metadata?: Record<string, any>
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
  isActive: boolean
}

interface ChatState {
  conversations: Conversation[]
  activeConversationId: string | null
  isLoading: boolean
  error: string | null
  isTyping: boolean
  connectionStatus: 'connected' | 'disconnected' | 'connecting'

  // Actions
  createConversation: (title?: string) => string
  setActiveConversation: (id: string) => void
  addMessage: (
    conversationId: string,
    message: Omit<Message, 'id' | 'timestamp'>
  ) => string
  updateMessage: (
    conversationId: string,
    messageId: string,
    updates: Partial<Message>
  ) => void
  deleteMessage: (conversationId: string, messageId: string) => void
  deleteConversation: (id: string) => void
  sendMessage: (content: string) => Promise<void>
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setTyping: (typing: boolean) => void
  setConnectionStatus: (
    status: 'connected' | 'disconnected' | 'connecting'
  ) => void
  clearHistory: () => void
  exportConversation: (id: string) => string
  importConversation: (data: string) => void
}

export const useChatStore = create<ChatState>()(
  devtools(
    persist(
      (set, get) => ({
        conversations: [],
        activeConversationId: null,
        isLoading: false,
        error: null,
        isTyping: false,
        connectionStatus: 'disconnected',

        createConversation: (title = 'Nova Conversa') => {
          const id = crypto.randomUUID()
          const conversation: Conversation = {
            id,
            title,
            messages: [],
            createdAt: new Date(),
            updatedAt: new Date(),
            isActive: true,
          }

          set(
            (state) => ({
              conversations: [...state.conversations, conversation],
              activeConversationId: id,
            }),
            false,
            'chat/createConversation'
          )

          return id
        },

        setActiveConversation: (id) => {
          set({ activeConversationId: id }, false, 'chat/setActiveConversation')
        },

        addMessage: (conversationId, messageData) => {
          const messageId = crypto.randomUUID()
          const message: Message = {
            id: messageId,
            timestamp: new Date(),
            ...messageData,
          }

          set(
            (state) => ({
              conversations: state.conversations.map((conv) =>
                conv.id === conversationId
                  ? {
                      ...conv,
                      messages: [...conv.messages, message],
                      updatedAt: new Date(),
                    }
                  : conv
              ),
            }),
            false,
            'chat/addMessage'
          )

          return messageId
        },

        updateMessage: (conversationId, messageId, updates) => {
          set(
            (state) => ({
              conversations: state.conversations.map((conv) =>
                conv.id === conversationId
                  ? {
                      ...conv,
                      messages: conv.messages.map((msg) =>
                        msg.id === messageId ? { ...msg, ...updates } : msg
                      ),
                      updatedAt: new Date(),
                    }
                  : conv
              ),
            }),
            false,
            'chat/updateMessage'
          )
        },

        deleteMessage: (conversationId, messageId) => {
          set(
            (state) => ({
              conversations: state.conversations.map((conv) =>
                conv.id === conversationId
                  ? {
                      ...conv,
                      messages: conv.messages.filter(
                        (msg) => msg.id !== messageId
                      ),
                      updatedAt: new Date(),
                    }
                  : conv
              ),
            }),
            false,
            'chat/deleteMessage'
          )
        },

        deleteConversation: (id) => {
          set(
            (state) => ({
              conversations: state.conversations.filter(
                (conv) => conv.id !== id
              ),
              activeConversationId:
                state.activeConversationId === id
                  ? null
                  : state.activeConversationId,
            }),
            false,
            'chat/deleteConversation'
          )
        },

        sendMessage: async (content) => {
          const { activeConversationId, addMessage, updateMessage } = get()

          if (!activeConversationId) {
            const newConversationId = get().createConversation()
            set({ activeConversationId: newConversationId })
          }

          const conversationId = get().activeConversationId!

          // Add user message
          addMessage(conversationId, {
            content,
            role: 'user',
          })

          // Add loading assistant message
          const assistantMessageId = addMessage(conversationId, {
            content: '',
            role: 'assistant',
            isLoading: true,
          })

          set(
            { isLoading: true, isTyping: true },
            false,
            'chat/sendMessage/start'
          )

          try {
            // Aqui você faria a chamada para a API
            // const response = await chatService.sendMessage(content, conversationId)

            // Simular resposta
            setTimeout(() => {
              updateMessage(conversationId, assistantMessageId, {
                content: 'Esta é uma resposta simulada do assistente.',
                isLoading: false,
              })

              set(
                { isLoading: false, isTyping: false },
                false,
                'chat/sendMessage/success'
              )
            }, 1000)
          } catch (error) {
            updateMessage(conversationId, assistantMessageId, {
              content: 'Erro ao processar mensagem',
              isLoading: false,
              error:
                error instanceof Error ? error.message : 'Erro desconhecido',
            })

            set(
              {
                isLoading: false,
                isTyping: false,
                error: 'Falha ao enviar mensagem',
              },
              false,
              'chat/sendMessage/error'
            )
          }
        },

        setLoading: (loading) => {
          set({ isLoading: loading }, false, 'chat/setLoading')
        },

        setError: (error) => {
          set({ error }, false, 'chat/setError')
        },

        setTyping: (typing) => {
          set({ isTyping: typing }, false, 'chat/setTyping')
        },

        setConnectionStatus: (status) => {
          set({ connectionStatus: status }, false, 'chat/setConnectionStatus')
        },

        clearHistory: () => {
          set(
            {
              conversations: [],
              activeConversationId: null,
            },
            false,
            'chat/clearHistory'
          )
        },

        exportConversation: (id) => {
          const conversation = get().conversations.find(
            (conv) => conv.id === id
          )
          return conversation ? JSON.stringify(conversation, null, 2) : ''
        },

        importConversation: (data) => {
          try {
            const conversation = JSON.parse(data) as Conversation
            set(
              (state) => ({
                conversations: [...state.conversations, conversation],
              }),
              false,
              'chat/importConversation'
            )
          } catch (error) {
            set(
              { error: 'Erro ao importar conversa' },
              false,
              'chat/importConversation/error'
            )
          }
        },
      }),
      {
        name: 'chat-storage',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          conversations: state.conversations,
          activeConversationId: state.activeConversationId,
        }),
      }
    ),
    {
      name: 'chat-store',
    }
  )
)

// Selectors
export const useConversations = () =>
  useChatStore((state) => state.conversations)
export const useActiveConversation = () =>
  useChatStore((state) => {
    const { conversations, activeConversationId } = state
    return (
      conversations.find((conv) => conv.id === activeConversationId) || null
    )
  })
export const useActiveMessages = () =>
  useChatStore((state) => {
    const { conversations, activeConversationId } = state
    const activeConversation = conversations.find(
      (conv) => conv.id === activeConversationId
    )
    return activeConversation?.messages || []
  })
export const useChatLoading = () => useChatStore((state) => state.isLoading)
export const useChatError = () => useChatStore((state) => state.error)
export const useChatTyping = () => useChatStore((state) => state.isTyping)
export const useChatConnectionStatus = () =>
  useChatStore((state) => state.connectionStatus)

// Actions
export const useChatActions = () =>
  useChatStore((state) => ({
    createConversation: state.createConversation,
    setActiveConversation: state.setActiveConversation,
    addMessage: state.addMessage,
    updateMessage: state.updateMessage,
    deleteMessage: state.deleteMessage,
    deleteConversation: state.deleteConversation,
    sendMessage: state.sendMessage,
    setLoading: state.setLoading,
    setError: state.setError,
    setTyping: state.setTyping,
    setConnectionStatus: state.setConnectionStatus,
    clearHistory: state.clearHistory,
    exportConversation: state.exportConversation,
    importConversation: state.importConversation,
  }))
