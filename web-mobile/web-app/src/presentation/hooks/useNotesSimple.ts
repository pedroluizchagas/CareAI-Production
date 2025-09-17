import { useState, useCallback, useEffect, useMemo } from 'react'
import { authService } from '../../infrastructure/services/AuthService'
import { apiClient } from '../../lib/api-client'

// Simple note interface for frontend use
export interface SimpleNote {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  favorite: boolean
  createdAt: Date
  updatedAt: Date
}

// Note statistics interface
export interface NoteStats {
  total: number
  favorites: number
  byCategory: Record<string, number>
}

/**
 * Hook simplificado para gerenciar notas com backend real
 *
 * Conecta diretamente com a API Go usando o apiClient atualizado
 */
export const useNotesSimple = () => {
  const [notes, setNotes] = useState<SimpleNote[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(false)

  // Auth info
  const isAuthenticated = authService.isAuthenticated()
  const currentUser = authService.getCurrentUser()

  // API Base URL
  const apiBaseUrl =
    process.env['NEXT_PUBLIC_API_BASE_URL'] || 'http://localhost:4000'

  // Health check
  const checkHealth = useCallback(async (): Promise<boolean> => {
    try {
      const response = await fetch(`${apiBaseUrl}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000),
      })
      return response.ok
    } catch {
      return false
    }
  }, [apiBaseUrl])

  // Load notes from API
  const loadNotes = useCallback(async () => {
    if (!isAuthenticated || !currentUser) {
      setError('User not authenticated')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Check API health first
      const healthy = await checkHealth()
      setIsOnline(healthy)

      if (!healthy) {
        setError('API not available')
        setNotes([])
        return
      }

      // Fetch notes using the updated apiClient
      const response = await apiClient.getNotes()

      if (response.data) {
        // Transform API notes to SimpleNote format
        const transformedNotes: SimpleNote[] = response.data.map(
          (apiNote: any) => ({
            id: apiNote.id,
            title: apiNote.title,
            content: apiNote.content || '',
            category: apiNote.category || 'General',
            tags: apiNote.tags || [],
            favorite: apiNote.favorite || false,
            createdAt: new Date(apiNote.created_at),
            updatedAt: new Date(apiNote.updated_at),
          })
        )

        setNotes(transformedNotes)
        console.log(`Loaded ${transformedNotes.length} notes from API`)
      } else {
        setNotes([])
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load notes'
      setError(message)
      console.error('Error loading notes:', message)
      setNotes([])
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, currentUser, checkHealth])

  // Create note
  const createNote = useCallback(
    async (noteData: {
      title: string
      content?: string
      category: string
      tags?: string[]
    }): Promise<SimpleNote | null> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot create note: not authenticated or offline')
        return null
      }

      setLoading(true)
      try {
        const payload = {
          title: noteData.title,
          content: noteData.content || '',
          category: noteData.category,
          tags: noteData.tags || [],
        }

        const response = await apiClient.createNote(payload)

        if (response.data) {
          const createdNote = response.data

          // Transform to SimpleNote
          const newNote: SimpleNote = {
            id: createdNote.id,
            title: createdNote.title,
            content: createdNote.content || '',
            category: createdNote.category || 'General',
            tags: createdNote.tags || [],
            favorite: createdNote.favorite || false,
            createdAt: new Date(createdNote.created_at),
            updatedAt: new Date(createdNote.updated_at),
          }

          // Add to local state (optimistic update)
          setNotes((prev) => [newNote, ...prev])

          console.log('Note created successfully:', newNote.id)
          return newNote
        } else {
          throw new Error('Invalid response from server')
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to create note'
        setError(message)
        console.error('Error creating note:', err)
        return null
      } finally {
        setLoading(false)
      }
    },
    [isAuthenticated, isOnline]
  )

  // Update note
  const updateNote = useCallback(
    async (
      noteId: string,
      updates: Partial<
        Pick<SimpleNote, 'title' | 'content' | 'category' | 'tags'>
      >
    ): Promise<boolean> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot update note: not authenticated or offline')
        return false
      }

      try {
        const payload: any = {}
        if (updates.title !== undefined) payload.title = updates.title
        if (updates.content !== undefined) payload.content = updates.content
        if (updates.category !== undefined) payload.category = updates.category
        if (updates.tags !== undefined) payload.tags = updates.tags

        const response = await apiClient.updateNote(noteId, payload)

        if (response.data) {
          // Update local state
          setNotes((prev) =>
            prev.map((note) =>
              note.id === noteId
                ? { ...note, ...updates, updatedAt: new Date() }
                : note
            )
          )

          console.log('Note updated successfully:', noteId)
          return true
        } else {
          throw new Error('Invalid response from server')
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to update note'
        setError(message)
        console.error('Error updating note:', err)
        return false
      }
    },
    [isAuthenticated, isOnline]
  )

  // Delete note
  const deleteNote = useCallback(
    async (noteId: string): Promise<boolean> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot delete note: not authenticated or offline')
        return false
      }

      try {
        await apiClient.deleteNote(noteId)

        // Remove from local state
        setNotes((prev) => prev.filter((note) => note.id !== noteId))

        console.log('Note deleted successfully:', noteId)
        return true
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to delete note'
        setError(message)
        console.error('Error deleting note:', err)
        return false
      }
    },
    [isAuthenticated, isOnline]
  )

  // Toggle note favorite
  const toggleNoteFavorite = useCallback(
    async (noteId: string): Promise<boolean> => {
      if (!isAuthenticated || !isOnline) {
        setError('Cannot toggle favorite: not authenticated or offline')
        return false
      }

      try {
        const response = await apiClient.toggleNoteFavorite(noteId)

        if (response.data) {
          const updatedNote = response.data

          // Update local state
          setNotes((prev) =>
            prev.map((note) =>
              note.id === noteId
                ? {
                    ...note,
                    favorite: updatedNote.favorite,
                    updatedAt: new Date(updatedNote.updated_at),
                  }
                : note
            )
          )

          console.log('Note favorite toggled successfully:', noteId)
          return true
        } else {
          throw new Error('Invalid response from server')
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to toggle favorite'
        setError(message)
        console.error('Error toggling favorite:', err)
        return false
      }
    },
    [isAuthenticated, isOnline]
  )

  // Calculate statistics
  const stats = useMemo((): NoteStats => {
    const byCategory: Record<string, number> = {}

    notes.forEach((note) => {
      byCategory[note.category] = (byCategory[note.category] || 0) + 1
    })

    return {
      total: notes.length,
      favorites: notes.filter((n) => n.favorite).length,
      byCategory,
    }
  }, [notes])

  // Load notes on mount and when authentication changes
  useEffect(() => {
    if (isAuthenticated) {
      loadNotes()
    }
  }, [isAuthenticated, loadNotes])

  return {
    // State
    notes,
    loading,
    error,
    isOnline,
    stats,

    // Actions
    loadNotes,
    createNote,
    updateNote,
    deleteNote,
    toggleNoteFavorite,

    // Computed
    isAuthenticated,
    currentUser,
  }
}

export default useNotesSimple
