'use client'

import { useState, useEffect } from 'react'
import { formatDate, calculateProductivityScore } from '@/lib/utils'
import {
  CalendarIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  TrophyIcon,
  ClockIcon,
  FireIcon,
  SparklesIcon,
  BellIcon,
  CogIcon,
  EyeIcon,
  EyeSlashIcon,
  XMarkIcon,
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  PlusIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  UserIcon,
  Squares2X2Icon,
  ArrowTrendingUpIcon,
  CurrencyDollarIcon,
  WalletIcon,
  BuildingLibraryIcon,
  BanknotesIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline'
import { BellIcon as BellSolidIcon } from '@heroicons/react/24/solid'

// Interfaces para tipagem
interface Task {
  id: string
  title: string
  description: string
  completed: boolean
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  category: string
  dueDate: string | null
  createdAt: string
  updatedAt: string
  userId: string
}

interface Goal {
  id: string
  title: string
  description: string
  target: number
  current: number
  unit: string
  category: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  dueDate: string | null
  completed: boolean
  createdAt: string
  updatedAt: string
  userId: string
}

interface Note {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  favorite: boolean
  createdAt: string
  updatedAt: string
  userId: string
}

interface Event {
  id: string
  title: string
  description: string
  location: string
  category: string
  startDate: string
  endDate: string | null
  allDay: boolean
  priority: string
  status: string
  reminder: string | null
  attendees: string | null
  createdAt: string
  updatedAt: string
}

interface DashboardStats {
  tasksCompleted: number
  tasksTotal: number
  upcomingEvents: number
  activeGoals: number
  notesCount: number
  productivityScore: number
}

interface FinancialSummary {
  totalAssets: number
  monthlyIncome: number
  monthlyExpenses: number
  monthlyNet: number
  savingsRate: number
  recentTransactions: Array<{
    id: string
    title: string
    amount: number
    type: 'INCOME' | 'EXPENSE'
    category: string
    date: string
  }>
}

interface Notification {
  id: string
  eventId: string
  title: string
  message: string
  eventTime: Date
  reminderTime: Date
  read: boolean
  dismissed: boolean
}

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

interface DashboardProps {
  activeView?: string
  setActiveView?: (view: ActiveView) => void
}

export default function Dashboard({ setActiveView }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats>({
    tasksCompleted: 0,
    tasksTotal: 0,
    upcomingEvents: 0,
    activeGoals: 0,
    notesCount: 0,
    productivityScore: 0,
  })
  const [tasks, setTasks] = useState<Task[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [financialSummary, setFinancialSummary] =
    useState<FinancialSummary | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [isLoading, setIsLoading] = useState(true)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false)

  // Simulação de carregamento de dados (sem mock, preparado para API real)
  useEffect(() => {
    const loadDashboardData = async () => {
      setIsLoading(true)
      try {
        // Aqui futuramente serão chamadas reais para a API
        // await loadTasks()
        // await loadNotes()
        // await loadGoals()
        // await loadEvents()
        // await loadFinancialSummary()

        // Por enquanto, mantemos os arrays vazios (sem dados mock)
        setStats({
          tasksCompleted: 0,
          tasksTotal: 0,
          upcomingEvents: 0,
          activeGoals: 0,
          notesCount: 0,
          productivityScore: 0,
        })
      } catch (error) {
        console.error('Erro ao carregar dados do dashboard:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  // Atualização do tempo atual
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getGreeting = () => {
    const hour = currentTime.getHours()
    if (hour < 12) return 'Bom dia'
    if (hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL':
        return 'priority-critical'
      case 'HIGH':
        return 'priority-high'
      case 'MEDIUM':
        return 'priority-medium'
      case 'LOW':
        return 'priority-low'
      default:
        return 'priority-medium'
    }
  }

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'new-task':
        setActiveView?.('tasks')
        break
      case 'new-note':
        setActiveView?.('notes')
        break
      case 'new-goal':
        setActiveView?.('goals')
        break
      case 'view-calendar':
        setActiveView?.('calendar')
        break
      case 'view-finances':
        setActiveView?.('finances')
        break
      default:
        break
    }
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-white/10 rounded-lg w-64 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-white/10 rounded-3xl"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">{getGreeting()} 👋</h1>
          <p className="text-white/70 mt-1">
            {formatDate(currentTime)} • {formatTime(currentTime)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative icon-btn"
          >
            {hasUnreadNotifications ? (
              <BellSolidIcon className="w-5 h-5 text-blue-400" />
            ) : (
              <BellIcon className="w-5 h-5 text-white" />
            )}
            {hasUnreadNotifications && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
            )}
          </button>

          <button className="btn-secondary">
            <AdjustmentsHorizontalIcon className="w-5 h-5 mr-2" />
            Personalizar
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Tarefas</p>
              <p className="text-2xl font-bold text-white">
                {stats.tasksCompleted}/{stats.tasksTotal}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-500/20 rounded-2xl flex items-center justify-center">
              <CheckCircleIcon className="w-6 h-6 text-blue-400" />
            </div>
          </div>
          <div className="mt-4 progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${stats.tasksTotal > 0 ? (stats.tasksCompleted / stats.tasksTotal) * 100 : 0}%`,
              }}
            ></div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Eventos</p>
              <p className="text-2xl font-bold text-white">
                {stats.upcomingEvents}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-500/20 rounded-2xl flex items-center justify-center">
              <CalendarIcon className="w-6 h-6 text-green-400" />
            </div>
          </div>
          <p className="text-white/50 text-xs mt-2">Próximos 7 dias</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Metas</p>
              <p className="text-2xl font-bold text-white">
                {stats.activeGoals}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-500/20 rounded-2xl flex items-center justify-center">
              <TrophyIcon className="w-6 h-6 text-purple-400" />
            </div>
          </div>
          <p className="text-white/50 text-xs mt-2">Em progresso</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Produtividade</p>
              <p className="text-2xl font-bold text-white">
                {stats.productivityScore}%
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-500/20 rounded-2xl flex items-center justify-center">
              <FireIcon className="w-6 h-6 text-orange-400" />
            </div>
          </div>
          <p className="text-white/50 text-xs mt-2">Esta semana</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="glass-card p-6 rounded-3xl">
        <h2 className="text-xl font-semibold text-white mb-4">Ações Rápidas</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            {
              id: 'new-task',
              name: 'Nova Tarefa',
              icon: PlusIcon,
              color: 'bg-blue-500/20 text-blue-400',
            },
            {
              id: 'new-note',
              name: 'Nova Nota',
              icon: DocumentTextIcon,
              color: 'bg-green-500/20 text-green-400',
            },
            {
              id: 'new-goal',
              name: 'Nova Meta',
              icon: TrophyIcon,
              color: 'bg-purple-500/20 text-purple-400',
            },
            {
              id: 'view-calendar',
              name: 'Agenda',
              icon: CalendarIcon,
              color: 'bg-orange-500/20 text-orange-400',
            },
            {
              id: 'view-finances',
              name: 'Finanças',
              icon: CurrencyDollarIcon,
              color: 'bg-emerald-500/20 text-emerald-400',
            },
          ].map((action) => {
            const Icon = action.icon
            return (
              <button
                key={action.id}
                onClick={() => handleQuickAction(action.id)}
                className="flex flex-col items-center p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all duration-300 hover:scale-105"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center ${action.color} mb-3`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium text-white">
                  {action.name}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Resumo de Atividades */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">
              Tarefas Recentes
            </h2>
            <button
              onClick={() => setActiveView?.('tasks')}
              className="text-blue-400 hover:text-blue-300 text-sm font-medium"
            >
              Ver todas
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircleIcon className="w-12 h-12 text-white/30 mx-auto mb-4" />
              <p className="text-white/70">Nenhuma tarefa encontrada</p>
              <button
                onClick={() => handleQuickAction('new-task')}
                className="btn-primary mt-4"
              >
                Criar primeira tarefa
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.slice(0, 3).map((task) => (
                <div key={task.id} className="task-item">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-3 h-3 rounded-full ${task.completed ? 'bg-green-500' : 'bg-gray-500'}`}
                      ></div>
                      <div>
                        <h3 className="font-medium text-white">{task.title}</h3>
                        <p className="text-white/50 text-sm">{task.category}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${getPriorityColor(task.priority)}`}
                    >
                      {task.priority}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">
              Próximos Eventos
            </h2>
            <button
              onClick={() => setActiveView?.('calendar')}
              className="text-blue-400 hover:text-blue-300 text-sm font-medium"
            >
              Ver agenda
            </button>
          </div>

          {events.length === 0 ? (
            <div className="text-center py-8">
              <CalendarIcon className="w-12 h-12 text-white/30 mx-auto mb-4" />
              <p className="text-white/70">Nenhum evento agendado</p>
              <button
                onClick={() => setActiveView?.('calendar')}
                className="btn-primary mt-4"
              >
                Agendar evento
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {events.slice(0, 3).map((event) => (
                <div
                  key={event.id}
                  className="dark-card-secondary p-4 rounded-2xl"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-white">{event.title}</h3>
                      <p className="text-white/50 text-sm">{event.location}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white/70 text-sm">
                        {formatDate(new Date(event.startDate))}
                      </p>
                      <p className="text-white/50 text-xs">{event.category}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Resumo Financeiro */}
      {financialSummary && (
        <div className="glass-card p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">
              Resumo Financeiro
            </h2>
            <button
              onClick={() => setActiveView?.('finances')}
              className="text-blue-400 hover:text-blue-300 text-sm font-medium"
            >
              Ver detalhes
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-white/70 text-sm">Patrimônio</p>
              <p className="text-2xl font-bold text-white">
                R$ {financialSummary.totalAssets.toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="text-center">
              <p className="text-white/70 text-sm">Receitas</p>
              <p className="text-2xl font-bold text-green-400">
                R$ {financialSummary.monthlyIncome.toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="text-center">
              <p className="text-white/70 text-sm">Despesas</p>
              <p className="text-2xl font-bold text-red-400">
                R$ {financialSummary.monthlyExpenses.toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="text-center">
              <p className="text-white/70 text-sm">Saldo</p>
              <p
                className={`text-2xl font-bold ${financialSummary.monthlyNet >= 0 ? 'text-green-400' : 'text-red-400'}`}
              >
                R$ {financialSummary.monthlyNet.toLocaleString('pt-BR')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
