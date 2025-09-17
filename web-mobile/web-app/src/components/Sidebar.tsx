'use client'

import {
  HomeIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  TrophyIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  CogIcon,
  UserCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useState, useEffect } from 'react'

type ActiveView =
  | 'dashboard'
  | 'chat'
  | 'tasks'
  | 'notes'
  | 'goals'
  | 'calendar'
  | 'finances'
  | 'settings'
  | 'profile'

interface SidebarProps {
  activeView: ActiveView
  setActiveView: (view: ActiveView) => void
  isOpen: boolean
  setIsOpen: (open: boolean) => void
}

const mainNavigation = [
  {
    name: 'Dashboard',
    href: 'dashboard' as const,
    icon: HomeIcon,
    description: 'Visão geral e estatísticas',
  },
  {
    name: 'Chat AI',
    href: 'chat' as const,
    icon: ChatBubbleLeftRightIcon,
    description: 'Assistente inteligente',
  },
]

const workNavigation = [
  {
    name: 'Tarefas',
    href: 'tasks' as const,
    icon: CheckCircleIcon,
    description: 'Gerenciar tarefas e projetos',
  },
  {
    name: 'Notas',
    href: 'notes' as const,
    icon: DocumentTextIcon,
    description: 'Anotações e lembretes',
  },
  {
    name: 'Metas',
    href: 'goals' as const,
    icon: TrophyIcon,
    description: 'Objetivos e conquistas',
  },
  {
    name: 'Agenda',
    href: 'calendar' as const,
    icon: CalendarIcon,
    description: 'Calendário e eventos',
  },
  {
    name: 'Finanças',
    href: 'finances' as const,
    icon: CurrencyDollarIcon,
    description: 'Gestão financeira pessoal',
  },
]

const settingsNavigation = [
  {
    name: 'Configurações',
    href: 'settings' as const,
    icon: CogIcon,
    description: 'Configurações do sistema',
  },
  {
    name: 'Perfil',
    href: 'profile' as const,
    icon: UserCircleIcon,
    description: 'Informações pessoais',
  },
]

export default function Sidebar({
  activeView,
  setActiveView,
  isOpen,
  setIsOpen,
}: SidebarProps) {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkIsMobile = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
    }

    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)
    return () => window.removeEventListener('resize', checkIsMobile)
  }, [])

  const handleNavClick = (view: ActiveView) => {
    setActiveView(view)
    if (isMobile) {
      setIsOpen(false)
    }
  }

  const renderNavSection = (items: any[], title?: string) => (
    <div className="space-y-1">
      {title && (
        <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider px-3 py-2">
          {title}
        </h3>
      )}
      {items.map((item) => {
        const Icon = item.icon
        const isActive = activeView === item.href

        return (
          <button
            key={item.href}
            onClick={() => handleNavClick(item.href)}
            className={`
              w-full flex items-center px-3 py-3 rounded-2xl text-sm font-medium transition-all duration-300
              ${isActive ? 'sidebar-item-active' : 'sidebar-item'}
              ${!isOpen && !isMobile ? 'justify-center' : ''}
            `}
            title={!isOpen && !isMobile ? item.name : ''}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            {(isOpen || isMobile) && (
              <span className="ml-3 truncate">{item.name}</span>
            )}
          </button>
        )
      })}
    </div>
  )

  return (
    <>
      {/* Overlay para mobile */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out
          bg-gradient-card backdrop-blur-sm border-r border-white/10
          ${
            isMobile
              ? `w-72 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`
              : `${isOpen ? 'w-72' : 'w-20'} translate-x-0`
          }
        `}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-white/10">
            {(isOpen || isMobile) && (
              <div className="flex items-center">
                <div className="w-8 h-8 bg-gradient-accent rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">AI</span>
                </div>
                <span className="ml-2 text-white font-semibold text-lg">
                  CareAI
                </span>
              </div>
            )}
            {!isOpen && !isMobile && (
              <div className="w-8 h-8 bg-gradient-accent rounded-lg flex items-center justify-center mx-auto">
                <span className="text-white font-bold text-sm">AI</span>
              </div>
            )}
            {isMobile && (
              <button
                onClick={() => setIsOpen(false)}
                className="icon-btn w-8 h-8"
              >
                <XMarkIcon className="w-5 h-5 text-white" />
              </button>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-8 overflow-y-auto scrollbar-thin">
            {renderNavSection(
              mainNavigation,
              isOpen || isMobile ? 'Principal' : undefined
            )}
            {renderNavSection(
              workNavigation,
              isOpen || isMobile ? 'Trabalho' : undefined
            )}
            {renderNavSection(
              settingsNavigation,
              isOpen || isMobile ? 'Sistema' : undefined
            )}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-white/10">
            <div className="text-center">
              {isOpen || isMobile ? (
                <p className="text-xs text-white/40">
                  CareAI v1.0 - Seu assistente pessoal
                </p>
              ) : (
                <div className="w-2 h-2 bg-blue-500 rounded-full mx-auto animate-pulse" />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
