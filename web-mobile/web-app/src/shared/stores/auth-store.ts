import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { devtools } from 'zustand/middleware'
import { User } from '@/domain/entities/User'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  token: string | null
  refreshToken: string | null
  error: string | null

  // Actions
  login: (user: User, token: string, refreshToken: string) => void
  logout: () => void
  setUser: (user: User) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  clearError: () => void
  updateProfile: (updates: Partial<User>) => void
  refreshAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        token: null,
        refreshToken: null,
        error: null,

        login: (user, token, refreshToken) => {
          set(
            {
              user,
              token,
              refreshToken,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            },
            false,
            'auth/login'
          )
        },

        logout: () => {
          set(
            {
              user: null,
              token: null,
              refreshToken: null,
              isAuthenticated: false,
              isLoading: false,
              error: null,
            },
            false,
            'auth/logout'
          )
        },

        setUser: (user) => {
          set({ user }, false, 'auth/setUser')
        },

        setLoading: (loading) => {
          set({ isLoading: loading }, false, 'auth/setLoading')
        },

        setError: (error) => {
          set({ error }, false, 'auth/setError')
        },

        clearError: () => {
          set({ error: null }, false, 'auth/clearError')
        },

        updateProfile: (updates) => {
          const { user } = get()
          if (user) {
            set(
              {
                user: user ? ({ ...user, ...updates } as User) : null,
              },
              false,
              'auth/updateProfile'
            )
          }
        },

        refreshAuth: async () => {
          const { refreshToken } = get()
          if (!refreshToken) return

          set({ isLoading: true }, false, 'auth/refreshAuth/start')

          try {
            // Aqui você faria a chamada para o endpoint de refresh
            // const response = await authService.refreshToken(refreshToken)
            // set({ token: response.token, isLoading: false })

            // Placeholder para o refresh
            set({ isLoading: false }, false, 'auth/refreshAuth/success')
          } catch (error) {
            set(
              {
                error: 'Failed to refresh token',
                isLoading: false,
              },
              false,
              'auth/refreshAuth/error'
            )
          }
        },
      }),
      {
        name: 'auth-storage',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          user: state.user,
          token: state.token,
          refreshToken: state.refreshToken,
          isAuthenticated: state.isAuthenticated,
        }),
      }
    ),
    {
      name: 'auth-store',
    }
  )
)

// Selectors
export const useAuthUser = () => useAuthStore((state) => state.user)
export const useIsAuthenticated = () =>
  useAuthStore((state) => state.isAuthenticated)
export const useAuthLoading = () => useAuthStore((state) => state.isLoading)
export const useAuthError = () => useAuthStore((state) => state.error)
export const useAuthToken = () => useAuthStore((state) => state.token)

// Actions
export const useAuthActions = () =>
  useAuthStore((state) => ({
    login: state.login,
    logout: state.logout,
    setUser: state.setUser,
    setLoading: state.setLoading,
    setError: state.setError,
    clearError: state.clearError,
    updateProfile: state.updateProfile,
    refreshAuth: state.refreshAuth,
  }))
