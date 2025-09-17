'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  DocumentTextIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  SparklesIcon,
  BoltIcon,
  FireIcon,
  TrashIcon,
  PencilIcon,
  TagIcon,
  StarIcon,
} from '@heroicons/react/24/outline'
import { Button } from '../../presentation/components/atoms/Button/Button'
import { Text } from '../../presentation/components/atoms/Text/Text'
import { AppLayout } from '../../presentation/components/templates/AppLayout/AppLayout'
import { cn } from '../../presentation/utils/cn'

interface Note {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
  isPinned: boolean
  color: 'cosmic' | 'aurora' | 'sunset' | 'ocean' | 'neon'
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([
    {
      id: '1',
      title: 'Ideias para o Projeto Zeni',
      content:
        'Implementar design futurista BigTech em todas as páginas. Adicionar animações fluidas e glassmorphism effects.',
      category: 'Trabalho',
      tags: ['design', 'ui/ux', 'projeto'],
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-16'),
      isPinned: true,
      color: 'cosmic',
    },
    {
      id: '2',
      title: 'Lista de Leitura',
      content:
        'Livros para ler: Clean Architecture, Design Patterns, React Performance. Focar em arquitetura de software.',
      category: 'Estudo',
      tags: ['livros', 'desenvolvimento', 'arquitetura'],
      createdAt: new Date('2024-01-14'),
      updatedAt: new Date('2024-01-14'),
      isPinned: false,
      color: 'aurora',
    },
    {
      id: '3',
      title: 'Receita de Pré-treino',
      content:
        'Café preto + banana + aveia. Tomar 30min antes do treino para máxima energia e performance.',
      category: 'Saúde',
      tags: ['treino', 'nutrição', 'receita'],
      createdAt: new Date('2024-01-13'),
      updatedAt: new Date('2024-01-15'),
      isPinned: false,
      color: 'sunset',
    },
    {
      id: '4',
      title: 'Metas para 2024',
      content:
        'Tech: Dominar Next.js 14, TypeScript avançado. Pessoal: Treinar 5x/semana, ler 12 livros.',
      category: 'Metas',
      tags: ['2024', 'objetivos', 'desenvolvimento'],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-10'),
      isPinned: true,
      color: 'ocean',
    },
  ])

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [mounted, setMounted] = useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const categories = [
    'all',
    ...Array.from(new Set(notes.map((note) => note.category))),
  ]

  const filteredNotes = notes.filter((note) => {
    const matchesSearch =
      note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.tags.some((tag) =>
        tag.toLowerCase().includes(searchTerm.toLowerCase())
      )
    const matchesCategory =
      selectedCategory === 'all' || note.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const pinnedNotes = filteredNotes.filter((note) => note.isPinned)
  const unpinnedNotes = filteredNotes.filter((note) => !note.isPinned)

  const getNoteColors = (color: Note['color']) => {
    const colors = {
      cosmic: {
        bg: 'bg-gradient-to-br from-purple-500/10 to-indigo-500/10',
        border: 'border-purple-500/30',
        tag: 'bg-purple-500/20 text-purple-400',
        accent: 'text-purple-400',
      },
      aurora: {
        bg: 'bg-gradient-to-br from-emerald-500/10 to-teal-500/10',
        border: 'border-emerald-500/30',
        tag: 'bg-emerald-500/20 text-emerald-400',
        accent: 'text-emerald-400',
      },
      sunset: {
        bg: 'bg-gradient-to-br from-orange-500/10 to-red-500/10',
        border: 'border-orange-500/30',
        tag: 'bg-orange-500/20 text-orange-400',
        accent: 'text-orange-400',
      },
      ocean: {
        bg: 'bg-gradient-to-br from-blue-500/10 to-cyan-500/10',
        border: 'border-blue-500/30',
        tag: 'bg-blue-500/20 text-blue-400',
        accent: 'text-blue-400',
      },
      neon: {
        bg: 'bg-gradient-to-br from-cyan-500/10 to-pink-500/10',
        border: 'border-cyan-500/30',
        tag: 'bg-cyan-500/20 text-cyan-400',
        accent: 'text-cyan-400',
      },
    }
    return colors[color]
  }

  const formatDate = (date: Date) => {
    if (!mounted) return '...'
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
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
              <DocumentTextIcon className="w-8 h-8 text-orange-400 animate-pulse" />
              <Text
                variant="display-small"
                color="gradient-sunset"
                className="font-bold"
              >
                Central de Notas
              </Text>
              <SparklesIcon className="w-8 h-8 text-pink-400 animate-pulse" />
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
                Capture e organize suas ideias
              </Text>
              <Text
                variant="body-large"
                color="secondary"
                className="opacity-80"
              >
                Todas as suas notas, ideias e insights em um só lugar
              </Text>
              <div className="flex items-center justify-center mt-4 space-x-2">
                <FireIcon className="w-5 h-5 text-orange-400" />
                <Text variant="label-medium" color="warning">
                  {filteredNotes.length} nota(s) encontrada(s)
                </Text>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-dark-400" />
              <input
                type="text"
                placeholder="Buscar notas, tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-3">
              <Button variant="ghost" size="sm">
                <FunnelIcon className="w-4 h-4 mr-2" />
                Filtrar
              </Button>
              <Button variant="primary" size="sm" glow>
                <PlusIcon className="w-4 h-4 mr-2" />
                Nova Nota
              </Button>
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            {categories.map((category) => (
              <motion.button
                key={category}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  'px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap',
                  selectedCategory === category
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                    : 'bg-dark-200/50 text-dark-400 hover:bg-dark-200 hover:text-dark-300'
                )}
              >
                {category === 'all' ? 'Todas' : category}
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Pinned Notes */}
        {pinnedNotes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-4"
          >
            <div className="flex items-center space-x-2">
              <StarIcon className="w-5 h-5 text-yellow-400" />
              <Text
                variant="heading-4"
                color="primary"
                className="font-semibold"
              >
                Notas Fixadas
              </Text>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pinnedNotes.map((note, index) => {
                const colors = getNoteColors(note.color)
                return (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 * index }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    className={cn(
                      'glass-effect rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300 cursor-pointer group',
                      colors.bg,
                      colors.border
                    )}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        <StarIcon className="w-4 h-4 text-yellow-400 fill-current" />
                        <span
                          className={cn('text-xs font-medium', colors.accent)}
                        >
                          {note.category}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-1 hover:bg-white/10 rounded">
                          <PencilIcon className="w-4 h-4 text-dark-400" />
                        </button>
                        <button className="p-1 hover:bg-white/10 rounded">
                          <TrashIcon className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </div>

                    <Text
                      variant="heading-5"
                      color="primary"
                      className="mb-3 font-semibold"
                    >
                      {note.title}
                    </Text>

                    <Text
                      variant="body-small"
                      color="secondary"
                      className="mb-4 line-clamp-3"
                    >
                      {note.content}
                    </Text>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {note.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className={cn(
                            'px-2 py-1 rounded-full text-xs font-medium',
                            colors.tag
                          )}
                        >
                          #{tag}
                        </span>
                      ))}
                      {note.tags.length > 3 && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-dark-200/50 text-dark-400">
                          +{note.tags.length - 3}
                        </span>
                      )}
                    </div>

                    <Text variant="caption-small" color="tertiary">
                      Atualizada em {formatDate(note.updatedAt)}
                    </Text>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* All Notes */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <div className="flex items-center space-x-2">
            <BoltIcon className="w-5 h-5 text-purple-400" />
            <Text variant="heading-4" color="primary" className="font-semibold">
              Todas as Notas
            </Text>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {unpinnedNotes.map((note, index) => {
                const colors = getNoteColors(note.color)
                return (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: 0.1 * index }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    className={cn(
                      'glass-effect rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300 cursor-pointer group',
                      colors.bg,
                      colors.border
                    )}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <span
                        className={cn('text-xs font-medium', colors.accent)}
                      >
                        {note.category}
                      </span>
                      <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-1 hover:bg-white/10 rounded">
                          <StarIcon className="w-4 h-4 text-dark-400" />
                        </button>
                        <button className="p-1 hover:bg-white/10 rounded">
                          <PencilIcon className="w-4 h-4 text-dark-400" />
                        </button>
                        <button className="p-1 hover:bg-white/10 rounded">
                          <TrashIcon className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </div>

                    <Text
                      variant="heading-5"
                      color="primary"
                      className="mb-3 font-semibold"
                    >
                      {note.title}
                    </Text>

                    <Text
                      variant="body-small"
                      color="secondary"
                      className="mb-4 line-clamp-3"
                    >
                      {note.content}
                    </Text>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {note.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className={cn(
                            'px-2 py-1 rounded-full text-xs font-medium',
                            colors.tag
                          )}
                        >
                          #{tag}
                        </span>
                      ))}
                      {note.tags.length > 3 && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-dark-200/50 text-dark-400">
                          +{note.tags.length - 3}
                        </span>
                      )}
                    </div>

                    <Text variant="caption-small" color="tertiary">
                      Atualizada em {formatDate(note.updatedAt)}
                    </Text>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Empty State */}
        {filteredNotes.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <DocumentTextIcon className="w-16 h-16 mx-auto mb-4 text-dark-300" />
            <Text variant="heading-4" color="secondary" className="mb-2">
              Nenhuma nota encontrada
            </Text>
            <Text variant="body-large" color="tertiary" className="mb-6">
              {searchTerm
                ? 'Tente uma busca diferente'
                : 'Comece criando sua primeira nota'}
            </Text>
            <Button variant="primary" glow>
              <PlusIcon className="w-4 h-4 mr-2" />
              Criar Primeira Nota
            </Button>
          </motion.div>
        )}
      </div>
    </AppLayout>
  )
}
