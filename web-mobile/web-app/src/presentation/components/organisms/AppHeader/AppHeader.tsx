'use client'

import React, { useState, useEffect } from 'react'
import { cn } from '../../../utils/cn'
import {
  Bars3Icon,
  SparklesIcon,
  PlusIcon,
  ChatBubbleLeftRightIcon,
  BoltIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline'
import { motion, AnimatePresence } from 'framer-motion'

export interface AppHeaderProps {
  /** Header title */
  title: string
  /** Subtitle text */
  subtitle?: string
  /** Logo configuration */
  logo?: {
    src?: string
    alt?: string
    fallback?: string
  }
  /** Show new conversation button */
  showNewConversation?: boolean
  /** New conversation handler */
  onNewConversation?: () => void
  /** Menu handler */
  onMenuClick?: () => void
  /** Loading state */
  isLoading?: boolean
  /** Additional CSS classes */
  className?: string
  /** Show theme toggle */
  showThemeToggle?: boolean
  /** Current theme */
  theme?: 'light' | 'dark' | 'auto'
  /** Theme change handler */
  onThemeChange?: (theme: 'light' | 'dark' | 'auto') => void
}

/**
 * AppHeader component - Premium header with glass morphism design
 *
 * Features:
 * - Glass morphism with backdrop blur
 * - Gradient animations
 * - Theme toggle with smooth transitions
 * - Responsive design with mobile optimization
 * - Loading states with shimmer effects
 * - Accessibility compliant
 * - Premium visual effects
 *
 * @example
 * ```tsx
 * <AppHeader
 *   title="CareAI"
 *   subtitle="Seu assistente pessoal inteligente"
 *   onNewConversation={handleNewChat}
 *   isLoading={isProcessing}
 * />
 * ```
 */
export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  logo,
  showNewConversation = false,
  onNewConversation,
  onMenuClick,
  isLoading = false,
  className,
  showThemeToggle = true,
  theme = 'light',
  onThemeChange,
}) => {
  const [isScrolled, setIsScrolled] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [mounted, setMounted] = useState(false) // Fix hydration error

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Update time every minute
  useEffect(() => {
    setMounted(true) // Mark as mounted to avoid hydration errors
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 60000)

    return () => clearInterval(timer)
  }, [])

  const handleThemeToggle = () => {
    if (!onThemeChange) return

    const nextTheme =
      theme === 'light' ? 'dark' : theme === 'dark' ? 'auto' : 'light'
    onThemeChange(nextTheme)
  }

  const getThemeIcon = () => {
    switch (theme) {
      case 'light':
        return <SunIcon className="h-5 w-5" />
      case 'dark':
        return <MoonIcon className="h-5 w-5" />
      default:
        return <SparklesIcon className="h-5 w-5" />
    }
  }

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-500',
        'bg-white/80 backdrop-blur-xl border-b border-white/20',
        'shadow-soft',
        isScrolled && 'bg-white/90 shadow-medium border-gray-200/30',
        className
      )}
    >
      {/* Gradient overlay for premium effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-brand-50/50 via-transparent to-emerald-50/50 pointer-events-none" />

      <div className="relative chat-container py-4">
        <div className="flex items-center justify-between">
          {/* Left section */}
          <div className="flex items-center space-x-4">
            {/* Menu button for mobile */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onMenuClick}
              className="btn-ghost p-2 md:hidden touch-target"
              aria-label="Abrir menu"
            >
              <Bars3Icon className="h-6 w-6" />
            </motion.button>

            {/* Logo and title */}
            <motion.div
              className="flex items-center space-x-3"
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{
                duration: 0.6,
                delay: 0.1,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {/* Animated logo */}
              <div className="relative">
                <motion.div
                  className="flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-600 shadow-glow-sm"
                  animate={{
                    rotate: isLoading ? 360 : 0,
                    scale: isLoading ? [1, 1.1, 1] : 1,
                  }}
                  transition={{
                    rotate: {
                      duration: 2,
                      repeat: isLoading ? Infinity : 0,
                      ease: 'linear',
                    },
                    scale: { duration: 1, repeat: isLoading ? Infinity : 0 },
                  }}
                >
                  {logo?.src ? (
                    <img
                      src={logo.src}
                      alt={logo.alt || title}
                      className="w-6 h-6 rounded-lg"
                    />
                  ) : (
                    <span className="text-white text-lg font-bold">
                      {logo?.fallback || '🤖'}
                    </span>
                  )}
                </motion.div>

                {/* Pulse ring for loading */}
                <AnimatePresence>
                  {isLoading && (
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1.5, opacity: 0 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: 'easeOut',
                      }}
                      className="absolute inset-0 rounded-2xl border-2 border-brand-400"
                    />
                  )}
                </AnimatePresence>
              </div>

              {/* Title and subtitle */}
              <div className="hidden sm:block">
                <motion.h1
                  className="text-xl font-bold gradient-text tracking-tight"
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  {title}
                </motion.h1>
                {subtitle && (
                  <motion.p
                    className="text-sm text-gray-600 font-medium"
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    {subtitle}
                  </motion.p>
                )}
              </div>
            </motion.div>
          </div>

          {/* Center section - Current time on desktop */}
          <div className="hidden lg:flex items-center">
            <motion.div
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="text-sm font-medium text-gray-500 bg-gray-100/50 px-3 py-1.5 rounded-full backdrop-blur-sm"
            >
              {mounted
                ? currentTime.toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    weekday: 'short',
                  })
                : '--:--'}
            </motion.div>
          </div>

          {/* Right section */}
          <div className="flex items-center space-x-2">
            {/* Theme toggle */}
            {showThemeToggle && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleThemeToggle}
                className="btn-ghost p-2.5 touch-target"
                aria-label={`Mudar para tema ${theme === 'light' ? 'escuro' : theme === 'dark' ? 'automático' : 'claro'}`}
              >
                <motion.div
                  key={theme}
                  initial={{ rotate: -180, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {getThemeIcon()}
                </motion.div>
              </motion.button>
            )}

            {/* New conversation button */}
            {showNewConversation && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onNewConversation}
                disabled={isLoading}
                className={cn(
                  'btn-primary',
                  'relative overflow-hidden',
                  isLoading && 'opacity-75 cursor-not-allowed'
                )}
                aria-label="Nova conversa"
              >
                {/* Button content */}
                <div className="flex items-center space-x-2">
                  <motion.div
                    animate={{ rotate: isLoading ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {isLoading ? (
                      <BoltIcon className="h-5 w-5" />
                    ) : (
                      <PlusIcon className="h-5 w-5" />
                    )}
                  </motion.div>
                  <span className="hidden sm:inline font-semibold">
                    {isLoading ? 'Processando...' : 'Nova Conversa'}
                  </span>
                </div>

                {/* Shimmer effect when loading */}
                <AnimatePresence>
                  {isLoading && (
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
              </motion.button>
            )}

            {/* Voice chat button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="btn-secondary p-2.5 touch-target hidden sm:flex"
              aria-label="Chat por voz"
            >
              <ChatBubbleLeftRightIcon className="h-5 w-5" />
            </motion.button>
          </div>
        </div>

        {/* Mobile title */}
        <AnimatePresence>
          {!isScrolled && (
            <motion.div
              initial={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="sm:hidden mt-3 pt-3 border-t border-gray-200/30"
            >
              <h1 className="text-lg font-bold gradient-text">{title}</h1>
              {subtitle && (
                <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  )
}

AppHeader.displayName = 'AppHeader'
