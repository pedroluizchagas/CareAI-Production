// Cliente API centralizado para CareAI
// Conecta com todas as APIs do backend Go

import {
  ApiResponse,
  Task,
  Note,
  Goal,
  Event,
  Transaction,
  Budget,
  UserProfile,
  Conversation,
  ChatMessage,
  Priority,
  EventType,
  NoteCategory,
} from '@/shared/types/app-types'

// Tipos centralizados importados - prontos para uso

// Interface específica para conversas da API
interface ApiConversation {
  id: string
  user_id: string
  title: string
  last_message?: string
  created_at: string
  updated_at: string
}

// Interface específica para mensagens da API
interface ApiMessage {
  id: string
  conversation_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  created_at: string
}

class ApiClient {
  private baseURL: string
  private token: string | null = null

  constructor(
    baseURL = process.env['NEXT_PUBLIC_API_BASE_URL'] || 'http://localhost:8080'
  ) {
    this.baseURL = baseURL
    this.loadToken()
  }

  // ===============================
  // TOKEN MANAGEMENT
  // ===============================

  private loadToken() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('careai_auth_token')
    }
  }

  private saveToken(token: string) {
    this.token = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('careai_auth_token', token)
    }
  }

  private clearToken() {
    this.token = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('careai_auth_token')
      localStorage.removeItem('careai_user_data')
    }
  }

  // ===============================
  // HTTP METHODS
  // ===============================

  private async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    }

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      const data = await response.json()

      if (!response.ok) {
        // Se token expirado, limpar e redirecionar para login
        if (response.status === 401) {
          this.clearToken()
          if (typeof window !== 'undefined') {
            window.location.href = '/auth/login'
          }
        }
        throw new Error(data.error || data.message || 'Erro na requisição')
      }

      return { data, success: true }
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error)
      throw error
    }
  }

  private async get<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' })
  }

  private async post<T = any>(
    endpoint: string,
    data?: any
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : null,
    })
  }

  private async put<T = any>(
    endpoint: string,
    data?: any
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : null,
    })
  }

  private async patch<T = any>(
    endpoint: string,
    data?: any
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : null,
    })
  }

  private async delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' })
  }

  // ===============================
  // AUTHENTICATION
  // ===============================

  async register(userData: {
    name: string
    email: string
    password: string
    phone?: string
  }): Promise<ApiResponse<{ user: UserProfile; access_token: string }>> {
    const response = await this.post<{
      user: UserProfile
      access_token: string
    }>('/api/auth/register', userData)
    if (response.data?.access_token) {
      this.saveToken(response.data.access_token)
    }
    return response
  }

  async login(credentials: {
    email: string
    password: string
  }): Promise<ApiResponse<{ user: UserProfile; access_token: string }>> {
    const response = await this.post<{
      user: UserProfile
      access_token: string
    }>('/api/auth/login', credentials)
    if (response.data?.access_token) {
      this.saveToken(response.data.access_token)
    }
    return response
  }

  async refreshToken(): Promise<ApiResponse<{ access_token: string }>> {
    const response = await this.post<{ access_token: string }>(
      '/api/auth/refresh'
    )
    if (response.data?.access_token) {
      this.saveToken(response.data.access_token)
    }
    return response
  }

  async logout(): Promise<ApiResponse> {
    const response = await this.delete('/api/auth/logout')
    this.clearToken()
    return response
  }

  // ===============================
  // USER MANAGEMENT
  // ===============================

  async getProfile(): Promise<ApiResponse<UserProfile>> {
    return this.get<UserProfile>('/api/users/profile')
  }

  async updateProfile(
    userData: Partial<UserProfile>
  ): Promise<ApiResponse<UserProfile>> {
    return this.put<UserProfile>('/api/users/profile', userData)
  }

  async getUserStats(): Promise<ApiResponse<any>> {
    return this.get('/api/users/stats')
  }

  // ===============================
  // TASKS
  // ===============================

  async getTasks(filters?: {
    category?: string
    priority?: string
    completed?: boolean
  }): Promise<ApiResponse<Task[]>> {
    const params = new URLSearchParams()
    if (filters?.category) params.append('category', filters.category)
    if (filters?.priority) params.append('priority', filters.priority)
    if (filters?.completed !== undefined)
      params.append('completed', filters.completed.toString())

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.get<Task[]>(`/api/tasks${query}`)
  }

  async createTask(taskData: {
    title: string
    description?: string
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    category: string
    due_date?: string
  }): Promise<ApiResponse<Task>> {
    return this.post<Task>('/api/tasks', taskData)
  }

  async getTask(id: string): Promise<ApiResponse<Task>> {
    return this.get<Task>(`/api/tasks/${id}`)
  }

  async updateTask(
    id: string,
    taskData: Partial<Task>
  ): Promise<ApiResponse<Task>> {
    return this.put<Task>(`/api/tasks/${id}`, taskData)
  }

  async deleteTask(id: string): Promise<ApiResponse> {
    return this.delete(`/api/tasks/${id}`)
  }

  async toggleTaskComplete(id: string): Promise<ApiResponse<Task>> {
    return this.patch<Task>(`/api/tasks/${id}/complete`)
  }

  // ===============================
  // NOTES
  // ===============================

  async getNotes(filters?: {
    category?: string
    search?: string
  }): Promise<ApiResponse<Note[]>> {
    const params = new URLSearchParams()
    if (filters?.category) params.append('category', filters.category)
    if (filters?.search) params.append('search', filters.search)

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.get<Note[]>(`/api/notes${query}`)
  }

  async createNote(noteData: {
    title: string
    content?: string
    category: string
    tags?: string[]
  }): Promise<ApiResponse<Note>> {
    return this.post<Note>('/api/notes', noteData)
  }

  async getNote(id: string): Promise<ApiResponse<Note>> {
    return this.get<Note>(`/api/notes/${id}`)
  }

  async updateNote(
    id: string,
    noteData: Partial<Note>
  ): Promise<ApiResponse<Note>> {
    return this.put<Note>(`/api/notes/${id}`, noteData)
  }

  async deleteNote(id: string): Promise<ApiResponse> {
    return this.delete(`/api/notes/${id}`)
  }

  async toggleNoteFavorite(id: string): Promise<ApiResponse<Note>> {
    return this.patch<Note>(`/api/notes/${id}/favorite`)
  }

  // ===============================
  // GOALS
  // ===============================

  async getGoals(filters?: {
    category?: string
    priority?: string
    completed?: boolean
  }): Promise<ApiResponse<Goal[]>> {
    const params = new URLSearchParams()
    if (filters?.category) params.append('category', filters.category)
    if (filters?.priority) params.append('priority', filters.priority)
    if (filters?.completed !== undefined)
      params.append('completed', filters.completed.toString())

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.get<Goal[]>(`/api/goals${query}`)
  }

  async createGoal(goalData: {
    title: string
    description?: string
    target: number
    current?: number
    unit: string
    category: string
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    due_date?: string
  }): Promise<ApiResponse<Goal>> {
    return this.post<Goal>('/api/goals', goalData)
  }

  async getGoal(id: string): Promise<ApiResponse<Goal>> {
    return this.get<Goal>(`/api/goals/${id}`)
  }

  async updateGoal(
    id: string,
    goalData: Partial<Goal>
  ): Promise<ApiResponse<Goal>> {
    return this.put<Goal>(`/api/goals/${id}`, goalData)
  }

  async deleteGoal(id: string): Promise<ApiResponse> {
    return this.delete(`/api/goals/${id}`)
  }

  async updateGoalProgress(
    id: string,
    current: number
  ): Promise<ApiResponse<Goal>> {
    return this.patch<Goal>(`/api/goals/${id}/progress`, { current })
  }

  // ===============================
  // EVENTS
  // ===============================

  async getEvents(filters?: {
    type?: string
    date_from?: string
    date_to?: string
    all_day?: boolean
  }): Promise<ApiResponse<Event[]>> {
    const params = new URLSearchParams()
    if (filters?.type) params.append('type', filters.type)
    if (filters?.date_from) params.append('date_from', filters.date_from)
    if (filters?.date_to) params.append('date_to', filters.date_to)
    if (filters?.all_day !== undefined)
      params.append('all_day', filters.all_day.toString())

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.get<Event[]>(`/api/events${query}`)
  }

  async createEvent(eventData: {
    title: string
    description?: string
    date: string
    time?: string
    duration?: number
    location?: string
    type?: string
    participants?: string[]
    all_day?: boolean
    recurring?: boolean
    recurrence_type?: string
  }): Promise<ApiResponse<Event>> {
    return this.post<Event>('/api/events', eventData)
  }

  async getEvent(id: string): Promise<ApiResponse<Event>> {
    return this.get<Event>(`/api/events/${id}`)
  }

  async updateEvent(
    id: string,
    eventData: Partial<Event>
  ): Promise<ApiResponse<Event>> {
    return this.put<Event>(`/api/events/${id}`, eventData)
  }

  async deleteEvent(id: string): Promise<ApiResponse> {
    return this.delete(`/api/events/${id}`)
  }

  // ===============================
  // FINANCES
  // ===============================

  async getTransactions(filters?: {
    type?: 'income' | 'expense'
    category?: string
    date_from?: string
    date_to?: string
  }): Promise<ApiResponse<Transaction[]>> {
    const params = new URLSearchParams()
    if (filters?.type) params.append('type', filters.type)
    if (filters?.category) params.append('category', filters.category)
    if (filters?.date_from) params.append('date_from', filters.date_from)
    if (filters?.date_to) params.append('date_to', filters.date_to)

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.get<Transaction[]>(`/api/finances/transactions${query}`)
  }

  async createTransaction(transactionData: {
    type: 'income' | 'expense'
    amount: number
    description: string
    category: string
    date: string
    recurring?: boolean
    recurring_type?: string
  }): Promise<ApiResponse<Transaction>> {
    return this.post<Transaction>('/api/finances/transactions', transactionData)
  }

  async getTransaction(id: string): Promise<ApiResponse<Transaction>> {
    return this.get<Transaction>(`/api/finances/transactions/${id}`)
  }

  async updateTransaction(
    id: string,
    transactionData: Partial<Transaction>
  ): Promise<ApiResponse<Transaction>> {
    return this.put<Transaction>(
      `/api/finances/transactions/${id}`,
      transactionData
    )
  }

  async deleteTransaction(id: string): Promise<ApiResponse> {
    return this.delete(`/api/finances/transactions/${id}`)
  }

  async getBudgets(filters?: {
    category?: string
    period?: 'weekly' | 'monthly'
  }): Promise<ApiResponse<Budget[]>> {
    const params = new URLSearchParams()
    if (filters?.category) params.append('category', filters.category)
    if (filters?.period) params.append('period', filters.period)

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.get<Budget[]>(`/api/finances/budgets${query}`)
  }

  async createBudget(budgetData: {
    category: string
    limit_amount: number
    period?: 'weekly' | 'monthly'
  }): Promise<ApiResponse<Budget>> {
    return this.post<Budget>('/api/finances/budgets', budgetData)
  }

  async updateBudget(
    id: string,
    budgetData: Partial<Budget>
  ): Promise<ApiResponse<Budget>> {
    return this.put<Budget>(`/api/finances/budgets/${id}`, budgetData)
  }

  async deleteBudget(id: string): Promise<ApiResponse> {
    return this.delete(`/api/finances/budgets/${id}`)
  }

  // ===============================
  // CHAT
  // ===============================

  async getConversations(
    includeMessages = false
  ): Promise<ApiResponse<Conversation[]>> {
    const query = includeMessages ? '?include_messages=true' : ''
    return this.get<Conversation[]>(`/api/chat/conversations${query}`)
  }

  async createConversation(conversationData: {
    title?: string
  }): Promise<ApiResponse<Conversation>> {
    return this.post<Conversation>('/api/chat/conversations', conversationData)
  }

  async getConversation(id: string): Promise<ApiResponse<Conversation>> {
    return this.get<Conversation>(`/api/chat/conversations/${id}`)
  }

  async updateConversation(
    id: string,
    conversationData: {
      title?: string
    }
  ): Promise<ApiResponse<Conversation>> {
    return this.put<Conversation>(
      `/api/chat/conversations/${id}`,
      conversationData
    )
  }

  async deleteConversation(id: string): Promise<ApiResponse> {
    return this.delete(`/api/chat/conversations/${id}`)
  }

  async createMessage(
    conversationId: string,
    messageData: {
      role: 'user' | 'assistant' | 'system'
      content: string
    }
  ): Promise<ApiResponse<ChatMessage>> {
    return this.post<ChatMessage>(
      `/api/chat/conversations/${conversationId}/messages`,
      messageData
    )
  }

  async getMessages(
    conversationId: string
  ): Promise<ApiResponse<ChatMessage[]>> {
    return this.get<ChatMessage[]>(
      `/api/chat/conversations/${conversationId}/messages`
    )
  }

  // ===============================
  // SETTINGS
  // ===============================

  async getSettings(): Promise<ApiResponse<any>> {
    // Assuming Settings type is not defined in app-types, using 'any' for now
    return this.get<any>('/api/settings')
  }

  async createSettings(settingsData: {
    notifications?: Record<string, any>
    appearance?: Record<string, any>
    privacy?: Record<string, any>
    general?: Record<string, any>
  }): Promise<ApiResponse<any>> {
    // Assuming Settings type is not defined in app-types, using 'any' for now
    return this.post<any>('/api/settings', settingsData)
  }

  async updateSettings(settingsData: {
    notifications?: Record<string, any>
    appearance?: Record<string, any>
    privacy?: Record<string, any>
    general?: Record<string, any>
  }): Promise<ApiResponse<any>> {
    // Assuming Settings type is not defined in app-types, using 'any' for now
    return this.put<any>('/api/settings', settingsData)
  }

  async resetSettings(): Promise<ApiResponse<any>> {
    // Assuming Settings type is not defined in app-types, using 'any' for now
    return this.post<any>('/api/settings/reset')
  }

  // ===============================
  // UTILITY METHODS
  // ===============================

  isAuthenticated(): boolean {
    return !!this.token
  }

  getToken(): string | null {
    return this.token
  }

  setBaseURL(url: string) {
    this.baseURL = url
  }
}

// Singleton instance
export const apiClient = new ApiClient()

// Export types for use in components
export type {
  UserProfile,
  Task,
  Note,
  Goal,
  Event,
  Transaction,
  Budget,
  Conversation,
  ChatMessage,
  Priority,
  EventType,
  NoteCategory,
}

export default apiClient
