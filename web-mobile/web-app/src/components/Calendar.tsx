'use client'

import { useState, useEffect } from 'react'
import { formatDate, isToday, isTomorrow, getDaysDifference } from '@/lib/utils'
import apiClient, { Event as ApiEvent } from '@/lib/api-client'
import {
  PlusIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  MapPinIcon,
  UserGroupIcon,
  TrashIcon,
  PencilIcon,
  XMarkIcon,
  FunnelIcon,
  EyeIcon,
  CalendarDaysIcon,
  BellIcon,
  VideoCameraIcon,
  PhoneIcon,
  BuildingOfficeIcon,
} from '@heroicons/react/24/outline'

// Renomeando para evitar conflito com Event nativo do DOM
interface CalendarEvent {
  id: string
  title: string
  description?: string
  date: string
  time?: string
  duration: number
  location?: string
  type: EventType
  participants: string[]
  all_day: boolean
  recurring: boolean
  recurrence_type?: 'daily' | 'weekly' | 'monthly'
  created_at: string
  updated_at: string
  user_id: string
  color?: string // Propriedade opcional para UI
}

type EventType =
  | 'meeting'
  | 'task'
  | 'reminder'
  | 'personal'
  | 'work'
  | 'health'
  | 'other'

interface CalendarEventFormData {
  title: string
  description: string
  date: string
  time: string
  duration: number
  location: string
  type: EventType
  participants: string
  allDay: boolean
  recurring: boolean
  recurrenceType: 'daily' | 'weekly' | 'monthly'
}

const eventTypes = [
  {
    id: 'meeting',
    label: 'Reunião',
    color: 'bg-blue-500',
    icon: VideoCameraIcon,
  },
  { id: 'task', label: 'Tarefa', color: 'bg-green-500', icon: CalendarIcon },
  { id: 'reminder', label: 'Lembrete', color: 'bg-yellow-500', icon: BellIcon },
  {
    id: 'personal',
    label: 'Pessoal',
    color: 'bg-purple-500',
    icon: UserGroupIcon,
  },
  {
    id: 'work',
    label: 'Trabalho',
    color: 'bg-orange-500',
    icon: BuildingOfficeIcon,
  },
  { id: 'health', label: 'Saúde', color: 'bg-red-500', icon: ClockIcon },
  {
    id: 'other',
    label: 'Outros',
    color: 'bg-gray-500',
    icon: CalendarDaysIcon,
  },
]

export default function Calendar() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [filteredEvents, setFilteredEvents] = useState<CalendarEvent[]>([])
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [view, setView] = useState<'month' | 'week' | 'day'>('month')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [showForm, setShowForm] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<CalendarEventFormData>({
    title: '',
    description: '',
    date: '',
    time: '09:00',
    duration: 60,
    location: '',
    type: 'meeting',
    participants: '',
    allDay: false,
    recurring: false,
    recurrenceType: 'weekly',
  })

  useEffect(() => {
    loadEvents()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [events, typeFilter, currentDate])

  const loadEvents = async () => {
    setIsLoading(true)
    try {
      console.log('Carregando eventos da API...')
      const response = await apiClient.getEvents()

      if (response.data) {
        console.log('Eventos carregados:', response.data.length)
        setEvents(response.data)
      } else {
        console.log('Nenhum evento encontrado')
        setEvents([])
      }
    } catch (error) {
      console.error('Erro ao carregar eventos:', error)
      setEvents([])
    } finally {
      setIsLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = events

    // Filtro por tipo
    if (typeFilter !== 'all') {
      filtered = filtered.filter((event) => event.type === typeFilter)
    }

    // Filtro por mês/semana atual dependendo da visualização
    if (view === 'month') {
      filtered = filtered.filter((event) => {
        const eventDate = new Date(event.date)
        return (
          eventDate.getMonth() === currentDate.getMonth() &&
          eventDate.getFullYear() === currentDate.getFullYear()
        )
      })
    }

    // Ordenar por data e hora
    filtered.sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time}`)
      const dateB = new Date(`${b.date}T${b.time}`)
      return dateA.getTime() - dateB.getTime()
    })

    setFilteredEvents(filtered)
  }

  const handleCreateEvent = async () => {
    if (!formData.title.trim()) {
      alert('Título é obrigatório')
      return
    }

    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/events', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     title: formData.title,
      //     description: formData.description,
      //     date: formData.date,
      //     time: formData.time,
      //     duration: formData.duration,
      //     location: formData.location,
      //     type: formData.type,
      //     participants: formData.participants.split(',').map(p => p.trim()).filter(Boolean),
      //     allDay: formData.allDay,
      //     recurring: formData.recurring,
      //     recurrenceType: formData.recurrenceType,
      //     userId: 'user_1',
      //   }),
      // })

      // Simulação de criação
      const eventType = eventTypes.find((t) => t.id === formData.type)
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: formData.title,
        description: formData.description,
        date: formData.date,
        time: formData.time,
        duration: formData.duration,
        location: formData.location,
        type: formData.type,
        participants: formData.participants
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean),
        all_day: formData.allDay,
        recurring: formData.recurring,
        recurrence_type: formData.recurrenceType,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user_id: 'user_1',
      }

      setEvents((prev) => [...prev, newEvent])
      resetForm()
      setShowForm(false)
    } catch (error) {
      console.error('Erro ao criar evento:', error)
      alert('Erro ao criar evento')
    }
  }

  const handleUpdateEvent = async () => {
    if (!selectedEvent || !formData.title.trim()) return

    try {
      // Aqui será integrado com a API real
      // const response = await fetch(`/api/events/${selectedEvent.id}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     title: formData.title,
      //     description: formData.description,
      //     date: formData.date,
      //     time: formData.time,
      //     duration: formData.duration,
      //     location: formData.location,
      //     type: formData.type,
      //     participants: formData.participants.split(',').map(p => p.trim()).filter(Boolean),
      //     allDay: formData.allDay,
      //     recurring: formData.recurring,
      //     recurrenceType: formData.recurrenceType,
      //   }),
      // })

      // Simulação de atualização
      const eventType = eventTypes.find((t) => t.id === formData.type)
      const updatedEvent: CalendarEvent = {
        ...selectedEvent,
        title: formData.title,
        description: formData.description,
        date: formData.date,
        time: formData.time,
        duration: formData.duration,
        location: formData.location,
        type: formData.type,
        participants: formData.participants
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean),
        color: eventType?.color || 'bg-blue-500',
        all_day: formData.allDay,
        recurring: formData.recurring,
        recurrence_type: formData.recurrenceType,
        updated_at: new Date().toISOString(),
      }

      setEvents((prev) =>
        prev.map((event) =>
          event.id === selectedEvent.id ? updatedEvent : event
        )
      )
      resetForm()
      setShowForm(false)
      setIsEditMode(false)
      setSelectedEvent(null)
    } catch (error) {
      console.error('Erro ao atualizar evento:', error)
      alert('Erro ao atualizar evento')
    }
  }

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Tem certeza que deseja excluir este evento?')) return

    try {
      // Aqui será integrado com a API real
      // const response = await fetch(`/api/events/${eventId}`, {
      //   method: 'DELETE',
      // })

      // Simulação de exclusão
      setEvents((prev) => prev.filter((event) => event.id !== eventId))
    } catch (error) {
      console.error('Erro ao excluir evento:', error)
      alert('Erro ao excluir evento')
    }
  }

  const startEditEvent = (event: CalendarEvent) => {
    setSelectedEvent(event)
    setFormData({
      title: event.title,
      description: event.description,
      date: event.date,
      time: event.time,
      duration: event.duration,
      location: event.location,
      type: event.type,
      participants: event.participants.join(', '),
      allDay: event.all_day,
      recurring: event.recurring,
      recurrenceType: event.recurrence_type || 'weekly',
    })
    setIsEditMode(true)
    setShowForm(true)
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      date: '',
      time: '09:00',
      duration: 60,
      location: '',
      type: 'meeting',
      participants: '',
      allDay: false,
      recurring: false,
      recurrenceType: 'weekly',
    })
    setSelectedEvent(null)
    setIsEditMode(false)
  }

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev)
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1)
      } else {
        newDate.setMonth(newDate.getMonth() + 1)
      }
      return newDate
    })
  }

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const days = []

    // Dias do mês anterior
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const day = new Date(year, month, -i)
      days.push({ date: day, isCurrentMonth: false })
    }

    // Dias do mês atual
    for (let i = 1; i <= daysInMonth; i++) {
      const day = new Date(year, month, i)
      days.push({ date: day, isCurrentMonth: true })
    }

    // Dias do próximo mês
    const remainingDays = 42 - days.length
    for (let i = 1; i <= remainingDays; i++) {
      const day = new Date(year, month + 1, i)
      days.push({ date: day, isCurrentMonth: false })
    }

    return days
  }

  const getEventsForDay = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0]
    return filteredEvents.filter((event) => event.date === dateStr)
  }

  const getUpcomingEvents = () => {
    const today = new Date()
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)

    return filteredEvents
      .filter((event) => {
        const eventDate = new Date(event.date)
        return eventDate >= today && eventDate <= nextWeek
      })
      .slice(0, 5)
  }

  const getEventStats = () => {
    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]

    const total = events.length
    const todayEvents = events.filter((e) => e.date === todayStr).length
    const upcoming = events.filter((e) => new Date(e.date) > today).length
    const thisMonth = events.filter((e) => {
      const eventDate = new Date(e.date)
      return (
        eventDate.getMonth() === today.getMonth() &&
        eventDate.getFullYear() === today.getFullYear()
      )
    }).length

    return { total, todayEvents, upcoming, thisMonth }
  }

  const stats = getEventStats()

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/10 rounded-lg w-64"></div>
          <div className="h-96 bg-white/10 rounded-2xl"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <CalendarIcon className="w-8 h-8 text-blue-400" />
            Agenda
          </h1>
          <p className="text-white/70 mt-1">
            Organize seus compromissos e eventos
          </p>
        </div>

        <button onClick={() => setShowForm(true)} className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Novo Evento
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="text-center">
            <p className="text-2xl font-bold text-white">{stats.total}</p>
            <p className="text-white/70 text-sm">Total</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="text-center">
            <p className="text-2xl font-bold text-green-400">
              {stats.todayEvents}
            </p>
            <p className="text-white/70 text-sm">Hoje</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-400">{stats.upcoming}</p>
            <p className="text-white/70 text-sm">Próximos</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-400">
              {stats.thisMonth}
            </p>
            <p className="text-white/70 text-sm">Este Mês</p>
          </div>
        </div>
      </div>

      {/* Filters and Navigation */}
      <div className="glass-card p-4 rounded-2xl">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <FunnelIcon className="w-5 h-5 text-white/70" />
              <span className="text-white/70 text-sm">Filtros:</span>
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-dark py-2 px-3 text-sm"
            >
              <option value="all">Todos os tipos</option>
              {eventTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4">
            {/* Month Navigation */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateMonth('prev')}
                className="p-2 hover:bg-white/10 rounded-lg text-white/70 hover:text-white"
              >
                <ChevronLeftIcon className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-semibold text-white min-w-[180px] text-center">
                {currentDate.toLocaleDateString('pt-BR', {
                  month: 'long',
                  year: 'numeric',
                })}
              </h3>

              <button
                onClick={() => navigateMonth('next')}
                className="p-2 hover:bg-white/10 rounded-lg text-white/70 hover:text-white"
              >
                <ChevronRightIcon className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={() => setCurrentDate(new Date())}
              className="btn-ghost text-sm"
            >
              Hoje
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2">
          <div className="glass-card p-6 rounded-2xl">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-2 mb-4">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
                <div
                  key={day}
                  className="text-center text-sm font-medium text-white/70 py-2"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-2">
              {getDaysInMonth(currentDate).map((day, index) => {
                const dayEvents = getEventsForDay(day.date)
                const isToday =
                  day.date.toDateString() === new Date().toDateString()
                const isSelected =
                  selectedDate &&
                  day.date.toDateString() === selectedDate.toDateString()

                return (
                  <div
                    key={index}
                    onClick={() => setSelectedDate(day.date)}
                    className={`
                      relative min-h-[80px] p-2 rounded-lg cursor-pointer transition-all
                      ${
                        day.isCurrentMonth
                          ? 'hover:bg-white/10'
                          : 'text-white/30 hover:bg-white/5'
                      }
                      ${isToday ? 'bg-blue-500/20 ring-2 ring-blue-500/50' : ''}
                      ${isSelected ? 'bg-white/20' : ''}
                    `}
                  >
                    <div
                      className={`text-sm font-medium ${
                        isToday ? 'text-blue-300' : 'text-white'
                      }`}
                    >
                      {day.date.getDate()}
                    </div>

                    {/* Events indicators */}
                    <div className="space-y-1 mt-1">
                      {dayEvents.slice(0, 3).map((event) => (
                        <div
                          key={event.id}
                          className={`text-xs px-2 py-1 rounded truncate ${event.color} text-white`}
                          title={event.title}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-white/50 px-2">
                          +{dayEvents.length - 3} mais
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Events List */}
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-2xl">
            <h3 className="text-lg font-semibold text-white mb-4">
              Próximos Eventos
            </h3>

            <div className="space-y-3">
              {getUpcomingEvents().length === 0 ? (
                <p className="text-white/50 text-sm text-center py-8">
                  Nenhum evento próximo
                </p>
              ) : (
                getUpcomingEvents().map((event) => {
                  const eventDate = new Date(event.date)
                  const eventType = eventTypes.find((t) => t.id === event.type)
                  const Icon = eventType?.icon || CalendarIcon

                  return (
                    <div key={event.id} className="task-item group">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${event.color}/20`}
                        >
                          <Icon
                            className={`w-5 h-5 ${event.color.replace('bg-', 'text-')}`}
                          />
                        </div>

                        <div className="flex-1">
                          <h4 className="font-medium text-white">
                            {event.title}
                          </h4>
                          <p className="text-sm text-white/70 flex items-center gap-2 mt-1">
                            <CalendarIcon className="w-4 h-4" />
                            {isToday(eventDate)
                              ? 'Hoje'
                              : isTomorrow(eventDate)
                                ? 'Amanhã'
                                : formatDate(eventDate)}
                            {!event.all_day && (
                              <>
                                <ClockIcon className="w-4 h-4 ml-2" />
                                {event.time}
                              </>
                            )}
                          </p>

                          {event.location && (
                            <p className="text-xs text-white/50 flex items-center gap-1 mt-1">
                              <MapPinIcon className="w-3 h-3" />
                              {event.location}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => startEditEvent(event)}
                            className="p-1 rounded text-white/50 hover:text-white"
                          >
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(event.id)}
                            className="p-1 rounded text-white/50 hover:text-red-400"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="glass-card p-4 rounded-2xl">
            <h3 className="text-lg font-semibold text-white mb-4">
              Tipos de Evento
            </h3>

            <div className="space-y-2">
              {eventTypes.map((type) => (
                <div key={type.id} className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full ${type.color}`} />
                  <span className="text-sm text-white/70">{type.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Event Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div
            className="modal-content max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">
                {isEditMode ? 'Editar Evento' : 'Novo Evento'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-white/70 hover:text-white"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-white/70 text-sm font-medium mb-2">
                  Título *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="input-dark w-full"
                  placeholder="Ex: Reunião de equipe"
                />
              </div>

              <div>
                <label className="block text-white/70 text-sm font-medium mb-2">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="input-dark w-full h-20 resize-none"
                  placeholder="Descrição do evento..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Data *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="input-dark w-full"
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Horário
                  </label>
                  <input
                    type="time"
                    value={formData.time}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, time: e.target.value }))
                    }
                    className="input-dark w-full"
                    disabled={formData.allDay}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Duração (minutos)
                  </label>
                  <input
                    type="number"
                    value={formData.duration}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        duration: Number(e.target.value),
                      }))
                    }
                    className="input-dark w-full"
                    min="15"
                    step="15"
                    disabled={formData.allDay}
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Tipo
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        type: e.target.value as any,
                      }))
                    }
                    className="input-dark w-full"
                  >
                    {eventTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-white/70 text-sm font-medium mb-2">
                  Local
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      location: e.target.value,
                    }))
                  }
                  className="input-dark w-full"
                  placeholder="Ex: Sala de reuniões, Online, etc."
                />
              </div>

              <div>
                <label className="block text-white/70 text-sm font-medium mb-2">
                  Participantes (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={formData.participants}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      participants: e.target.value,
                    }))
                  }
                  className="input-dark w-full"
                  placeholder="Ex: João, Maria, Pedro"
                />
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.allDay}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        allDay: e.target.checked,
                      }))
                    }
                    className="rounded border-gray-300"
                  />
                  <span className="text-white/70 text-sm">
                    Evento de dia inteiro
                  </span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.recurring}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        recurring: e.target.checked,
                      }))
                    }
                    className="rounded border-gray-300"
                  />
                  <span className="text-white/70 text-sm">
                    Evento recorrente
                  </span>
                </label>
              </div>

              {formData.recurring && (
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Repetir
                  </label>
                  <select
                    value={formData.recurrenceType}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        recurrenceType: e.target.value as any,
                      }))
                    }
                    className="input-dark w-full"
                  >
                    <option value="daily">Diariamente</option>
                    <option value="weekly">Semanalmente</option>
                    <option value="monthly">Mensalmente</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={isEditMode ? handleUpdateEvent : handleCreateEvent}
                className="btn-primary flex-1"
              >
                {isEditMode ? 'Atualizar' : 'Criar'} Evento
              </button>
              <button
                onClick={() => {
                  setShowForm(false)
                  resetForm()
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
