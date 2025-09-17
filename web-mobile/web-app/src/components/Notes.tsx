'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils'
import { useNotesSimple, SimpleNote } from '@/presentation/hooks/useNotesSimple'
import {
  PlusIcon,
  DocumentTextIcon,
  HeartIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  TagIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'

export default function Notes() {
  // Use the updated hook
  const {
    notes,
    loading,
    error,
    isOnline,
    stats,
    createNote,
    updateNote,
    deleteNote,
    toggleNoteFavorite,
    loadNotes,
  } = useNotesSimple()

  const [filteredNotes, setFilteredNotes] = useState<SimpleNote[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedNote, setSelectedNote] = useState<SimpleNote | null>(null)
  const [formData, setFormData] = useState<{
    title: string
    content: string
    category: string
    tags: string[]
  }>({
    title: '',
    content: '',
    category: 'Pessoal',
    tags: [],
  })

  const categories = [
    'Pessoal',
    'Trabalho',
    'Estudo',
    'Ideias',
    'Projetos',
    'Receitas',
    'Viagem',
    'Saúde',
    'Finanças',
    'Outros',
  ]

  useEffect(() => {
    applyFilters()
  }, [notes, searchTerm, categoryFilter, showFavoritesOnly])

  const applyFilters = () => {
    let filtered = notes

    // Filtro por busca
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (note) =>
          note.title.toLowerCase().includes(term) ||
          note.content.toLowerCase().includes(term) ||
          note.tags.some((tag) => tag.toLowerCase().includes(term))
      )
    }

    // Filtro por categoria
    if (categoryFilter !== 'all') {
      filtered = filtered.filter((note) => note.category === categoryFilter)
    }

    // Filtro por favoritos
    if (showFavoritesOnly) {
      filtered = filtered.filter((note) => note.favorite)
    }

    // Ordenar por data de atualização (mais recente primeiro)
    filtered.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )

    setFilteredNotes(filtered)
  }

  const handleCreateNote = async () => {
    if (!formData.title.trim()) {
      alert('Título é obrigatório')
      return
    }

    try {
      console.log('➕ Criando nova nota...')
      const noteData = {
        title: formData.title,
        content: formData.content,
        category: formData.category,
        tags: formData.tags,
      }

      const newNote = await createNote(noteData)

      if (newNote) {
        console.log('✅ Nota criada com sucesso')
        resetForm()
        setShowForm(false)
      }
    } catch (error) {
      console.error('❌ Erro ao criar nota:', error)
      alert('Erro ao criar nota')
    }
  }

  const handleUpdateNote = async () => {
    if (!selectedNote || !formData.title.trim()) {
      alert('Título é obrigatório')
      return
    }

    try {
      console.log('✏️ Atualizando nota...')
      const updateData = {
        title: formData.title,
        content: formData.content,
        category: formData.category,
        tags: formData.tags,
      }

      const success = await updateNote(selectedNote.id, updateData)

      if (success) {
        console.log('✅ Nota atualizada com sucesso')
        resetForm()
        setIsEditMode(false)
        setShowForm(false)
        setSelectedNote(null)
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar nota:', error)
      alert('Erro ao atualizar nota')
    }
  }

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta nota?')) {
      return
    }

    try {
      console.log('🗑️ Excluindo nota...')
      const success = await deleteNote(noteId)
      if (success) {
        console.log('✅ Nota excluída com sucesso')
      }
    } catch (error) {
      console.error('❌ Erro ao excluir nota:', error)
      alert('Erro ao excluir nota')
    }
  }

  const handleToggleFavorite = async (note: SimpleNote) => {
    try {
      console.log(
        `🔄 ${note.favorite ? 'Removendo' : 'Adicionando'} aos favoritos...`
      )
      const success = await toggleNoteFavorite(note.id)

      if (success) {
        console.log('✅ Status de favorito atualizado')
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar favorito:', error)
      alert('Erro ao atualizar favorito')
    }
  }

  const openEditForm = (note: SimpleNote) => {
    setSelectedNote(note)
    setFormData({
      title: note.title,
      content: note.content,
      category: note.category,
      tags: note.tags,
    })
    setIsEditMode(true)
    setShowForm(true)
  }

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      category: 'Pessoal',
      tags: [],
    })
    setSelectedNote(null)
    setIsEditMode(false)
  }

  const handleCloseForm = () => {
    resetForm()
    setShowForm(false)
  }

  const addTag = (tag: string) => {
    if (tag.trim() && !formData.tags.includes(tag.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tag.trim()],
      })
    }
  }

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((tag) => tag !== tagToRemove),
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div className="mb-4 sm:mb-0">
          <h1 className="text-2xl font-bold text-white">Notas</h1>
          <p className="text-neutral-400 mt-1">
            Organize suas ideias e informações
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
            Nova Nota
          </button>

          <button
            onClick={loadNotes}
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
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <div className="text-2xl font-bold text-white">{stats.total}</div>
          <div className="text-sm text-neutral-400">Total de Notas</div>
        </div>
        <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <div className="text-2xl font-bold text-pink-400">
            {stats.favorites}
          </div>
          <div className="text-sm text-neutral-400">Favoritas</div>
        </div>
        <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <div className="text-2xl font-bold text-blue-400">
            {Object.keys(stats.byCategory).length}
          </div>
          <div className="text-sm text-neutral-400">Categorias</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar notas..."
            className="w-full pl-10 pr-4 py-2 bg-neutral-800 border border-neutral-600 rounded-lg text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap gap-4 items-center">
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

          <button
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
              showFavoritesOnly
                ? 'bg-pink-600 hover:bg-pink-700 text-white'
                : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-600'
            }`}
          >
            <HeartIcon className="w-4 h-4 mr-2" />
            Favoritas
          </button>
        </div>
      </div>

      {/* Note Form */}
      {showForm && (
        <div className="bg-neutral-800 p-6 rounded-lg border border-neutral-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">
              {isEditMode ? 'Editar Nota' : 'Nova Nota'}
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
                placeholder="Digite o título da nota"
                className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-2">
                Conteúdo
              </label>
              <textarea
                value={formData.content}
                onChange={(e) =>
                  setFormData({ ...formData, content: e.target.value })
                }
                placeholder="Escreva o conteúdo da nota..."
                rows={6}
                className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500"
              />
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
                Tags
              </label>
              <div className="flex items-center space-x-2 mb-2">
                <input
                  type="text"
                  placeholder="Adicionar tag..."
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      addTag(e.currentTarget.value)
                      e.currentTarget.value = ''
                    }
                  }}
                  className="flex-1 px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500"
                />
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 bg-blue-500/10 text-blue-400 text-xs rounded border border-blue-500/20"
                    >
                      <TagIcon className="w-3 h-3 mr-1" />
                      {tag}
                      <button
                        onClick={() => removeTag(tag)}
                        className="ml-1 text-blue-400 hover:text-blue-300"
                      >
                        <XMarkIcon className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end space-x-3 pt-4">
              <button
                onClick={handleCloseForm}
                className="px-4 py-2 text-neutral-400 hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={isEditMode ? handleUpdateNote : handleCreateNote}
                disabled={loading || !formData.title.trim()}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-600 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
              >
                {loading
                  ? 'Salvando...'
                  : isEditMode
                    ? 'Atualizar'
                    : 'Criar Nota'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notes List */}
      <div className="space-y-4">
        {loading && notes.length === 0 && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
            <p className="mt-2 text-neutral-400">Carregando notas...</p>
          </div>
        )}

        {!loading && filteredNotes.length === 0 && (
          <div className="text-center py-8">
            <DocumentTextIcon className="w-12 h-12 text-neutral-600 mx-auto mb-4" />
            <p className="text-neutral-400">
              {notes.length === 0
                ? 'Nenhuma nota encontrada. Crie sua primeira nota!'
                : 'Nenhuma nota corresponde aos filtros selecionados.'}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              className="p-4 bg-neutral-800 border border-neutral-700 rounded-lg transition-all hover:border-neutral-600"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-white font-medium line-clamp-2">
                  {note.title}
                </h3>

                <div className="flex items-center space-x-1 ml-2">
                  <button
                    onClick={() => handleToggleFavorite(note)}
                    disabled={loading}
                    className={`p-1 rounded transition-colors ${
                      note.favorite
                        ? 'text-pink-400 hover:text-pink-300'
                        : 'text-neutral-400 hover:text-pink-400'
                    }`}
                  >
                    {note.favorite ? (
                      <HeartSolidIcon className="w-4 h-4" />
                    ) : (
                      <HeartIcon className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    onClick={() => openEditForm(note)}
                    className="p-1 hover:bg-neutral-700 rounded transition-colors"
                  >
                    <PencilIcon className="w-4 h-4 text-neutral-400" />
                  </button>

                  <button
                    onClick={() => handleDeleteNote(note.id)}
                    className="p-1 hover:bg-neutral-700 rounded transition-colors"
                  >
                    <TrashIcon className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>

              {note.content && (
                <p className="text-sm text-neutral-400 mb-3 line-clamp-3">
                  {note.content}
                </p>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-1 rounded text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    {note.category}
                  </span>

                  {note.tags.length > 0 && (
                    <span className="text-xs text-neutral-500">
                      +{note.tags.length} tags
                    </span>
                  )}
                </div>

                <span className="text-xs text-neutral-500">
                  {formatDate(note.updatedAt)}
                </span>
              </div>

              {note.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {note.tags.slice(0, 3).map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-1.5 py-0.5 bg-neutral-700 text-neutral-300 text-xs rounded"
                    >
                      <TagIcon className="w-2.5 h-2.5 mr-1" />
                      {tag}
                    </span>
                  ))}
                  {note.tags.length > 3 && (
                    <span className="text-xs text-neutral-500">
                      +{note.tags.length - 3}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
