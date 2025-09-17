'use client'

import { useState, useEffect, useRef } from 'react'
import apiClient, {
  Conversation,
  Message as ApiMessage,
} from '@/lib/api-client'
import {
  PaperAirplaneIcon,
  UserIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  SparklesIcon,
  MicrophoneIcon,
  StopIcon,
  DocumentDuplicateIcon,
  HandThumbUpIcon,
  HandThumbDownIcon,
} from '@heroicons/react/24/outline'
import { SparklesIcon as SparklesSolidIcon } from '@heroicons/react/24/solid'

interface Message {
  id: string
  conversation_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  created_at: string
  status?: 'sending' | 'sent' | 'delivered' | 'error'
  actions?: Array<{
    name: string
    success: boolean
    message: string
  }>
  functionCalls?: Array<{
    name: string
    parameters: any
    result: string
  }>
}

interface QuickAction {
  id: string
  label: string
  prompt: string
  icon: string
}

export default function Chat() {
  const [currentConversation, setCurrentConversation] =
    useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const quickActions: QuickAction[] = [
    {
      id: '1',
      label: '📋 Criar tarefa',
      prompt: 'Preciso criar uma nova tarefa',
      icon: '📋',
    },
    {
      id: '2',
      label: '📝 Anotar algo',
      prompt: 'Quero fazer uma anotação',
      icon: '📝',
    },
    {
      id: '3',
      label: '🎯 Nova meta',
      prompt: 'Quero definir uma nova meta',
      icon: '🎯',
    },
    {
      id: '4',
      label: '📅 Agendar evento',
      prompt: 'Preciso agendar um compromisso',
      icon: '📅',
    },
    {
      id: '5',
      label: '💰 Registrar gasto',
      prompt: 'Quero registrar uma despesa',
      icon: '💰',
    },
    {
      id: '6',
      label: '📊 Ver relatório',
      prompt: 'Como está minha produtividade?',
      icon: '📊',
    },
  ]

  useEffect(() => {
    initializeChat()
  }, [])

  const initializeChat = async () => {
    try {
      console.log('Inicializando chat...')

      // Criar nova conversa
      const conversationRes = await apiClient.createConversation({
        title: 'Chat CareAI',
      })

      if (conversationRes.data) {
        setCurrentConversation(conversationRes.data)
        console.log('Conversa criada:', conversationRes.data.id)

        // Carregar mensagens da conversa
        await loadMessages(conversationRes.data.id)
      }
    } catch (error) {
      console.error('Erro ao inicializar chat:', error)
    }
  }

  const loadMessages = async (conversationId: string) => {
    try {
      const messagesRes = await apiClient.getMessages(conversationId)

      if (messagesRes.data) {
        console.log('Mensagens carregadas:', messagesRes.data.length)
        setMessages(messagesRes.data)
      }
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const sendMessage = async (messageText?: string) => {
    const textToSend = messageText || inputValue
    if (!textToSend.trim() || isLoading) return

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: textToSend,
      timestamp: new Date(),
      status: 'sending',
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    // Simula o envio da mensagem
    setTimeout(() => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === userMessage.id
            ? { ...msg, status: 'delivered' as const }
            : msg
        )
      )
    }, 500)

    try {
      // Aqui será integrado com a API real do chat
      // const response = await fetch('/api/chat', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     message: textToSend,
      //     sessionId,
      //   }),
      // })

      // Por enquanto, simula uma resposta
      setTimeout(() => {
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `Recebi sua mensagem: "${textToSend}"\n\nEm breve poderei processar e responder adequadamente quando a API estiver integrada. 🤖`,
          timestamp: new Date(),
          status: 'delivered',
        }
        setMessages((prev) => [...prev, assistantMessage])
        setIsLoading(false)
      }, 1500)
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error)
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: 'system',
        content: 'Erro ao enviar mensagem. Tente novamente.',
        timestamp: new Date(),
        status: 'error',
      }
      setMessages((prev) => [...prev, errorMessage])
      setIsLoading(false)
    }
  }

  const handleQuickAction = (action: QuickAction) => {
    sendMessage(action.prompt)
  }

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content)
    // Aqui poderia mostrar um toast de sucesso
  }

  const formatMessage = (content: string) => {
    // Converte markdown básico para JSX
    return content.split('\n').map((line, index) => {
      // Títulos com **
      if (line.includes('**')) {
        const parts = line.split('**')
        return (
          <p key={index} className="mb-2">
            {parts.map((part, i) =>
              i % 2 === 1 ? (
                <strong key={i} className="font-semibold">
                  {part}
                </strong>
              ) : (
                part
              )
            )}
          </p>
        )
      }

      // Linhas normais
      if (line.trim()) {
        return (
          <p key={index} className="mb-2">
            {line}
          </p>
        )
      }

      return <br key={index} />
    })
  }

  const renderMessage = (message: Message) => {
    const isUser = message.role === 'user'
    const isSystem = message.role === 'system'

    return (
      <div
        key={message.id}
        className={`flex gap-4 mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}
      >
        {!isUser && (
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-gradient-accent rounded-full flex items-center justify-center">
              <SparklesSolidIcon className="w-5 h-5 text-white" />
            </div>
          </div>
        )}

        <div className={`max-w-xs lg:max-w-md ${isUser ? 'order-first' : ''}`}>
          <div
            className={`
              px-4 py-3 rounded-2xl
              ${
                isUser
                  ? 'chat-message-user ml-auto'
                  : isSystem
                    ? 'bg-red-500/20 border border-red-500/30 text-red-300'
                    : 'chat-message-ai'
              }
            `}
          >
            {typeof message.content === 'string' ? (
              <div className="text-sm leading-relaxed">
                {formatMessage(message.content)}
              </div>
            ) : (
              <div className="text-sm">{message.content}</div>
            )}

            {/* Status indicator */}
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs opacity-70">
                {message.timestamp.toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>

              <div className="flex items-center gap-1">
                {message.status === 'sending' && (
                  <ClockIcon className="w-3 h-3 opacity-70" />
                )}
                {message.status === 'delivered' && (
                  <CheckCircleIcon className="w-3 h-3 opacity-70" />
                )}
                {message.status === 'error' && (
                  <XCircleIcon className="w-3 h-3 text-red-400" />
                )}
              </div>
            </div>

            {/* Function calls */}
            {message.functionCalls && message.functionCalls.length > 0 && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-xs opacity-70 mb-2">Ações executadas:</p>
                {message.functionCalls.map((call, index) => (
                  <div
                    key={index}
                    className="text-xs bg-white/5 rounded p-2 mb-1"
                  >
                    <strong>{call.name}</strong>
                    {call.result && (
                      <p className="mt-1 opacity-80">{call.result}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Message actions */}
          {!isUser && message.status === 'delivered' && (
            <div className="flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => copyMessage(message.content)}
                className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white/80"
                title="Copiar mensagem"
              >
                <DocumentDuplicateIcon className="w-4 h-4" />
              </button>
              <button
                className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white/80"
                title="Gostei"
              >
                <HandThumbUpIcon className="w-4 h-4" />
              </button>
              <button
                className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white/80"
                title="Não gostei"
              >
                <HandThumbDownIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {isUser && (
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center">
              <UserIcon className="w-5 h-5 text-white" />
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-accent rounded-full flex items-center justify-center">
            <SparklesSolidIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">Chat AI</h1>
            <p className="text-white/50 text-sm">
              {isLoading ? 'Digitando...' : 'Assistente inteligente ativo'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 scrollbar-thin">
        <div className="space-y-1 group">
          {messages.map(renderMessage)}

          {/* Loading indicator */}
          {isLoading && (
            <div className="flex justify-start mb-6">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-gradient-accent rounded-full flex items-center justify-center">
                  <SparklesSolidIcon className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="ml-4">
                <div className="chat-message-ai px-4 py-3">
                  <div className="loading-dots">
                    <div className="loading-dot"></div>
                    <div
                      className="loading-dot"
                      style={{ animationDelay: '0.2s' }}
                    ></div>
                    <div
                      className="loading-dot"
                      style={{ animationDelay: '0.4s' }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex-shrink-0 px-6 py-4 border-t border-white/10">
        <div className="flex flex-wrap gap-2 mb-4">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => handleQuickAction(action)}
              className="btn-ghost text-sm px-3 py-2 rounded-xl"
              disabled={isLoading}
            >
              {action.label}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Digite sua mensagem..."
              className="input-dark w-full pr-12"
              disabled={isLoading}
            />
            <button
              onClick={() => setIsListening(!isListening)}
              className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg transition-colors ${
                isListening
                  ? 'text-red-400 bg-red-400/20'
                  : 'text-white/50 hover:text-white/80'
              }`}
              title={isListening ? 'Parar gravação' : 'Gravar áudio'}
            >
              {isListening ? (
                <StopIcon className="w-5 h-5" />
              ) : (
                <MicrophoneIcon className="w-5 h-5" />
              )}
            </button>
          </div>

          <button
            onClick={() => sendMessage()}
            disabled={!inputValue.trim() || isLoading}
            className="btn-primary px-4 py-3"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
