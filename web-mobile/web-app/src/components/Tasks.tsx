'use client'

import { useState, useEffect } from 'react'
import { formatDate, getPriorityColor } from '@/lib/utils'
import { apiClient } from '@/lib/api-client'
import { useTasksSimple, SimpleTask } from '@/presentation/hooks/useTasksSimple'
import type { Priority } from '@/shared/types/app-types'
import {
  PlusIcon,
  CheckCircleIcon,
  ClockIcon,
  FunnelIcon,
  TrashIcon,
  PencilIcon,
  XMarkIcon,
  CalendarIcon,
  TagIcon,
  ExclamationTriangleIcon,
  CheckIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/react/24/solid'

export default function Tasks() {
  // Use the updated hook
  const {
    tasks,
    loading,
    error,
    isOnline,
    stats,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    loadTasks,
  } = useTasksSimple()

  const [filteredTasks, setFilteredTasks] = useState<SimpleTask[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [showForm, setShowForm] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedTask, setSelectedTask] = useState<SimpleTask | null>(null)
  const [formData, setFormData] = useState<{
    title: string
    description: string
    priority: Priority
    category: string
    dueDate: string
  }>({
    title: '',
    description: '',
    priority: 'MEDIUM',
    category: 'Trabalho',
    dueDate: '',
  })

  const categories = [
    'Trabalho',
    'Pessoal',
    'Estudo',
    'Saúde',
    'Família',
    'Projetos',
    'Compras',
    'Outros',
  ]

  useEffect(() => {
    applyFilters()
  }, [tasks, filter, priorityFilter, categoryFilter])

  const applyFilters = () => {
    let filtered = tasks

    // Filtro por status
    if (filter === 'pending') {
      filtered = filtered.filter((task) => task.status !== 'COMPLETED')
    } else if (filter === 'completed') {
      filtered = filtered.filter((task) => task.status === 'COMPLETED')
    }

    // Filtro por prioridade
    if (priorityFilter !== 'all') {
      filtered = filtered.filter((task) => task.priority === priorityFilter)
    }

    // Filtro por categoria
    if (categoryFilter !== 'all') {
      filtered = filtered.filter((task) => task.category === categoryFilter)
    }

    // Ordenar por prioridade e data
    filtered.sort((a, b) => {
      const priorityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
      const aPriority = priorityOrder[a.priority] || 2
      const bPriority = priorityOrder[b.priority] || 2

      if (aPriority !== bPriority) {
        return bPriority - aPriority
      }

      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    })

    setFilteredTasks(filtered)
  }

  const handleCreateTask = async () => {
    if (!formData.title.trim()) {
      alert('Título é obrigatório')
      return
    }

    try {
      console.log('➕ Criando nova tarefa...')
      const taskData = {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        category: formData.category,
        dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
      }

      const newTask = await createTask(taskData)

      if (newTask) {
        console.log('✅ Tarefa criada com sucesso')
        resetForm()
        setShowForm(false)
      }
    } catch (error) {
      console.error('❌ Erro ao criar tarefa:', error)
      alert('Erro ao criar tarefa')
    }
  }

  const handleUpdateTask = async () => {
    if (!selectedTask || !formData.title.trim()) {
      alert('Título é obrigatório')
      return
    }

    try {
      console.log('✏️ Atualizando tarefa...')
      const updateData = {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        category: formData.category,
      }

      const success = await updateTask(selectedTask.id, updateData)

      if (success) {
        console.log('✅ Tarefa atualizada com sucesso')
        resetForm()
        setIsEditMode(false)
        setShowForm(false)
        setSelectedTask(null)
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar tarefa:', error)
      alert('Erro ao atualizar tarefa')
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) {
      return
    }

    try {
      console.log('🗑️ Excluindo tarefa...')
      const success = await deleteTask(taskId)
      if (success) {
        console.log('✅ Tarefa excluída com sucesso')
      }
    } catch (error) {
      console.error('❌ Erro ao excluir tarefa:', error)
      alert('Erro ao excluir tarefa')
    }
  }

  const handleToggleComplete = async (task: SimpleTask) => {
    try {
      console.log(
        `🔄 ${task.status === 'COMPLETED' ? 'Desmarcando' : 'Marcando'} tarefa como concluída...`
      )
      const success = await toggleTaskComplete(task.id)

      if (success) {
        console.log('✅ Status da tarefa atualizado')
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar status da tarefa:', error)
      alert('Erro ao atualizar status da tarefa')
    }
  }

  const openEditForm = (task: SimpleTask) => {
    setSelectedTask(task)
    setFormData({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      category: task.category,
      dueDate: task.dueDate ? task.dueDate.toISOString().split('T')[0] : '',
    })
    setIsEditMode(true)
    setShowForm(true)
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      priority: 'MEDIUM',
      category: 'Trabalho',
      dueDate: '',
    })
    setSelectedTask(null)
    setIsEditMode(false)
  }

  const handleCloseForm = () => {
    resetForm()
    setShowForm(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div className="mb-4 sm:mb-0">
          <h1 className="text-2xl font-bold text-white">Tarefas</h1>
          <p className="text-neutral-400 mt-1">
            Gerencie suas tarefas e atividades
          </p>

          {/* Connection Status */}
          <div className="flex items-center mt-2 space-x-2">
            <div
              className={`w-2 h-2 rounded-full ${
                isOnline ? 'bg-green-400' : 'bg-red-400'
              }`}
            />
            <span className="text-xs text-neutral-500">
              {isOnline ? 'Conectado' : 'Offline'}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Nova Tarefa
          </button>

          <button
            onClick={loadTasks}
            className="inline-flex items-center px-4 py-2 bg-neutral-700 hover:bg-neutral-600 text-white text-sm font-medium rounded-lg transition-colors"
            disabled={loading}
          >
            🔄 Atualizar
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="w-5 h-5 text-red-400 mr-2" />
            <span className="text-red-400 text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <div className="text-2xl font-bold text-white">{stats.total}</div>
          <div className="text-sm text-neutral-400">Total</div>
        </div>
        <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <div className="text-2xl font-bold text-yellow-400">
            {stats.pending}
          </div>
          <div className="text-sm text-neutral-400">Pendentes</div>
        </div>
        <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <div className="text-2xl font-bold text-green-400">
            {stats.completed}
          </div>
          <div className="text-sm text-neutral-400">Concluídas</div>
        </div>
        <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <div className="text-2xl font-bold text-red-400">{stats.overdue}</div>
          <div className="text-sm text-neutral-400">Atrasadas</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as any)}
          className="px-3 py-2 bg-neutral-800 border border-neutral-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="all">Todas</option>
          <option value="pending">Pendentes</option>
          <option value="completed">Concluídas</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 bg-neutral-800 border border-neutral-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="all">Todas Prioridades</option>
          <option value="CRITICAL">Crítica</option>
          <option value="HIGH">Alta</option>
          <option value="MEDIUM">Média</option>
          <option value="LOW">Baixa</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 bg-neutral-800 border border-neutral-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="all">Todas Categorias</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {/* Task Form */}
      {showForm && (
        <div className="bg-neutral-800 p-6 rounded-lg border border-neutral-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">
              {isEditMode ? 'Editar Tarefa' : 'Nova Tarefa'}
            </h3>
            <button
              onClick={handleCloseForm}
              className="p-2 hover:bg-neutral-700 rounded-lg transition-colors"
            >
              <XMarkIcon className="w-5 h-5 text-neutral-400" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-2">
                Título *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Digite o título da tarefa"
                className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-2">
                Descrição
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Descrição opcional"
                rows={3}
                className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-2">
                  Prioridade
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      priority: e.target.value as Priority,
                    })
                  }
                  className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="LOW">Baixa</option>
                  <option value="MEDIUM">Média</option>
                  <option value="HIGH">Alta</option>
                  <option value="CRITICAL">Crítica</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-2">
                  Categoria
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-2">
                  Data de Vencimento
                </label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) =>
                    setFormData({ ...formData, dueDate: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-4">
              <button
                onClick={handleCloseForm}
                className="px-4 py-2 text-neutral-400 hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={isEditMode ? handleUpdateTask : handleCreateTask}
                disabled={loading || !formData.title.trim()}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-600 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
              >
                {loading
                  ? 'Salvando...'
                  : isEditMode
                    ? 'Atualizar'
                    : 'Criar Tarefa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tasks List */}
      <div className="space-y-3">
        {loading && tasks.length === 0 && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
            <p className="mt-2 text-neutral-400">Carregando tarefas...</p>
          </div>
        )}

        {!loading && filteredTasks.length === 0 && (
          <div className="text-center py-8">
            <ClipboardDocumentListIcon className="w-12 h-12 text-neutral-600 mx-auto mb-4" />
            <p className="text-neutral-400">
              {tasks.length === 0
                ? 'Nenhuma tarefa encontrada. Crie sua primeira tarefa!'
                : 'Nenhuma tarefa corresponde aos filtros selecionados.'}
            </p>
          </div>
        )}

        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className={`p-4 bg-neutral-800 border border-neutral-700 rounded-lg transition-all hover:border-neutral-600 ${
              task.status === 'COMPLETED' ? 'opacity-75' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <button
                onClick={() => handleToggleComplete(task)}
                disabled={loading}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center mt-0.5 transition-colors ${
                  task.status === 'COMPLETED'
                    ? 'bg-green-500 border-green-500'
                    : 'border-neutral-500 hover:border-neutral-400'
                } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {task.status === 'COMPLETED' && (
                  <CheckIcon className="w-3 h-3 text-white" />
                )}
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3
                    className={`text-white font-medium ${
                      task.status === 'COMPLETED' ? 'line-through' : ''
                    }`}
                  >
                    {task.title}
                  </h3>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => openEditForm(task)}
                      className="p-1 hover:bg-neutral-700 rounded transition-colors"
                    >
                      <PencilIcon className="w-4 h-4 text-neutral-400" />
                    </button>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-1 hover:bg-neutral-700 rounded transition-colors"
                    >
                      <TrashIcon className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>

                {task.description && (
                  <p className="text-sm text-neutral-400 mt-1 line-clamp-2">
                    {task.description}
                  </p>
                )}

                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center space-x-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        task.priority === 'CRITICAL'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : task.priority === 'HIGH'
                            ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                            : task.priority === 'MEDIUM'
                              ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                              : 'bg-green-500/10 text-green-400 border border-green-500/20'
                      }`}
                    >
                      {task.priority === 'CRITICAL'
                        ? 'Crítica'
                        : task.priority === 'HIGH'
                          ? 'Alta'
                          : task.priority === 'MEDIUM'
                            ? 'Média'
                            : 'Baixa'}
                    </span>

                    <span className="px-2 py-1 rounded text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      {task.category}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 text-xs text-neutral-500">
                    {task.dueDate && (
                      <div className="flex items-center">
                        <CalendarIcon className="w-3 h-3 mr-1" />
                        <span className={task.isOverdue ? 'text-red-400' : ''}>
                          {formatDate(task.dueDate)}
                        </span>
                      </div>
                    )}
                    <span>•</span>
                    <span>{formatDate(task.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
