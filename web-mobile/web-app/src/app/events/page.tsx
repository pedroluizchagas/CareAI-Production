'use client'

import React, { useState, useEffect } from 'react'
import {
  CalendarDaysIcon,
  ClockIcon,
  PlusIcon,
  MapPinIcon,
  UserGroupIcon,
  VideoCameraIcon,
  PhoneIcon,
  SparklesIcon,
  BoltIcon,
  FireIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline'
import { Button } from '../../presentation/components/atoms/Button/Button'
import { Text } from '../../presentation/components/atoms/Text/Text'
import { AppLayout } from '../../presentation/components/templates/AppLayout/AppLayout'
import { cn } from '../../presentation/utils/cn'

interface Event {
  id: string
  title: string
  description?: string
  startTime: Date
  endTime: Date
  type: 'meeting' | 'personal' | 'health' | 'work' | 'social'
  location?: string
  attendees?: string[]
  isVirtual: boolean
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  color: 'cosmic' | 'aurora' | 'sunset' | 'ocean' | 'neon'
  reminders: number[] // minutes before
}

export default function EventsPage() {
  const [mounted, setMounted] = useState(false)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('week')

  useEffect(() => {
    setMounted(true)
  }, [])

  const events: Event[] = [
    {
      id: '1',
      title: 'Reunião de Sprint Planning',
      description: 'Planejamento da sprint 15 com o time de desenvolvimento',
      startTime: new Date('2024-01-16T09:00:00'),
      endTime: new Date('2024-01-16T10:30:00'),
      type: 'work',
      location: 'Sala de Reuniões 3',
      attendees: ['Ana Silva', 'João Santos', 'Maria Costa'],
      isVirtual: false,
      priority: 'HIGH',
      color: 'cosmic',
      reminders: [15, 60],
    },
    {
      id: '2',
      title: 'Treino de Força',
      description: 'Treino focado em peito e tríceps',
      startTime: new Date('2024-01-16T18:00:00'),
      endTime: new Date('2024-01-16T19:30:00'),
      type: 'health',
      location: 'Smart Fit - Asa Norte',
      isVirtual: false,
      priority: 'HIGH',
      color: 'sunset',
      reminders: [30],
    },
    {
      id: '3',
      title: 'Call com Cliente - Projeto Zeni',
      description: 'Apresentação da nova interface futurista',
      startTime: new Date('2024-01-17T14:00:00'),
      endTime: new Date('2024-01-17T15:00:00'),
      type: 'work',
      attendees: ['Cliente X', 'Pedro Dev'],
      isVirtual: true,
      priority: 'HIGH',
      color: 'aurora',
      reminders: [15, 60, 1440], // 1440 = 24h before
    },
    {
      id: '4',
      title: 'Consulta Médica',
      description: 'Check-up anual com Dr. Silva',
      startTime: new Date('2024-01-18T10:00:00'),
      endTime: new Date('2024-01-18T11:00:00'),
      type: 'health',
      location: 'Hospital Brasília',
      isVirtual: false,
      priority: 'MEDIUM',
      color: 'ocean',
      reminders: [60, 1440],
    },
    {
      id: '5',
      title: 'Happy Hour com o Time',
      description: 'Celebração do lançamento do projeto',
      startTime: new Date('2024-01-19T18:30:00'),
      endTime: new Date('2024-01-19T21:00:00'),
      type: 'social',
      location: 'Bar do João - Asa Sul',
      attendees: ['Todo o time'],
      isVirtual: false,
      priority: 'LOW',
      color: 'neon',
      reminders: [120],
    },
  ]

  const todayEvents = events.filter((event) => {
    if (!mounted) return false
    const today = new Date()
    const eventDate = new Date(event.startTime)
    return eventDate.toDateString() === today.toDateString()
  })

  const upcomingEvents = events
    .filter((event) => {
      if (!mounted) return false
      const today = new Date()
      const eventDate = new Date(event.startTime)
      return eventDate > today
    })
    .slice(0, 5)

  const getEventColors = (color: Event['color']) => {
    const colors = {
      cosmic: {
        bg: 'bg-gradient-to-br from-purple-500/10 to-indigo-500/10',
        border: 'border-purple-500/30',
        accent: 'bg-purple-500',
        text: 'text-purple-400',
        dot: 'bg-purple-400',
      },
      aurora: {
        bg: 'bg-gradient-to-br from-emerald-500/10 to-teal-500/10',
        border: 'border-emerald-500/30',
        accent: 'bg-emerald-500',
        text: 'text-emerald-400',
        dot: 'bg-emerald-400',
      },
      sunset: {
        bg: 'bg-gradient-to-br from-orange-500/10 to-red-500/10',
        border: 'border-orange-500/30',
        accent: 'bg-orange-500',
        text: 'text-orange-400',
        dot: 'bg-orange-400',
      },
      ocean: {
        bg: 'bg-gradient-to-br from-blue-500/10 to-cyan-500/10',
        border: 'border-blue-500/30',
        accent: 'bg-blue-500',
        text: 'text-blue-400',
        dot: 'bg-blue-400',
      },
      neon: {
        bg: 'bg-gradient-to-br from-cyan-500/10 to-pink-500/10',
        border: 'border-cyan-500/30',
        accent: 'bg-cyan-500',
        text: 'text-cyan-400',
        dot: 'bg-cyan-400',
      },
    }
    return colors[color]
  }

  const getEventTypeIcon = (type: Event['type']) => {
    switch (type) {
      case 'meeting':
      case 'work':
        return UserGroupIcon
      case 'health':
        return ClockIcon
      case 'personal':
        return CalendarDaysIcon
      case 'social':
        return UserGroupIcon
      default:
        return CalendarDaysIcon
    }
  }

  const getPriorityColor = (priority: Event['priority']) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      case 'MEDIUM':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      case 'LOW':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
    }
  }

  const formatTime = (date: Date) => {
    if (!mounted) return ''
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatDate = (date: Date) => {
    if (!mounted) return ''
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    })
  }

  const formatDateLong = (date: Date) => {
    if (!mounted) return ''
    return date.toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const getDuration = (start: Date, end: Date) => {
    const diff = end.getTime() - start.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

    if (hours === 0) return `${minutes}min`
    if (minutes === 0) return `${hours}h`
    return `${hours}h ${minutes}min`
  }

  return (
    <AppLayout>
      <div className="page-container py-8 space-y-8">
        {/* Enhanced Header */}
        <div className="space-y-6 animate-fade-in-up">
          {/* Title Section */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <CalendarDaysIcon className="w-8 h-8 text-blue-400 animate-pulse" />
              <Text
                variant="display-sm"
                color="gradient-aurora"
                className="font-bold"
              >
                Agenda Inteligente
              </Text>
              <ClockIcon className="w-8 h-8 text-cyan-400 animate-pulse" />
            </div>

            <div className="glass-effect-strong rounded-3xl p-6 mx-auto max-w-3xl hover-scale animate-scale-in">
              <Text
                variant="heading-4"
                color="gradient-aurora"
                className="mb-2"
              >
                Organize seu tempo com precisão
              </Text>
              <Text variant="body-lg" color="secondary" className="opacity-80">
                Nunca perca um compromisso importante
              </Text>
              <div className="flex items-center justify-center mt-4 space-x-2">
                <FireIcon className="w-5 h-5 text-orange-400" />
                <Text variant="label-md" color="warning">
                  {events.length} evento(s) programado(s)
                </Text>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up animate-delay-200">
          {/* Today's Events */}
          <div className="glass-effect rounded-2xl p-6 border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <CalendarDaysIcon className="w-8 h-8 text-purple-400" />
              <div className="text-right">
                <Text variant="caption-sm" color="secondary">
                  Hoje
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {todayEvents.length}
                </Text>
              </div>
            </div>
            <Text variant="body-sm" color="tertiary">
              {todayEvents.length === 0 ? 'Dia livre!' : 'eventos agendados'}
            </Text>
          </div>

          {/* This Week */}
          <div className="glass-effect rounded-2xl p-6 border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <ClockIcon className="w-8 h-8 text-emerald-400" />
              <div className="text-right">
                <Text variant="caption-sm" color="secondary">
                  Esta Semana
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {events.length}
                </Text>
              </div>
            </div>
            <Text variant="body-sm" color="tertiary">
              eventos programados
            </Text>
          </div>

          {/* Virtual Meetings */}
          <div className="glass-effect rounded-2xl p-6 border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <VideoCameraIcon className="w-8 h-8 text-cyan-400" />
              <div className="text-right">
                <Text variant="caption-sm" color="secondary">
                  Virtuais
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {events.filter((e) => e.isVirtual).length}
                </Text>
              </div>
            </div>
            <Text variant="body-sm" color="tertiary">
              reuniões online
            </Text>
          </div>
        </div>

        {/* View Controls */}
        <div className="flex items-center justify-between animate-fade-in-up animate-delay-300">
          <div className="flex items-center space-x-4">
            <Text variant="heading-4" color="primary" className="font-semibold">
              {formatDateLong(selectedDate)}
            </Text>

            <div className="flex items-center space-x-2">
              <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ChevronLeftIcon className="w-5 h-5 text-dark-400" />
              </button>
              <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ChevronRightIcon className="w-5 h-5 text-dark-400" />
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1 bg-dark-200/50 rounded-lg p-1">
              {(['day', 'week', 'month'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    'px-3 py-1 text-sm font-medium rounded-md transition-all duration-200',
                    viewMode === mode
                      ? 'bg-purple-500/20 text-purple-400'
                      : 'text-dark-400 hover:text-dark-300'
                  )}
                >
                  {mode === 'day' ? 'Dia' : mode === 'week' ? 'Semana' : 'Mês'}
                </button>
              ))}
            </div>

            <Button variant="primary" size="sm" glow>
              <PlusIcon className="w-4 h-4 mr-2" />
              Novo Evento
            </Button>
          </div>
        </div>

        {/* Events for Today */}
        {todayEvents.length > 0 && (
          <div className="space-y-4 animate-fade-in-up animate-delay-500">
            <div className="flex items-center space-x-2">
              <BoltIcon className="w-5 h-5 text-purple-400" />
              <Text
                variant="heading-4"
                color="primary"
                className="font-semibold"
              >
                Eventos de Hoje
              </Text>
            </div>

            <div className="space-y-3">
              {todayEvents.map((event, index) => {
                const colors = getEventColors(event.color)
                const Icon = getEventTypeIcon(event.type)

                return (
                  <div
                    key={event.id}
                    className={cn(
                      'glass-effect rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300 cursor-pointer group hover-lift animate-scale-in',
                      colors.bg,
                      colors.border
                    )}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <Icon className={cn('w-6 h-6', colors.text)} />
                          <div className="flex-1">
                            <Text
                              variant="heading-5"
                              color="primary"
                              className="font-semibold mb-1"
                            >
                              {event.title}
                            </Text>
                            <div className="flex items-center space-x-4">
                              <span
                                className={cn(
                                  'px-2 py-1 rounded-full text-xs font-medium border',
                                  getPriorityColor(event.priority)
                                )}
                              >
                                {event.priority}
                              </span>
                            </div>
                          </div>
                        </div>

                        {event.description && (
                          <Text
                            variant="body-sm"
                            color="secondary"
                            className="mb-2"
                          >
                            {event.description}
                          </Text>
                        )}

                        <div className="flex items-center space-x-4 text-xs text-dark-400">
                          <div className="flex items-center space-x-1">
                            <ClockIcon className="w-3 h-3" />
                            <span>
                              {formatTime(event.startTime)} -{' '}
                              {formatTime(event.endTime)}
                            </span>
                            <span className="text-purple-400">
                              ({getDuration(event.startTime, event.endTime)})
                            </span>
                          </div>

                          {event.location && (
                            <div className="flex items-center space-x-1">
                              {event.isVirtual ? (
                                <VideoCameraIcon className="w-3 h-3" />
                              ) : (
                                <MapPinIcon className="w-3 h-3" />
                              )}
                              <span>{event.location}</span>
                            </div>
                          )}

                          {event.attendees && event.attendees.length > 0 && (
                            <div className="flex items-center space-x-1">
                              <UserGroupIcon className="w-3 h-3" />
                              <span>
                                {event.attendees.length} participante(s)
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Upcoming Events */}
        <div className="space-y-4 animate-fade-in-up animate-delay-700">
          <div className="flex items-center space-x-2">
            <SparklesIcon className="w-5 h-5 text-cyan-400" />
            <Text variant="heading-4" color="primary" className="font-semibold">
              Próximos Eventos
            </Text>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map((event, index) => {
              const colors = getEventColors(event.color)
              const Icon = getEventTypeIcon(event.type)

              return (
                <div
                  key={event.id}
                  className={cn(
                    'glass-effect rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300 cursor-pointer group hover-lift animate-scale-in',
                    colors.bg,
                    colors.border
                  )}
                  style={{ animationDelay: `${800 + index * 100}ms` }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <Icon className={cn('w-5 h-5', colors.text)} />
                      <span
                        className={cn(
                          'px-2 py-1 rounded-full text-xs font-medium border',
                          getPriorityColor(event.priority)
                        )}
                      >
                        {event.priority}
                      </span>
                    </div>
                    <div className={cn('w-3 h-3 rounded-full', colors.dot)} />
                  </div>

                  <Text
                    variant="heading-5"
                    color="primary"
                    className="mb-2 font-semibold"
                  >
                    {event.title}
                  </Text>

                  {event.description && (
                    <Text
                      variant="body-sm"
                      color="secondary"
                      className="mb-4 line-clamp-2"
                    >
                      {event.description}
                    </Text>
                  )}

                  <div className="space-y-2 text-xs text-dark-400">
                    <div className="flex items-center space-x-2">
                      <CalendarDaysIcon className="w-3 h-3" />
                      <span>{formatDate(event.startTime)}</span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <ClockIcon className="w-3 h-3" />
                      <span>
                        {formatTime(event.startTime)} -{' '}
                        {formatTime(event.endTime)}
                      </span>
                    </div>

                    {event.location && (
                      <div className="flex items-center space-x-2">
                        {event.isVirtual ? (
                          <VideoCameraIcon className="w-3 h-3" />
                        ) : (
                          <MapPinIcon className="w-3 h-3" />
                        )}
                        <span className="truncate">{event.location}</span>
                      </div>
                    )}
                  </div>

                  {event.attendees && event.attendees.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-white/10">
                      <div className="flex items-center space-x-2">
                        <UserGroupIcon className="w-4 h-4 text-dark-400" />
                        <Text variant="caption-sm" color="tertiary">
                          {event.attendees.length} participante(s)
                        </Text>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Empty State */}
        {events.length === 0 && (
          <div className="text-center py-16 animate-fade-in">
            <CalendarDaysIcon className="w-16 h-16 mx-auto mb-4 text-dark-300" />
            <Text variant="heading-4" color="secondary" className="mb-2">
              Agenda vazia
            </Text>
            <Text variant="body-lg" color="tertiary" className="mb-6">
              Comece adicionando seus primeiros eventos
            </Text>
            <Button variant="primary" glow>
              <PlusIcon className="w-4 h-4 mr-2" />
              Criar Primeiro Evento
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
