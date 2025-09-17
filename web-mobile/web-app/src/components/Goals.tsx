'use client'

import { useState, useEffect } from 'react'
import { formatDate, calculateProgress } from '@/lib/utils'
import apiClient, { Goal as ApiGoal } from '@/lib/api-client'
import {
  PlusIcon,
  TrophyIcon,
  CalendarIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  FireIcon,
  TrashIcon,
  PencilIcon,
  XMarkIcon,
  PlayIcon,
  PauseIcon,
  FlagIcon,
  StarIcon,
  ArrowTrendingUpIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'
import {
  TrophyIcon as TrophySolidIcon,
  StarIcon as StarSolidIcon,
} from '@heroicons/react/24/solid'

interface Goal {
  id: string
  title: string
  description?: string
  target: number
  current: number
  unit: string
  category: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  due_date?: string
  completed: boolean
  progress: number
  created_at: string
  updated_at: string
  user_id: string
}

interface GoalFormData {
  title: string
  description: string
  target: number
  current: number
  unit: string
  category: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  due_date: string
}

export default function Goals() {
  const [goals, setGoals] = useState<ApiGoal[]>([])
  const [filteredGoals, setFilteredGoals] = useState<ApiGoal[]>([])
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [showForm, setShowForm] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<ApiGoal | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<GoalFormData>({
    title: '',
    description: '',
    target: 100,
    current: 0,
    unit: 'unidades',
    category: 'Pessoal',
    priority: 'MEDIUM',
    due_date: '',
  })

  const categories = [
    'Pessoal',
    'Saúde',
    'Trabalho',
    'Finanças',
    'Estudos',
    'Fitness',
    'Família',
    'Hábitos',
    'Projetos',
    'Outros',
  ]

  const units = [
    'unidades',
    'dias',
    'horas',
    'minutos',
    'km',
    'kg',
    'páginas',
    'reais',
    'pontos',
    'vezes',
    '%',
  ]

  useEffect(() => {
    loadGoals()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [goals, filter, categoryFilter])

  const loadGoals = async () => {
    setIsLoading(true)
    try {
      console.log('Carregando metas da API...')
      const response = await apiClient.getGoals()

      if (response.data) {
        console.log('Metas carregadas:', response.data.length)
        setGoals(response.data)
      } else {
        console.log('Nenhuma meta encontrada')
        setGoals([])
      }
    } catch (error) {
      console.error('Erro ao carregar metas:', error)
      setGoals([])
    } finally {
      setIsLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = goals

    // Filtro por status
    if (filter === 'active') {
      filtered = filtered.filter((goal) => !goal.completed)
    } else if (filter === 'completed') {
      filtered = filtered.filter((goal) => goal.completed)
    }

    // Filtro por categoria
    if (categoryFilter !== 'all') {
      filtered = filtered.filter((goal) => goal.category === categoryFilter)
    }

    // Ordenar por prioridade e progresso
    filtered.sort((a, b) => {
      const priorityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
      const aPriority = priorityOrder[a.priority] || 2
      const bPriority = priorityOrder[b.priority] || 2

      if (aPriority !== bPriority) {
        return bPriority - aPriority
      }

      const aProgress = calculateProgress(a.current, a.target)
      const bProgress = calculateProgress(b.current, b.target)
      return bProgress - aProgress
    })

    setFilteredGoals(filtered)
  }

  const handleCreateGoal = async () => {
    if (!formData.title.trim()) {
      alert('Título é obrigatório')
      return
    }

    if (formData.target <= 0) {
      alert('Meta deve ser maior que zero')
      return
    }

    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/goals', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     title: formData.title,
      //     description: formData.description,
      //     target: formData.target,
      //     current: formData.current,
      //     unit: formData.unit,
      //     category: formData.category,
      //     priority: formData.priority,
      //     dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
      //     userId: 'user_1',
      //   }),
      // })

      // Simulação de criação
      const newGoal: Goal = {
        id: crypto.randomUUID(),
        title: formData.title,
        description: formData.description,
        target: formData.target,
        current: formData.current,
        unit: formData.unit,
        category: formData.category,
        priority: formData.priority,
        due_date: formData.due_date
          ? new Date(formData.due_date).toISOString()
          : null,
        completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        userId: 'user_1',
      }

      setGoals((prev) => [...prev, newGoal])
      resetForm()
      setShowForm(false)
    } catch (error) {
      console.error('Erro ao criar meta:', error)
      alert('Erro ao criar meta')
    }
  }

  const handleUpdateGoal = async () => {
    if (!selectedGoal || !formData.title.trim()) return

    try {
      // Aqui será integrado com a API real
      // const response = await fetch(`/api/goals/${selectedGoal.id}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     title: formData.title,
      //     description: formData.description,
      //     target: formData.target,
      //     current: formData.current,
      //     unit: formData.unit,
      //     category: formData.category,
      //     priority: formData.priority,
      //     dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
      //   }),
      // })

      // Simulação de atualização
      const updatedGoal: Goal = {
        ...selectedGoal,
        title: formData.title,
        description: formData.description,
        target: formData.target,
        current: formData.current,
        unit: formData.unit,
        category: formData.category,
        priority: formData.priority,
        dueDate: formData.dueDate
          ? new Date(formData.dueDate).toISOString()
          : null,
        completed: formData.current >= formData.target,
        updatedAt: new Date().toISOString(),
      }

      setGoals((prev) =>
        prev.map((goal) => (goal.id === selectedGoal.id ? updatedGoal : goal))
      )
      resetForm()
      setShowForm(false)
      setIsEditMode(false)
      setSelectedGoal(null)
    } catch (error) {
      console.error('Erro ao atualizar meta:', error)
      alert('Erro ao atualizar meta')
    }
  }

  const handleUpdateProgress = async (goal: Goal, newCurrent: number) => {
    if (newCurrent < 0) return
    if (newCurrent > goal.target) newCurrent = goal.target

    try {
      // Aqui será integrado com a API real
      // const response = await fetch(`/api/goals/${goal.id}`, {
      //   method: 'PATCH',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ current: newCurrent }),
      // })

      // Simulação de atualização
      const updatedGoal: Goal = {
        ...goal,
        current: newCurrent,
        completed: newCurrent >= goal.target,
        updatedAt: new Date().toISOString(),
      }

      setGoals((prev) => prev.map((g) => (g.id === goal.id ? updatedGoal : g)))

      // Celebrar se completou a meta
      if (newCurrent >= goal.target && !goal.completed) {
        alert(`🎉 Parabéns! Você completou a meta: ${goal.title}`)
      }
    } catch (error) {
      console.error('Erro ao atualizar progresso:', error)
    }
  }

  const handleDeleteGoal = async (goalId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta meta?')) return

    try {
      // Aqui será integrado com a API real
      // const response = await fetch(`/api/goals/${goalId}`, {
      //   method: 'DELETE',
      // })

      // Simulação de exclusão
      setGoals((prev) => prev.filter((goal) => goal.id !== goalId))
    } catch (error) {
      console.error('Erro ao excluir meta:', error)
      alert('Erro ao excluir meta')
    }
  }

  const startEditGoal = (goal: Goal) => {
    setSelectedGoal(goal)
    setFormData({
      title: goal.title,
      description: goal.description,
      target: goal.target,
      current: goal.current,
      unit: goal.unit,
      category: goal.category,
      priority: goal.priority,
      dueDate: goal.dueDate
        ? new Date(goal.dueDate).toISOString().split('T')[0]
        : '',
    })
    setIsEditMode(true)
    setShowForm(true)
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      target: 100,
      current: 0,
      unit: 'unidades',
      category: 'Pessoal',
      priority: 'MEDIUM',
      dueDate: '',
    })
    setSelectedGoal(null)
    setIsEditMode(false)
  }

  const getGoalStats = () => {
    const total = goals.length
    const completed = goals.filter((g) => g.completed).length
    const active = total - completed
    const overdue = goals.filter(
      (g) => !g.completed && g.dueDate && new Date(g.dueDate) < new Date()
    ).length

    return { total, completed, active, overdue }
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

  const getProgressColor = (progress: number) => {
    if (progress >= 100) return 'bg-green-500'
    if (progress >= 75) return 'bg-blue-500'
    if (progress >= 50) return 'bg-yellow-500'
    if (progress >= 25) return 'bg-orange-500'
    return 'bg-gray-500'
  }

  const stats = getGoalStats()

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/10 rounded-lg w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-white/10 rounded-2xl"></div>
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
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <TrophyIcon className="w-8 h-8 text-yellow-400" />
            Metas
          </h1>
          <p className="text-white/70 mt-1">Defina e alcance seus objetivos</p>
        </div>

        <button onClick={() => setShowForm(true)} className="btn-primary">
          <PlusIcon className="w-5 h-5 mr-2" />
          Nova Meta
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <TrophyIcon className="w-5 h-5 text-blue-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Completadas</p>
              <p className="text-2xl font-bold text-green-400">
                {stats.completed}
              </p>
            </div>
            <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
              <CheckCircleIcon className="w-5 h-5 text-green-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Ativas</p>
              <p className="text-2xl font-bold text-blue-400">{stats.active}</p>
            </div>
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <ArrowTrendingUpIcon className="w-5 h-5 text-blue-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Atrasadas</p>
              <p className="text-2xl font-bold text-red-400">{stats.overdue}</p>
            </div>
            <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
              <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 rounded-2xl">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <ChartBarIcon className="w-5 h-5 text-white/70" />
            <span className="text-white/70 text-sm">Filtros:</span>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="input-dark py-2 px-3 text-sm"
          >
            <option value="all">Todas</option>
            <option value="active">Ativas</option>
            <option value="completed">Completadas</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-dark py-2 px-3 text-sm"
          >
            <option value="all">Todas as categorias</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Goals List */}
      <div className="space-y-4">
        {filteredGoals.length === 0 ? (
          <div className="text-center py-12">
            <TrophyIcon className="w-16 h-16 text-white/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {goals.length === 0
                ? 'Nenhuma meta criada'
                : 'Nenhuma meta encontrada'}
            </h3>
            <p className="text-white/70 mb-6">
              {goals.length === 0
                ? 'Comece definindo suas primeiras metas e objetivos.'
                : 'Tente ajustar os filtros para encontrar suas metas.'}
            </p>
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <PlusIcon className="w-5 h-5 mr-2" />
              Criar Primeira Meta
            </button>
          </div>
        ) : (
          filteredGoals.map((goal) => {
            const progress = calculateProgress(goal.current, goal.target)
            const isOverdue =
              goal.dueDate &&
              new Date(goal.dueDate) < new Date() &&
              !goal.completed

            return (
              <div key={goal.id} className="task-item group">
                <div className="flex items-start gap-4">
                  <div className="mt-1">
                    {goal.completed ? (
                      <TrophySolidIcon className="w-6 h-6 text-yellow-400" />
                    ) : (
                      <TrophyIcon className="w-6 h-6 text-white/50" />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3
                            className={`font-semibold text-lg ${
                              goal.completed ? 'text-green-400' : 'text-white'
                            }`}
                          >
                            {goal.title}
                          </h3>
                          {goal.completed && (
                            <StarSolidIcon className="w-5 h-5 text-yellow-400" />
                          )}
                        </div>

                        {goal.description && (
                          <p className="text-white/70 text-sm mb-3">
                            {goal.description}
                          </p>
                        )}

                        {/* Progress Bar */}
                        <div className="mb-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-white/70">
                              {goal.current} / {goal.target} {goal.unit}
                            </span>
                            <span
                              className={`text-sm font-semibold ${
                                goal.completed ? 'text-green-400' : 'text-white'
                              }`}
                            >
                              {progress}%
                            </span>
                          </div>
                          <div className="w-full bg-white/10 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(progress)}`}
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                        </div>

                        {/* Progress Controls */}
                        <div className="flex items-center gap-2 mb-3">
                          <button
                            onClick={() =>
                              handleUpdateProgress(goal, goal.current - 1)
                            }
                            disabled={goal.current <= 0}
                            className="btn-ghost px-2 py-1 text-xs disabled:opacity-50"
                          >
                            -1
                          </button>
                          <button
                            onClick={() =>
                              handleUpdateProgress(goal, goal.current + 1)
                            }
                            disabled={goal.current >= goal.target}
                            className="btn-ghost px-2 py-1 text-xs disabled:opacity-50"
                          >
                            +1
                          </button>
                          <button
                            onClick={() =>
                              handleUpdateProgress(goal, goal.current + 5)
                            }
                            disabled={goal.current >= goal.target}
                            className="btn-ghost px-2 py-1 text-xs disabled:opacity-50"
                          >
                            +5
                          </button>
                        </div>

                        {/* Meta Info */}
                        <div className="flex flex-wrap items-center gap-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${getPriorityColor(goal.priority)}`}
                          >
                            {goal.priority}
                          </span>

                          <span className="text-xs text-white/50">
                            {goal.category}
                          </span>

                          {goal.dueDate && (
                            <span
                              className={`text-xs flex items-center gap-1 ${
                                isOverdue ? 'text-red-400' : 'text-white/50'
                              }`}
                            >
                              <CalendarIcon className="w-4 h-4" />
                              {formatDate(new Date(goal.due_date))}
                              {isOverdue && ' (Atrasada)'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => startEditGoal(goal)}
                          className="p-2 hover:bg-white/10 rounded-lg text-white/70 hover:text-white"
                          title="Editar"
                        >
                          <PencilIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteGoal(goal.id)}
                          className="p-2 hover:bg-white/10 rounded-lg text-white/70 hover:text-red-400"
                          title="Excluir"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Goal Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div
            className="modal-content max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">
                {isEditMode ? 'Editar Meta' : 'Nova Meta'}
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
                  placeholder="Ex: Correr 100km este mês"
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
                  placeholder="Descreva sua meta e motivação..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Meta *
                  </label>
                  <input
                    type="number"
                    value={formData.target}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        target: Number(e.target.value),
                      }))
                    }
                    className="input-dark w-full"
                    min="1"
                    placeholder="100"
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Progresso Atual
                  </label>
                  <input
                    type="number"
                    value={formData.current}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        current: Number(e.target.value),
                      }))
                    }
                    className="input-dark w-full"
                    min="0"
                    max={formData.target}
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Unidade
                  </label>
                  <select
                    value={formData.unit}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, unit: e.target.value }))
                    }
                    className="input-dark w-full"
                  >
                    {units.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Categoria
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className="input-dark w-full"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Prioridade
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        priority: e.target.value as any,
                      }))
                    }
                    className="input-dark w-full"
                  >
                    <option value="LOW">Baixa</option>
                    <option value="MEDIUM">Média</option>
                    <option value="HIGH">Alta</option>
                    <option value="CRITICAL">Crítica</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-white/70 text-sm font-medium mb-2">
                  Prazo (opcional)
                </label>
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      dueDate: e.target.value,
                    }))
                  }
                  className="input-dark w-full"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={isEditMode ? handleUpdateGoal : handleCreateGoal}
                className="btn-primary flex-1"
              >
                {isEditMode ? 'Atualizar' : 'Criar'} Meta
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
