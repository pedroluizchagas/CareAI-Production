import { useState, useEffect, useCallback } from 'react'
import {
  authService,
  AuthState,
  LoginCredentials,
  RegisterData,
  AuthResponse,
  User,
} from '../../infrastructure/services/AuthService'

/**
 * React Hook for Authentication
 *
 * Provides complete authentication functionality with React state management.
 * Connects to the real backend Go JWT authentication system.
 */
export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>(() =>
    authService.getCurrentState()
  )
  const [isLoading, setIsLoading] = useState(false)

  // Subscribe to auth service changes
  useEffect(() => {
    const unsubscribe = authService.subscribe((newState) => {
      setAuthState(newState)
    })

    // Initialize auth service
    authService.initialize().then((initialState) => {
      setAuthState(initialState)
    })

    return unsubscribe
  }, [])

  // Login function
  const login = useCallback(
    async (credentials: LoginCredentials): Promise<AuthResponse> => {
      setIsLoading(true)
      setAuthState((prev) => ({ ...prev, loading: true, error: null }))

      try {
        const response = await authService.login(credentials)

        if (!response.success) {
          setAuthState((prev) => ({
            ...prev,
            loading: false,
            error: response.error || 'Login failed',
          }))
        }

        return response
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Login failed'
        setAuthState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }))

        return {
          success: false,
          error: errorMessage,
        }
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // Register function
  const register = useCallback(
    async (userData: RegisterData): Promise<AuthResponse> => {
      setIsLoading(true)
      setAuthState((prev) => ({ ...prev, loading: true, error: null }))

      try {
        const response = await authService.register(userData)

        if (!response.success) {
          setAuthState((prev) => ({
            ...prev,
            loading: false,
            error: response.error || 'Registration failed',
          }))
        }

        return response
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Registration failed'
        setAuthState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }))

        return {
          success: false,
          error: errorMessage,
        }
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // Logout function
  const logout = useCallback(async () => {
    setIsLoading(true)
    setAuthState((prev) => ({ ...prev, loading: true }))

    try {
      await authService.logout()
    } catch (error) {
      console.error('Logout error:', error)
      // Continue with logout even if server call fails
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Refresh token function
  const refreshToken = useCallback(async (): Promise<AuthResponse> => {
    setIsLoading(true)
    setAuthState((prev) => ({ ...prev, loading: true, error: null }))

    try {
      const response = await authService.refreshToken()

      if (!response.success) {
        setAuthState((prev) => ({
          ...prev,
          loading: false,
          error: response.error || 'Token refresh failed',
        }))
      }

      return response
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Token refresh failed'
      setAuthState((prev) => ({
        ...prev,
        loading: false,
        error: errorMessage,
      }))

      return {
        success: false,
        error: errorMessage,
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Update user data
  const updateUser = useCallback((updatedUser: Partial<User>) => {
    authService.updateUserData(updatedUser)
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    setAuthState((prev) => ({ ...prev, error: null }))
  }, [])

  // Check authentication status
  const checkAuth = useCallback((): boolean => {
    return authService.isAuthenticated()
  }, [])

  // Get current user
  const getCurrentUser = useCallback((): User | null => {
    return authService.getCurrentUser()
  }, [])

  // Get current token
  const getToken = useCallback((): string | null => {
    return authService.getToken()
  }, [])

  return {
    // State
    ...authState,
    isLoading: isLoading || authState.loading,

    // Actions
    login,
    register,
    logout,
    refreshToken,
    updateUser,
    clearError,

    // Utilities
    checkAuth,
    getCurrentUser,
    getToken,

    // Computed values
    isAuthenticated: authState.isAuthenticated,
    user: authState.user,
    token: authState.token,
    error: authState.error,
  }
}

export default useAuth
