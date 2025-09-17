'use client'

import React, { useState, useRef, useEffect } from 'react'
import { cn } from '../../../utils/cn'
import { motion, AnimatePresence } from 'framer-motion'
import {
  PaperAirplaneIcon,
  MicrophoneIcon,
  PlusIcon,
  FaceSmileIcon,
  DocumentIcon,
  PhotoIcon,
  CommandLineIcon,
  SparklesIcon,
  StopIcon,
} from '@heroicons/react/24/outline'
import { MicrophoneIcon as MicrophoneSolidIcon } from '@heroicons/react/24/solid'

export interface MessageInputProps {
  /** Current input value */
  value: string
  /** Input change handler */
  onChange: (value: string) => void
  /** Message send handler */
  onSend: (message: string) => void
  /** Placeholder text */
  placeholder?: string
  /** Whether input is disabled */
  disabled?: boolean
  /** Loading state */
  isLoading?: boolean
  /** Whether voice recording is active */
  isRecording?: boolean
  /** Voice recording handler */
  onVoiceToggle?: () => void
  /** File upload handler */
  onFileUpload?: (files: FileList) => void
  /** Show voice button */
  showVoice?: boolean
  /** Show file upload */
  showFileUpload?: boolean
  /** Show emoji picker */
  showEmoji?: boolean
  /** Maximum character limit */
  maxLength?: number
  /** Additional CSS classes */
  className?: string
  /** Auto-suggestions */
  suggestions?: string[]
  /** Suggestion click handler */
  onSuggestionClick?: (suggestion: string) => void
  /** Show typing indicator */
  showTypingIndicator?: boolean
}

/**
 * MessageInput component - Premium chat input with advanced features
 *
 * Features:
 * - Glass morphism design with premium styling
 * - Voice recording with visual feedback
 * - File upload with drag & drop support
 * - Auto-suggestions with smooth animations
 * - Character limit with visual indicators
 * - Smart send button states
 * - Accessibility compliant
 * - Mobile-optimized touch targets
 * - Advanced animations and micro-interactions
 *
 * @example
 * ```tsx
 * <MessageInput
 *   value={inputValue}
 *   onChange={setInputValue}
 *   onSend={handleSend}
 *   isLoading={isProcessing}
 *   showVoice
 *   suggestions={smartSuggestions}
 * />
 * ```
 */
export const MessageInput: React.FC<MessageInputProps> = ({
  value,
  onChange,
  onSend,
  placeholder = 'Digite sua mensagem...',
  disabled = false,
  isLoading = false,
  isRecording = false,
  onVoiceToggle,
  onFileUpload,
  showVoice = true,
  showFileUpload = true,

  maxLength = 2000,
  className,
  suggestions = [],
  onSuggestionClick,
  showTypingIndicator = false,
}) => {
  const [isFocused, setIsFocused] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const canSend = value.trim().length > 0 && !disabled && !isLoading
  const charactersUsed = value.length
  const charactersRemaining = maxLength - charactersUsed
  const isNearLimit = charactersRemaining < 100

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 150)}px`
    }
  }, [value])

  // Show suggestions when there are any and input is focused
  useEffect(() => {
    setShowSuggestions(suggestions.length > 0 && isFocused && value.length > 0)
  }, [suggestions, isFocused, value])

  const handleSend = () => {
    if (!canSend) return
    onSend(value.trim())
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleFileClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0 && onFileUpload) {
      onFileUpload(files)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0 && onFileUpload) {
      onFileUpload(files)
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    if (onSuggestionClick) {
      onSuggestionClick(suggestion)
    } else {
      onChange(suggestion)
    }
    setShowSuggestions(false)
  }

  return (
    <motion.div
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={cn('relative', className)}
    >
      {/* Suggestions */}
      <AnimatePresence>
        {showSuggestions && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full left-0 right-0 mb-2 bg-white/90 backdrop-blur-xl rounded-2xl border border-white/20 shadow-premium overflow-hidden"
          >
            <div className="p-2">
              <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200/50">
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide flex items-center">
                  <SparklesIcon className="h-3 w-3 mr-1" />
                  Sugestões Inteligentes
                </span>
                <span className="text-xs text-gray-400">
                  {suggestions.length}
                </span>
              </div>
              <div className="max-h-48 overflow-y-auto scrollbar-custom">
                {suggestions.map((suggestion, index) => (
                  <motion.button
                    key={suggestion}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ scale: 1.02, x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 hover:text-brand-700 transition-all duration-200 text-sm"
                  >
                    {suggestion}
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main input container */}
      <motion.div
        animate={{
          scale: isFocused ? 1.02 : 1,
          y: isFocused ? -2 : 0,
        }}
        transition={{ duration: 0.2 }}
        className={cn(
          'relative bg-white/90 backdrop-blur-xl rounded-3xl border transition-all duration-300',
          'shadow-medium hover:shadow-strong',
          isFocused ? 'border-brand-300 shadow-glow' : 'border-white/30',
          isDragOver && 'border-brand-400 bg-brand-50/50',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Drag overlay */}
        <AnimatePresence>
          {isDragOver && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-brand-100/80 backdrop-blur-sm rounded-3xl border-2 border-dashed border-brand-400 flex items-center justify-center z-10"
            >
              <div className="text-center">
                <DocumentIcon className="h-8 w-8 text-brand-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-brand-700">
                  Solte os arquivos aqui
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-end space-x-3 p-4">
          {/* Left actions */}
          <div className="flex items-center space-x-2">
            {/* File upload */}
            {showFileUpload && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleFileClick}
                disabled={disabled}
                className="p-2 rounded-xl bg-gray-100/80 hover:bg-gray-200/80 text-gray-600 hover:text-gray-800 transition-all duration-200 touch-target"
                aria-label="Anexar arquivo"
              >
                <PlusIcon className="h-5 w-5" />
              </motion.button>
            )}

            {/* Voice recording */}
            {showVoice && onVoiceToggle && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={onVoiceToggle}
                disabled={disabled}
                className={cn(
                  'p-2 rounded-xl transition-all duration-300 touch-target',
                  isRecording
                    ? 'bg-red-500 text-white shadow-glow animate-pulse'
                    : 'bg-gray-100/80 hover:bg-gray-200/80 text-gray-600 hover:text-gray-800'
                )}
                aria-label={
                  isRecording ? 'Parar gravação' : 'Gravar mensagem de voz'
                }
              >
                <motion.div
                  animate={{ scale: isRecording ? [1, 1.1, 1] : 1 }}
                  transition={{
                    duration: 1,
                    repeat: isRecording ? Infinity : 0,
                  }}
                >
                  {isRecording ? (
                    <StopIcon className="h-5 w-5" />
                  ) : (
                    <MicrophoneIcon className="h-5 w-5" />
                  )}
                </motion.div>
              </motion.button>
            )}
          </div>

          {/* Text input */}
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={placeholder}
              disabled={disabled}
              maxLength={maxLength}
              rows={1}
              className={cn(
                'w-full resize-none border-0 bg-transparent placeholder:text-gray-400',
                'focus:outline-none text-gray-900 text-base leading-relaxed',
                'scrollbar-custom max-h-[150px]'
              )}
            />

            {/* Character count */}
            <AnimatePresence>
              {(isFocused || isNearLimit) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className={cn(
                    'absolute bottom-1 right-1 text-xs px-2 py-1 rounded-lg',
                    isNearLimit
                      ? 'text-red-500 bg-red-50'
                      : 'text-gray-400 bg-gray-50'
                  )}
                >
                  {charactersUsed}/{maxLength}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Typing indicator */}
            <AnimatePresence>
              {showTypingIndicator && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  className="absolute -bottom-6 left-0 text-xs text-gray-500 flex items-center space-x-1"
                >
                  <div className="flex space-x-1">
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                      className="w-1 h-1 bg-brand-400 rounded-full"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                      className="w-1 h-1 bg-brand-400 rounded-full"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                      className="w-1 h-1 bg-brand-400 rounded-full"
                    />
                  </div>
                  <span>CareAI está digitando...</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Send button */}
          <motion.button
            whileHover={{ scale: canSend ? 1.05 : 1 }}
            whileTap={{ scale: canSend ? 0.95 : 1 }}
            onClick={handleSend}
            disabled={!canSend}
            className={cn(
              'p-3 rounded-2xl transition-all duration-300 touch-target',
              canSend
                ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-medium hover:shadow-glow hover:from-brand-600 hover:to-brand-700'
                : 'bg-gray-200/80 text-gray-400 cursor-not-allowed'
            )}
            aria-label="Enviar mensagem"
          >
            <motion.div
              animate={{
                rotate: isLoading ? 360 : 0,
                scale: canSend ? 1 : 0.8,
              }}
              transition={{
                rotate: {
                  duration: 1,
                  repeat: isLoading ? Infinity : 0,
                  ease: 'linear',
                },
                scale: { duration: 0.2 },
              }}
            >
              <PaperAirplaneIcon className="h-5 w-5" />
            </motion.div>

            {/* Send button glow effect */}
            <AnimatePresence>
              {canSend && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  exit={{ scale: 0 }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                  className="absolute inset-0 rounded-2xl bg-brand-400 -z-10"
                />
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </motion.div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChange}
        className="hidden"
        accept="image/*,document/*,.pdf,.doc,.docx,.txt"
      />
    </motion.div>
  )
}

MessageInput.displayName = 'MessageInput'
