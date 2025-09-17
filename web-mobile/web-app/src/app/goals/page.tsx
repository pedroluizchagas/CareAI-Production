'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  TrophyIcon,
  StarIcon,
  ChartBarIcon,
  PlusIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  SparklesIcon,
  BoltIcon,
  FireIcon,
  FlagIcon,
  AcademicCapIcon,
  HeartIcon,
  BanknotesIcon,
} from '@heroicons/react/24/outline'
import { Button } from '../../presentation/components/atoms/Button/Button'
import { Text } from '../../presentation/components/atoms/Text/Text'
import { AppLayout } from '../../presentation/components/templates/AppLayout/AppLayout'
import { cn } from '../../presentation/utils/cn'

interface Goal {
  id: string
  title: string
  description: string
  category: 'health' | 'career' | 'financial' | 'personal' | 'education'
  progress: number
  target: number
  unit: string
  deadline: Date
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  color: 'cosmic' | 'aurora' | 'sunset' | 'ocean' | 'neon'
  isCompleted: boolean
  milestones: Milestone[]
}

interface Milestone {
  id: string
  title: string
  isCompleted: boolean
  completedAt?: Date
}

export default function GoalsPage() {
  const [mounted, setMounted] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const goals: Goal[] = [
    {
      id: '1',
      title: 'Treinar 150 dias no ano',
      description:
        'Manter consistência nos treinos para melhorar condicionamento físico',
      category: 'health',
      progress: 42,
      target: 150,
      unit: 'dias',
      deadline: new Date('2024-12-31'),
      priority: 'HIGH',
      color: 'sunset',
      isCompleted: false,
      milestones: [
        {
          id: '1',
          title: 'Primeiro mês completo',
          isCompleted: true,
          completedAt: new Date('2024-01-31'),
        },
        { id: '2', title: '50 dias de treino', isCompleted: false },
        { id: '3', title: '100 dias de treino', isCompleted: false },
      ],
    },
    {
      id: '2',
      title: 'Ler 12 livros técnicos',
      description:
        'Expandir conhecimento em arquitetura de software e desenvolvimento',
      category: 'education',
      progress: 3,
      target: 12,
      unit: 'livros',
      deadline: new Date('2024-12-31'),
      priority: 'HIGH',
      color: 'cosmic',
      isCompleted: false,
      milestones: [
        {
          id: '1',
          title: 'Clean Architecture',
          isCompleted: true,
          completedAt: new Date('2024-01-15'),
        },
        {
          id: '2',
          title: 'Design Patterns',
          isCompleted: true,
          completedAt: new Date('2024-02-10'),
        },
        {
          id: '3',
          title: 'System Design',
          isCompleted: true,
          completedAt: new Date('2024-02-28'),
        },
        { id: '4', title: 'Microservices Patterns', isCompleted: false },
      ],
    },
    {
      id: '3',
      title: 'Economizar R$ 24.000',
      description: 'Construir reserva de emergência e investimentos',
      category: 'financial',
      progress: 8500,
      target: 24000,
      unit: 'reais',
      deadline: new Date('2024-12-31'),
      priority: 'MEDIUM',
      color: 'aurora',
      isCompleted: false,
      milestones: [
        {
          id: '1',
          title: 'Primeiros R$ 5.000',
          isCompleted: true,
          completedAt: new Date('2024-01-20'),
        },
        { id: '2', title: 'R$ 10.000 economizados', isCompleted: false },
        { id: '3', title: 'R$ 15.000 economizados', isCompleted: false },
      ],
    },
    {
      id: '4',
      title: 'Dominar Next.js 14',
      description: 'Ser expert em React Server Components e App Router',
      category: 'career',
      progress: 75,
      target: 100,
      unit: 'percent',
      deadline: new Date('2024-06-30'),
      priority: 'HIGH',
      color: 'ocean',
      isCompleted: false,
      milestones: [
        {
          id: '1',
          title: 'App Router basics',
          isCompleted: true,
          completedAt: new Date('2024-01-10'),
        },
        {
          id: '2',
          title: 'Server Components',
          isCompleted: true,
          completedAt: new Date('2024-01-25'),
        },
        { id: '3', title: 'Projeto completo', isCompleted: false },
      ],
    },
    {
      id: '5',
      title: 'Meditar 100 dias',
      description: 'Desenvolver mindfulness e reduzir ansiedade',
      category: 'personal',
      progress: 28,
      target: 100,
      unit: 'dias',
      deadline: new Date('2024-08-31'),
      priority: 'MEDIUM',
      color: 'neon',
      isCompleted: false,
      milestones: [
        {
          id: '1',
          title: 'Primeira semana',
          isCompleted: true,
          completedAt: new Date('2024-01-07'),
        },
        { id: '2', title: '30 dias consecutivos', isCompleted: false },
        { id: '3', title: '60 dias consecutivos', isCompleted: false },
      ],
    },
  ]

  const categories = [
    { id: 'all', name: 'Todas', icon: StarIcon },
    { id: 'health', name: 'Saúde', icon: HeartIcon },
    { id: 'career', name: 'Carreira', icon: BoltIcon },
    { id: 'financial', name: 'Financeiro', icon: BanknotesIcon },
    { id: 'education', name: 'Educação', icon: AcademicCapIcon },
    { id: 'personal', name: 'Pessoal', icon: SparklesIcon },
  ]

  const filteredGoals = goals.filter(
    (goal) => selectedCategory === 'all' || goal.category === selectedCategory
  )

  const completedGoals = goals.filter((goal) => goal.isCompleted).length
  const totalGoals = goals.length
  const averageProgress =
    goals.reduce((sum, goal) => sum + (goal.progress / goal.target) * 100, 0) /
    goals.length

  const getGoalColors = (color: Goal['color']) => {
    const colors = {
      cosmic: {
        bg: 'bg-gradient-to-br from-purple-500/10 to-indigo-500/10',
        border: 'border-purple-500/30',
        progress: 'bg-gradient-to-r from-purple-500 to-indigo-500',
        text: 'text-purple-400',
        glow: 'shadow-[0_0_20px_rgba(139,92,246,0.3)]',
      },
      aurora: {
        bg: 'bg-gradient-to-br from-emerald-500/10 to-teal-500/10',
        border: 'border-emerald-500/30',
        progress: 'bg-gradient-to-r from-emerald-500 to-teal-500',
        text: 'text-emerald-400',
        glow: 'shadow-[0_0_20px_rgba(16,185,129,0.3)]',
      },
      sunset: {
        bg: 'bg-gradient-to-br from-orange-500/10 to-red-500/10',
        border: 'border-orange-500/30',
        progress: 'bg-gradient-to-r from-orange-500 to-red-500',
        text: 'text-orange-400',
        glow: 'shadow-[0_0_20px_rgba(251,146,60,0.3)]',
      },
      ocean: {
        bg: 'bg-gradient-to-br from-blue-500/10 to-cyan-500/10',
        border: 'border-blue-500/30',
        progress: 'bg-gradient-to-r from-blue-500 to-cyan-500',
        text: 'text-blue-400',
        glow: 'shadow-[0_0_20px_rgba(59,130,246,0.3)]',
      },
      neon: {
        bg: 'bg-gradient-to-br from-cyan-500/10 to-pink-500/10',
        border: 'border-cyan-500/30',
        progress: 'bg-gradient-to-r from-cyan-500 to-pink-500',
        text: 'text-cyan-400',
        glow: 'shadow-[0_0_20px_rgba(6,182,212,0.3)]',
      },
    }
    return colors[color]
  }

  const getPriorityColor = (priority: Goal['priority']) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      case 'MEDIUM':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      case 'LOW':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
    }
  }

  const formatProgress = (goal: Goal) => {
    if (goal.unit === 'percent') {
      return `${goal.progress}%`
    }
    return `${goal.progress} de ${goal.target} ${goal.unit}`
  }

  const formatDate = (date: Date) => {
    if (!mounted) return '...'
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  const getDaysRemaining = (deadline: Date) => {
    if (!mounted) return 0
    const today = new Date()
    const timeDiff = deadline.getTime() - today.getTime()
    return Math.ceil(timeDiff / (1000 * 3600 * 24))
  }

  return (
    <AppLayout>
      <div className="page-container py-8 space-y-8">
        {/* Enhanced Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Title Section */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <TrophyIcon className="w-8 h-8 text-yellow-400 animate-pulse" />
              <Text
                variant="display-small"
                color="gradient-cosmic"
                className="font-bold"
              >
                Metas & Objetivos
              </Text>
              <FlagIcon className="w-8 h-8 text-purple-400 animate-pulse" />
            </div>

            <motion.div
              className="glass-effect-strong rounded-3xl p-6 mx-auto max-w-3xl"
              whileHover={{ scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <Text
                variant="heading-4"
                color="gradient-aurora"
                className="mb-2"
              >
                Transforme sonhos em conquistas
              </Text>
              <Text
                variant="body-large"
                color="secondary"
                className="opacity-80"
              >
                Acompanhe seu progresso e celebre cada vitória
              </Text>
              <div className="flex items-center justify-center mt-4 space-x-2">
                <FireIcon className="w-5 h-5 text-orange-400" />
                <Text variant="label-medium" color="warning">
                  {filteredGoals.length} meta(s) ativa(s)
                </Text>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {/* Completed Goals */}
          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-effect rounded-2xl p-6 border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-500/10"
          >
            <div className="flex items-center justify-between mb-4">
              <CheckCircleIcon className="w-8 h-8 text-emerald-400" />
              <div className="text-right">
                <Text variant="caption-small" color="secondary">
                  Metas Concluídas
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {completedGoals}/{totalGoals}
                </Text>
              </div>
            </div>
            <Text variant="body-small" color="tertiary">
              {((completedGoals / totalGoals) * 100).toFixed(0)}% de conclusão
            </Text>
          </motion.div>

          {/* Average Progress */}
          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-effect rounded-2xl p-6 border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-cyan-500/10"
          >
            <div className="flex items-center justify-between mb-4">
              <ChartBarIcon className="w-8 h-8 text-blue-400" />
              <div className="text-right">
                <Text variant="caption-small" color="secondary">
                  Progresso Médio
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {averageProgress.toFixed(0)}%
                </Text>
              </div>
            </div>
            <div className="w-full h-2 bg-dark-200/50 rounded-full">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-500"
                style={{ width: `${averageProgress}%` }}
              />
            </div>
          </motion.div>

          {/* Active Goals */}
          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-effect rounded-2xl p-6 border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-indigo-500/10"
          >
            <div className="flex items-center justify-between mb-4">
              <StarIcon className="w-8 h-8 text-purple-400" />
              <div className="text-right">
                <Text variant="caption-small" color="secondary">
                  Metas Ativas
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {totalGoals - completedGoals}
                </Text>
              </div>
            </div>
            <Text variant="body-small" color="tertiary">
              Em progresso
            </Text>
          </motion.div>
        </motion.div>

        {/* Category Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            {categories.map((category) => (
              <motion.button
                key={category.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedCategory(category.id)}
                className={cn(
                  'flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap',
                  selectedCategory === category.id
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                    : 'bg-dark-200/50 text-dark-400 hover:bg-dark-200 hover:text-dark-300'
                )}
              >
                <category.icon className="w-4 h-4" />
                <span>{category.name}</span>
              </motion.button>
            ))}
          </div>

          <Button variant="primary" size="sm" glow>
            <PlusIcon className="w-4 h-4 mr-2" />
            Nova Meta
          </Button>
        </motion.div>

        {/* Goals Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <AnimatePresence>
            {filteredGoals.map((goal, index) => {
              const colors = getGoalColors(goal.color)
              const progressPercentage = (goal.progress / goal.target) * 100
              const daysRemaining = getDaysRemaining(goal.deadline)
              const completedMilestones = goal.milestones.filter(
                (m) => m.isCompleted
              ).length

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: 0.1 * index }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  className={cn(
                    'glass-effect rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300 cursor-pointer group',
                    colors.bg,
                    colors.border,
                    goal.priority === 'HIGH' && colors.glow
                  )}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className={cn('p-2 rounded-xl', colors.bg)}>
                        <TrophyIcon className={cn('w-5 h-5', colors.text)} />
                      </div>
                      <div>
                        <Text
                          variant="heading-5"
                          color="primary"
                          className="font-semibold"
                        >
                          {goal.title}
                        </Text>
                        <Text
                          variant="body-small"
                          color="secondary"
                          className="mt-1"
                        >
                          {goal.description}
                        </Text>
                      </div>
                    </div>

                    <div className="flex flex-col items-end space-y-2">
                      <span
                        className={cn(
                          'px-2 py-1 rounded-full text-xs font-medium border',
                          getPriorityColor(goal.priority)
                        )}
                      >
                        {goal.priority}
                      </span>
                      {daysRemaining > 0 && (
                        <Text variant="caption-small" color="tertiary">
                          {daysRemaining} dias
                        </Text>
                      )}
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Text variant="body-small" color="secondary">
                        Progresso
                      </Text>
                      <Text
                        variant="label-medium"
                        color={colors.text.replace('text-', '')}
                        className="font-semibold"
                      >
                        {formatProgress(goal)}
                      </Text>
                    </div>

                    <div className="space-y-2">
                      <div className="w-full h-3 bg-dark-200/50 rounded-full overflow-hidden">
                        <motion.div
                          className={cn('h-full rounded-full', colors.progress)}
                          initial={{ width: 0 }}
                          animate={{
                            width: `${Math.min(progressPercentage, 100)}%`,
                          }}
                          transition={{ delay: 0.2 + 0.1 * index, duration: 1 }}
                        />
                      </div>

                      <Text variant="caption-small" color="tertiary">
                        {progressPercentage.toFixed(1)}% concluído
                      </Text>
                    </div>
                  </div>

                  {/* Milestones */}
                  {goal.milestones.length > 0 && (
                    <div className="mt-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <Text variant="body-small" color="secondary">
                          Marcos
                        </Text>
                        <Text variant="caption-small" color="tertiary">
                          {completedMilestones}/{goal.milestones.length}
                        </Text>
                      </div>

                      <div className="space-y-2">
                        {goal.milestones.slice(0, 3).map((milestone) => (
                          <div
                            key={milestone.id}
                            className="flex items-center space-x-3"
                          >
                            <div
                              className={cn(
                                'w-4 h-4 rounded-full border-2 flex items-center justify-center',
                                milestone.isCompleted
                                  ? `${colors.text} border-current`
                                  : 'border-dark-300'
                              )}
                            >
                              {milestone.isCompleted && (
                                <CheckCircleIcon className="w-3 h-3 fill-current" />
                              )}
                            </div>
                            <Text
                              variant="caption-small"
                              color={
                                milestone.isCompleted ? 'primary' : 'tertiary'
                              }
                              className={
                                milestone.isCompleted ? 'line-through' : ''
                              }
                            >
                              {milestone.title}
                            </Text>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CalendarDaysIcon className="w-4 h-4 text-dark-400" />
                      <Text variant="caption-small" color="tertiary">
                        Prazo: {formatDate(goal.deadline)}
                      </Text>
                    </div>

                    {progressPercentage >= 100 && (
                      <div className="flex items-center space-x-1">
                        <StarIcon className="w-4 h-4 text-yellow-400 fill-current" />
                        <Text
                          variant="caption-small"
                          color="warning"
                          className="font-semibold"
                        >
                          CONCLUÍDA!
                        </Text>
                      </div>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>

        {/* Empty State */}
        {filteredGoals.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <TrophyIcon className="w-16 h-16 mx-auto mb-4 text-dark-300" />
            <Text variant="heading-4" color="secondary" className="mb-2">
              Nenhuma meta encontrada
            </Text>
            <Text variant="body-large" color="tertiary" className="mb-6">
              Defina suas primeiras metas e comece a conquistar seus objetivos
            </Text>
            <Button variant="primary" glow>
              <PlusIcon className="w-4 h-4 mr-2" />
              Criar Primeira Meta
            </Button>
          </motion.div>
        )}
      </div>
    </AppLayout>
  )
}
