'use client'

import React, { useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  HomeIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  BanknotesIcon,
  TrophyIcon,
  CalendarDaysIcon,
  CogIcon,
  UserIcon,
  Bars3Icon,
  XMarkIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline'
import { cn } from '../../../utils/cn'

interface NavItem {
  id: string
  name: string
  href: string
  icon: any
  badge?: string
}

interface SidebarProps {
  className?: string
}

export const Sidebar: React.FC<SidebarProps> = ({ className }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const navItems: NavItem[] = [
    {
      id: 'dashboard',
      name: 'Dashboard',
      href: '/dashboard',
      icon: HomeIcon,
    },
    {
      id: 'tasks',
      name: 'Tarefas',
      href: '/tasks',
      icon: CheckCircleIcon,
      badge: '3',
    },
    {
      id: 'notes',
      name: 'Notas',
      href: '/notes',
      icon: DocumentTextIcon,
    },
    {
      id: 'finance',
      name: 'Finanças',
      href: '/finance',
      icon: BanknotesIcon,
    },
    {
      id: 'goals',
      name: 'Metas',
      href: '/goals',
      icon: TrophyIcon,
    },
    {
      id: 'events',
      name: 'Agenda',
      href: '/events',
      icon: CalendarDaysIcon,
    },
    {
      id: 'analytics',
      name: 'Analytics',
      href: '/analytics',
      icon: ChartBarIcon,
    },
  ]

  const bottomNavItems: NavItem[] = [
    {
      id: 'settings',
      name: 'Configurações',
      href: '/settings',
      icon: CogIcon,
    },
    {
      id: 'profile',
      name: 'Perfil',
      href: '/profile',
      icon: UserIcon,
    },
  ]

  if (!mounted) return null

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-neutral-900 p-3 rounded-lg border border-neutral-800 text-white"
      >
        {isOpen ? (
          <XMarkIcon className="w-5 h-5" />
        ) : (
          <Bars3Icon className="w-5 h-5" />
        )}
      </button>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'fixed left-0 top-0 h-full w-64 bg-neutral-900 border-r border-neutral-800 z-40 transition-transform duration-200',
          'lg:translate-x-0 lg:static lg:z-auto',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          className
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-semibold text-sm">C</span>
              </div>
              <div>
                <h1 className="text-white font-semibold">CareAI</h1>
                <p className="text-neutral-400 text-xs">Assistente Pessoal</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 p-4">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = pathname === item.href
                const IconComponent = item.icon

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                    )}
                  >
                    <IconComponent className="w-5 h-5" />
                    <span className="flex-1">{item.name}</span>
                    {item.badge && (
                      <span className="px-2 py-0.5 text-xs font-medium bg-neutral-700 text-neutral-300 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* Bottom Section */}
          <div className="p-4 border-t border-neutral-800">
            <nav className="space-y-1 mb-4">
              {bottomNavItems.map((item) => {
                const isActive = pathname === item.href
                const IconComponent = item.icon

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                    )}
                  >
                    <IconComponent className="w-5 h-5" />
                    <span>{item.name}</span>
                  </Link>
                )
              })}
            </nav>

            {/* User Profile */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-neutral-800">
              <div className="w-8 h-8 bg-neutral-700 rounded-full flex items-center justify-center">
                <span className="text-neutral-300 text-sm font-medium">P</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">Pedro</p>
                <p className="text-neutral-400 text-xs truncate">
                  pedro@exemplo.com
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
