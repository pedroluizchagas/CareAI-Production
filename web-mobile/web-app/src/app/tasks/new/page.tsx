'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import {
  ArrowLeftIcon,
  CheckIcon,
  XMarkIcon,
  CalendarDaysIcon,
  ClockIcon,
  TagIcon,
  FlagIcon,
  FolderIcon,
  DocumentTextIcon,
  StarIcon,
  BoltIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid'

import { AppLayout } from '../../../presentation/components/templates/AppLayout/AppLayout'
import { Button } from '../../../presentation/components/atoms/Button/Button'
import { Text } from '../../../presentation/components/atoms/Text/Text'
import { cn } from '../../../presentation/utils/cn'

// Types
type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

interface TaskFormData {
  title: string
  description: string
  priority: TaskPriority
  category: string
  dueDate: string
  dueTime: string
  tags: string[]
  estimatedHours: number
  estimatedMinutes: number
  isStarred: boolean
  notes: string
}

interface ValidationErrors {
  title?: string
  description?: string
  category?: string
  dueDate?: string
  estimatedTime?: string
}

const PREDEFINED_CATEGORIES = [
  'Trabalho',
  'Pessoal',
  'Saúde',
  'Finanças',
  'Educação',
  'Família',
  'Hobbies',
  'Compras',
  'Viagem',
  'Casa',
  'Metas',
  'Projetos',
]

const POPULAR_TAGS = [
  'urgente',
  'importante',
  'reunião',
  'desenvolvimento',
  'design',
  'marketing',
  'vendas',
  'financeiro',
  'pesquisa',
  'planejamento',
  'revisão',
  'aprovação',
  'entrega',
  'cliente',
  'interno',
]

export default function NewTaskPage() {
  const router = useRouter()
  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    description: '',
    priority: 'MEDIUM',
    category: '',
    dueDate: '',
    dueTime: '',
    tags: [],
    estimatedHours: 0,
    estimatedMinutes: 30,
    isStarred: false,
    notes: '',
  })
  const [errors, setErrors] = useState<ValidationErrors>({})
  const [newTag, setNewTag] = useState('')
  const [customCategory, setCustomCategory] = useState('')
  const [showCustomCategory, setShowCustomCategory] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Auto-save draft
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.title || formData.description) {
        localStorage.setItem('taskDraft', JSON.stringify(formData))
      }
    }, 1000)

    return () => clearTimeout(timer)
  }, [formData])

  // Load draft on mount
  useEffect(() => {
    const draft = localStorage.getItem('taskDraft')
    if (draft) {
      try {
        const parsedDraft = JSON.parse(draft)
        setFormData(parsedDraft)
      } catch (error) {
        console.error('Failed to load draft:', error)
      }
    }
  }, [])

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Título é obrigatório'
    } else if (formData.title.length < 3) {
      newErrors.title = 'Título deve ter pelo menos 3 caracteres'
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Descrição é obrigatória'
    } else if (formData.description.length < 10) {
      newErrors.description = 'Descrição deve ter pelo menos 10 caracteres'
    }

    if (!formData.category.trim()) {
      newErrors.category = 'Categoria é obrigatória'
    }

    if (
      formData.dueDate &&
      formData.dueDate < new Date().toISOString().split('T')[0]
    ) {
      newErrors.dueDate = 'Data de vencimento não pode ser no passado'
    }

    const totalMinutes =
      formData.estimatedHours * 60 + formData.estimatedMinutes
    if (totalMinutes <= 0) {
      newErrors.estimatedTime = 'Tempo estimado deve ser maior que zero'
    } else if (totalMinutes > 10080) {
      // 1 week
      newErrors.estimatedTime = 'Tempo estimado não pode exceder 1 semana'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    setLoading(true)

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500))

      const taskData = {
        ...formData,
        category: showCustomCategory ? customCategory : formData.category,
        estimatedMinutes:
          formData.estimatedHours * 60 + formData.estimatedMinutes,
        dueDate:
          formData.dueDate && formData.dueTime
            ? new Date(`${formData.dueDate}T${formData.dueTime}`)
            : formData.dueDate
              ? new Date(`${formData.dueDate}T09:00`)
              : undefined,
      }

      console.log('Creating task:', taskData)

      // Clear draft
      localStorage.removeItem('taskDraft')

      // Redirect to tasks page
      router.push('/tasks?created=true')
    } catch (error) {
      console.error('Failed to create task:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    if (formData.title || formData.description) {
      if (
        confirm('Descartar alterações? O rascunho será salvo automaticamente.')
      ) {
        router.back()
      }
    } else {
      router.back()
    }
  }

  const addTag = () => {
    if (
      newTag.trim() &&
      !formData.tags.includes(newTag.trim()) &&
      formData.tags.length < 10
    ) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }))
      setNewTag('')
    }
  }

  const removeTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }))
  }

  const addPopularTag = (tag: string) => {
    if (!formData.tags.includes(tag) && formData.tags.length < 10) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tag],
      }))
    }
  }

  const getPriorityIcon = (priority: TaskPriority) => {
    switch (priority) {
      case 'CRITICAL':
        return <ExclamationTriangleIcon className="w-5 h-5" />
      case 'HIGH':
        return <FlagIcon className="w-5 h-5" />
      case 'MEDIUM':
        return <ClockIcon className="w-5 h-5" />
      case 'LOW':
        return <DocumentTextIcon className="w-5 h-5" />
    }
  }

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'CRITICAL':
        return 'bg-red-500 text-white border-red-500'
      case 'HIGH':
        return 'bg-orange-500 text-white border-orange-500'
      case 'MEDIUM':
        return 'bg-blue-500 text-white border-blue-500'
      case 'LOW':
        return 'bg-gray-500 text-white border-gray-500'
    }
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50">
        {/* Header */}
        <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-200/50">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  onClick={handleCancel}
                  variant="ghost"
                  size="sm"
                  className="text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeftIcon className="w-5 h-5 mr-2" />
                  Voltar
                </Button>

                <div>
                  <Text
                    variant="h1"
                    className="text-2xl font-bold text-gray-900"
                  >
                    Nova Tarefa
                  </Text>
                  <Text variant="body" className="text-gray-600">
                    Organize suas atividades com eficiência
                  </Text>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Button
                  onClick={handleCancel}
                  variant="secondary"
                  disabled={loading}
                >
                  <XMarkIcon className="w-5 h-5 mr-2" />
                  Cancelar
                </Button>

                <Button
                  onClick={handleSubmit}
                  variant="primary"
                  disabled={loading || !formData.title.trim()}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Criando...
                    </>
                  ) : (
                    <>
                      <CheckIcon className="w-5 h-5 mr-2" />
                      Criar Tarefa
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="px-6 py-6">
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Basic Information */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200/50 p-6"
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <DocumentTextIcon className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <Text
                      variant="h3"
                      className="text-lg font-semibold text-gray-900"
                    >
                      Informações Básicas
                    </Text>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Título, descrição e detalhes essenciais
                    </Text>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Title */}
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <label className="text-sm font-medium text-gray-700">
                        Título da Tarefa *
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            isStarred: !prev.isStarred,
                          }))
                        }
                        className={cn(
                          'p-1 rounded-full transition-colors',
                          formData.isStarred
                            ? 'text-yellow-500'
                            : 'text-gray-400 hover:text-yellow-500'
                        )}
                      >
                        {formData.isStarred ? (
                          <StarSolidIcon className="w-5 h-5" />
                        ) : (
                          <StarIcon className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      placeholder="Ex: Implementar nova funcionalidade..."
                      className={cn(
                        'w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors',
                        errors.title
                          ? 'border-red-300 bg-red-50'
                          : 'border-gray-200'
                      )}
                      maxLength={200}
                    />
                    {errors.title && (
                      <Text variant="body" className="text-red-600 text-sm">
                        {errors.title}
                      </Text>
                    )}
                    <Text variant="body" className="text-gray-500 text-sm">
                      {formData.title.length}/200 caracteres
                    </Text>
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Descrição *
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Descreva os detalhes da tarefa, objetivos e critérios de aceite..."
                      rows={4}
                      className={cn(
                        'w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none',
                        errors.description
                          ? 'border-red-300 bg-red-50'
                          : 'border-gray-200'
                      )}
                      maxLength={2000}
                    />
                    {errors.description && (
                      <Text variant="body" className="text-red-600 text-sm">
                        {errors.description}
                      </Text>
                    )}
                    <Text variant="body" className="text-gray-500 text-sm">
                      {formData.description.length}/2000 caracteres
                    </Text>
                  </div>

                  {/* Priority */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-700">
                      Prioridade *
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {(
                        ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as TaskPriority[]
                      ).map((priority) => (
                        <button
                          key={priority}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, priority }))
                          }
                          className={cn(
                            'flex items-center justify-center space-x-2 px-4 py-3 rounded-lg border-2 transition-all duration-200',
                            formData.priority === priority
                              ? getPriorityColor(priority)
                              : 'border-gray-200 hover:border-gray-300 text-gray-700'
                          )}
                        >
                          {getPriorityIcon(priority)}
                          <span className="text-sm font-medium">
                            {priority === 'LOW'
                              ? 'Baixa'
                              : priority === 'MEDIUM'
                                ? 'Média'
                                : priority === 'HIGH'
                                  ? 'Alta'
                                  : 'Crítica'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Organization */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200/50 p-6"
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-2 rounded-lg bg-purple-100">
                    <FolderIcon className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <Text
                      variant="h3"
                      className="text-lg font-semibold text-gray-900"
                    >
                      Organização
                    </Text>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Categoria e tags para classificação
                    </Text>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Category */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-700">
                      Categoria *
                    </label>

                    {!showCustomCategory ? (
                      <div className="space-y-3">
                        <select
                          value={formData.category}
                          onChange={(e) => {
                            if (e.target.value === 'custom') {
                              setShowCustomCategory(true)
                            } else {
                              setFormData((prev) => ({
                                ...prev,
                                category: e.target.value,
                              }))
                            }
                          }}
                          className={cn(
                            'w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                            errors.category
                              ? 'border-red-300 bg-red-50'
                              : 'border-gray-200'
                          )}
                        >
                          <option value="">Selecione uma categoria</option>
                          {PREDEFINED_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                          <option value="custom">
                            + Criar categoria personalizada
                          </option>
                        </select>
                      </div>
                    ) : (
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          value={customCategory}
                          onChange={(e) => setCustomCategory(e.target.value)}
                          placeholder="Nome da categoria personalizada"
                          className="flex-1 px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          maxLength={50}
                        />
                        <Button
                          type="button"
                          onClick={() => {
                            if (customCategory.trim()) {
                              setFormData((prev) => ({
                                ...prev,
                                category: customCategory.trim(),
                              }))
                            }
                            setShowCustomCategory(false)
                          }}
                          variant="primary"
                          size="sm"
                        >
                          Confirmar
                        </Button>
                        <Button
                          type="button"
                          onClick={() => setShowCustomCategory(false)}
                          variant="secondary"
                          size="sm"
                        >
                          Cancelar
                        </Button>
                      </div>
                    )}

                    {errors.category && (
                      <Text variant="body" className="text-red-600 text-sm">
                        {errors.category}
                      </Text>
                    )}
                  </div>

                  {/* Tags */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-700">
                      Tags (máximo 10)
                    </label>

                    {/* Add tag input */}
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyPress={(e) =>
                          e.key === 'Enter' && (e.preventDefault(), addTag())
                        }
                        placeholder="Adicionar tag..."
                        className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        maxLength={30}
                        disabled={formData.tags.length >= 10}
                      />
                      <Button
                        type="button"
                        onClick={addTag}
                        variant="secondary"
                        size="sm"
                        disabled={
                          !newTag.trim() ||
                          formData.tags.includes(newTag.trim()) ||
                          formData.tags.length >= 10
                        }
                      >
                        <TagIcon className="w-4 h-4 mr-1" />
                        Adicionar
                      </Button>
                    </div>

                    {/* Popular tags */}
                    {formData.tags.length < 10 && (
                      <div>
                        <Text
                          variant="body"
                          className="text-gray-600 text-sm mb-2"
                        >
                          Tags populares:
                        </Text>
                        <div className="flex flex-wrap gap-2">
                          {POPULAR_TAGS.filter(
                            (tag) => !formData.tags.includes(tag)
                          )
                            .slice(0, 8)
                            .map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => addPopularTag(tag)}
                                className="text-xs px-3 py-1 rounded-full border border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-600 transition-colors"
                              >
                                #{tag}
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Current tags */}
                    {formData.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {formData.tags.map((tag) => (
                          <div
                            key={tag}
                            className="flex items-center space-x-1 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm"
                          >
                            <span>#{tag}</span>
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              className="text-blue-500 hover:text-blue-700"
                            >
                              <XMarkIcon className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Timing */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200/50 p-6"
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-2 rounded-lg bg-green-100">
                    <CalendarDaysIcon className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <Text
                      variant="h3"
                      className="text-lg font-semibold text-gray-900"
                    >
                      Cronograma
                    </Text>
                    <Text variant="body" className="text-gray-600 text-sm">
                      Prazo e tempo estimado
                    </Text>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Due Date */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Data de Vencimento
                    </label>
                    <input
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          dueDate: e.target.value,
                        }))
                      }
                      min={new Date().toISOString().split('T')[0]}
                      className={cn(
                        'w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                        errors.dueDate
                          ? 'border-red-300 bg-red-50'
                          : 'border-gray-200'
                      )}
                    />
                    {errors.dueDate && (
                      <Text variant="body" className="text-red-600 text-sm">
                        {errors.dueDate}
                      </Text>
                    )}
                  </div>

                  {/* Due Time */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Horário (opcional)
                    </label>
                    <input
                      type="time"
                      value={formData.dueTime}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          dueTime: e.target.value,
                        }))
                      }
                      disabled={!formData.dueDate}
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </div>

                  {/* Estimated Time */}
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-gray-700">
                      Tempo Estimado *
                    </label>
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          value={formData.estimatedHours}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              estimatedHours: Math.max(
                                0,
                                parseInt(e.target.value) || 0
                              ),
                            }))
                          }
                          min="0"
                          max="168"
                          className="w-20 px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center"
                        />
                        <span className="text-sm text-gray-600">horas</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          value={formData.estimatedMinutes}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              estimatedMinutes: Math.max(
                                0,
                                Math.min(59, parseInt(e.target.value) || 0)
                              ),
                            }))
                          }
                          min="0"
                          max="59"
                          step="15"
                          className="w-20 px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center"
                        />
                        <span className="text-sm text-gray-600">minutos</span>
                      </div>

                      {/* Quick time buttons */}
                      <div className="flex space-x-2">
                        {[30, 60, 120, 240].map((minutes) => (
                          <button
                            key={minutes}
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                estimatedHours: Math.floor(minutes / 60),
                                estimatedMinutes: minutes % 60,
                              }))
                            }
                            className="text-xs px-2 py-1 rounded border border-gray-200 hover:border-blue-300 text-gray-600 hover:text-blue-600 transition-colors"
                          >
                            {minutes >= 60
                              ? `${Math.floor(minutes / 60)}h`
                              : `${minutes}min`}
                          </button>
                        ))}
                      </div>
                    </div>
                    {errors.estimatedTime && (
                      <Text variant="body" className="text-red-600 text-sm">
                        {errors.estimatedTime}
                      </Text>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Advanced Options */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200/50 p-6"
              >
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center justify-between w-full mb-4"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-gray-100">
                      <BoltIcon className="w-6 h-6 text-gray-600" />
                    </div>
                    <div className="text-left">
                      <Text
                        variant="h3"
                        className="text-lg font-semibold text-gray-900"
                      >
                        Opções Avançadas
                      </Text>
                      <Text variant="body" className="text-gray-600 text-sm">
                        Notas adicionais e configurações extras
                      </Text>
                    </div>
                  </div>
                  <div
                    className={cn(
                      'transform transition-transform duration-200',
                      showAdvanced ? 'rotate-180' : ''
                    )}
                  >
                    <svg
                      className="w-5 h-5 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </button>

                {showAdvanced && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4"
                  >
                    {/* Notes */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Notas Adicionais
                      </label>
                      <textarea
                        value={formData.notes}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            notes: e.target.value,
                          }))
                        }
                        placeholder="Informações extras, links, observações..."
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        maxLength={500}
                      />
                      <Text variant="body" className="text-gray-500 text-sm">
                        {formData.notes.length}/500 caracteres
                      </Text>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </form>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
