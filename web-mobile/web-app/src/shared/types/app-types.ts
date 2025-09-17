// Tipos centrais da aplicação CareAI - Web Mobile
// Padronizados e consistentes entre componentes

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
export type EventType =
  | 'meeting'
  | 'task'
  | 'reminder'
  | 'personal'
  | 'work'
  | 'health'
  | 'other'
export type NoteCategory =
  | 'Pessoal'
  | 'Trabalho'
  | 'Estudos'
  | 'Projetos'
  | 'Ideias'
  | 'Receitas'
  | 'Viagem'
  | 'Saúde'
  | 'Outros'

// Interfaces para entidades principais
export interface Task {
  id: string
  user_id: string
  title: string
  description?: string
  priority: Priority
  category: string
  completed: boolean
  due_date?: string // ISO 8601 string
  created_at: string // ISO 8601 string
  updated_at: string // ISO 8601 string
}

export interface Note {
  id: string
  user_id: string
  title: string
  content?: string
  category: NoteCategory
  tags: string[]
  favorite: boolean
  created_at: string // ISO 8601 string
  updated_at: string // ISO 8601 string
}

export interface Goal {
  id: string
  user_id: string
  title: string
  description?: string
  target: number
  current: number
  unit: string
  category: string
  priority: Priority
  completed: boolean
  progress: number
  due_date?: string // ISO 8601 string
  created_at: string // ISO 8601 string
  updated_at: string // ISO 8601 string
}

export interface Event {
  id: string
  user_id: string
  title: string
  description?: string
  date: string // ISO 8601 string
  time?: string // HH:MM format
  duration: number // minutes
  location?: string
  type: EventType
  participants: string[]
  all_day: boolean
  recurring: boolean
  recurrence_type?: 'daily' | 'weekly' | 'monthly'
  created_at: string // ISO 8601 string
  updated_at: string // ISO 8601 string
}

export interface Transaction {
  id: string
  user_id: string
  type: 'income' | 'expense'
  amount: number
  description: string
  category: string
  date: string // ISO 8601 string
  recurring: boolean
  recurring_type?: 'daily' | 'weekly' | 'monthly' | 'yearly'
  created_at: string // ISO 8601 string
  updated_at: string // ISO 8601 string
}

export interface Budget {
  id: string
  user_id: string
  category: string
  budget_amount: number
  spent_amount: number
  remaining_amount: number
  month: number
  year: number
  created_at: string // ISO 8601 string
  updated_at: string // ISO 8601 string
}

// Interfaces para formulários
export interface TaskFormData {
  title: string
  description: string
  priority: Priority
  category: string
  dueDate: string
}

export interface EventFormData {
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

export interface NoteFormData {
  title: string
  content: string
  category: NoteCategory
  tags: string
}

// Interface para Chat
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  status?: 'sending' | 'sent' | 'delivered' | 'error'
  metadata?: Record<string, any>
}

export interface Conversation {
  id: string
  user_id: string
  title: string
  last_message?: string
  created_at: string // ISO 8601 string
  updated_at: string // ISO 8601 string
}

// Interfaces para API
export interface ApiResponse<T = any> {
  data?: T
  message?: string
  error?: string
  details?: string
  success: boolean
}

// Interfaces para Dashboard
export interface DashboardStats {
  tasksCompleted: number
  tasksTotal: number
  upcomingEvents: number
  activeGoals: number
  notesCount: number
  productivityScore: number
}

export interface Notification {
  id: string
  type: 'info' | 'warning' | 'success' | 'error'
  title: string
  message: string
  read: boolean
  created_at: string // ISO 8601 string
}

// Interfaces para Profile
export interface UserProfile {
  id: string
  name: string
  email: string
  phone?: string
  birthDate?: string
  location?: string
  occupation?: string
  bio?: string
  website?: string
  avatar?: string
  joinedAt: string // ISO 8601 string
  lastActiveAt: string // ISO 8601 string
}

export interface UserStats {
  tasksCompleted: number
  notesCreated: number
  goalsAchieved: number
  daysActive: number
  currentStreak: number
  productivityScore: number
}

export interface FinancialSummary {
  totalIncome: number
  totalExpenses: number
  balance: number
  monthlyBudget: number
  spent: number
  remaining: number
}
