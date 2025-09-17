import { ApiClient } from '../http/ApiClient'

export interface User {
  id: string
  name: string
  email: string
  phone?: string
  avatar?: string
  created_at: string
  updated_at: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  name: string
  email: string
  password: string
  phone?: string
}

export interface AuthResponse {
  success: boolean
  data?: {
    user: User
    access_token: string
    refresh_token?: string
  }
  error?: string
}

export interface AuthState {
  isAuthenticated: boolean
  user: User | null
  token: string | null
  loading: boolean
  error: string | null
}

/**
 * Real Authentication Service
 *
 * Conecta com o backend Go para autenticação JWT.
 * Gerencia estado de autenticação, token refresh e logout.
 */
export class AuthService {
  private apiClient: ApiClient
  private listeners: Array<(state: AuthState) => void> = []
  private refreshTimer: NodeJS.Timeout | null = null

  constructor(apiBaseUrl?: string) {
    this.apiClient = new ApiClient(
      apiBaseUrl ||
        process.env['NEXT_PUBLIC_API_BASE_URL'] ||
        'http://localhost:8080'
    )

    // Configurar token inicial se disponível
    const savedToken = this.getStoredToken()
    if (savedToken) {
      this.apiClient.setAuthToken(savedToken)
    }
  }

  // ===============================
  // STATE MANAGEMENT
  // ===============================

  /**
   * Get current authentication state
   */
  getCurrentState(): AuthState {
    const token = this.getStoredToken()
    const user = this.getStoredUser()

    return {
      isAuthenticated: !!token && !!user,
      user,
      token,
      loading: false,
      error: null,
    }
  }

  /**
   * Subscribe to auth state changes
   */
  subscribe(listener: (state: AuthState) => void): () => void {
    this.listeners.push(listener)

    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(state: AuthState) {
    this.listeners.forEach((listener) => listener(state))
  }

  // ===============================
  // TOKEN MANAGEMENT
  // ===============================

  private getStoredToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('careai_auth_token')
  }

  private getStoredUser(): User | null {
    if (typeof window === 'undefined') return null
    const userData = localStorage.getItem('careai_user_data')
    if (!userData) return null

    try {
      return JSON.parse(userData)
    } catch {
      return null
    }
  }

  private storeAuthData(token: string, user: User, refreshToken?: string) {
    if (typeof window === 'undefined') return

    localStorage.setItem('careai_auth_token', token)
    localStorage.setItem('careai_user_data', JSON.stringify(user))

    if (refreshToken) {
      localStorage.setItem('careai_refresh_token', refreshToken)
    }

    // Set token in API client
    this.apiClient.setAuthToken(token)

    // Setup token refresh
    this.setupTokenRefresh(token)
  }

  private clearAuthData() {
    if (typeof window === 'undefined') return

    localStorage.removeItem('careai_auth_token')
    localStorage.removeItem('careai_user_data')
    localStorage.removeItem('careai_refresh_token')

    // Clear token from API client
    this.apiClient.clearAuthToken()

    // Clear refresh timer
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer)
      this.refreshTimer = null
    }
  }

  /**
   * Setup automatic token refresh
   */
  private setupTokenRefresh(token: string) {
    try {
      // Decode JWT payload (without verification - just for expiry)
      const parts = token.split('.')
      if (parts.length !== 3) {
        throw new Error('Invalid token format')
      }
      const payload = JSON.parse(atob(parts[1]!))
      const expiryTime = payload.exp * 1000 // Convert to milliseconds
      const currentTime = Date.now()
      const timeUntilExpiry = expiryTime - currentTime

      // Refresh 5 minutes before expiry
      const refreshTime = Math.max(timeUntilExpiry - 5 * 60 * 1000, 60000) // Min 1 minute

      if (this.refreshTimer) {
        clearTimeout(this.refreshTimer)
      }

      this.refreshTimer = setTimeout(async () => {
        try {
          await this.refreshToken()
        } catch (error) {
          console.error('Token refresh failed:', error)
          this.logout()
        }
      }, refreshTime)

      console.log(
        `Token refresh scheduled in ${Math.round(refreshTime / 1000 / 60)} minutes`
      )
    } catch (error) {
      console.error('Failed to setup token refresh:', error)
    }
  }

  // ===============================
  // AUTHENTICATION METHODS
  // ===============================

  /**
   * Login user with email and password
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await this.apiClient.post<{
        success: boolean
        data: {
          user: User
          access_token: string
          refresh_token?: string
        }
        message?: string
      }>('/api/auth/login', credentials)

      if (
        response.success &&
        response.data &&
        response.data.user &&
        response.data.access_token
      ) {
        this.storeAuthData(
          response.data.access_token,
          response.data.user,
          response.data.refresh_token
        )

        const newState = this.getCurrentState()
        this.notifyListeners(newState)

        console.log(`Login successful for user: ${response.data.user.email}`)

        return {
          success: true,
          data: {
            user: response.data.user,
            access_token: response.data.access_token,
            ...(response.data.refresh_token && {
              refresh_token: response.data.refresh_token,
            }),
          },
        }
      } else {
        throw new Error('Invalid response format')
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Login failed'
      console.error('Login failed:', errorMessage)

      return {
        success: false,
        error: errorMessage,
      }
    }
  }

  /**
   * Register new user
   */
  async register(userData: RegisterData): Promise<AuthResponse> {
    try {
      const response = await this.apiClient.post<{
        success: boolean
        data: {
          user: User
          access_token: string
          refresh_token?: string
        }
        message?: string
      }>('/api/auth/register', userData)

      if (
        response.success &&
        response.data &&
        response.data.user &&
        response.data.access_token
      ) {
        this.storeAuthData(
          response.data.access_token,
          response.data.user,
          response.data.refresh_token
        )

        const newState = this.getCurrentState()
        this.notifyListeners(newState)

        console.log(
          `Registration successful for user: ${response.data.user.email}`
        )

        return {
          success: true,
          data: {
            user: response.data.user,
            access_token: response.data.access_token,
            ...(response.data.refresh_token && {
              refresh_token: response.data.refresh_token,
            }),
          },
        }
      } else {
        throw new Error('Invalid response format')
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Registration failed'
      console.error('Registration failed:', errorMessage)

      return {
        success: false,
        error: errorMessage,
      }
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshToken(): Promise<AuthResponse> {
    try {
      const refreshToken = localStorage.getItem('careai_refresh_token')
      const response = await this.apiClient.post<{
        access_token: string
        refresh_token?: string
      }>('/api/auth/refresh', { refresh_token: refreshToken })

      if (response.access_token) {
        const currentUser = this.getStoredUser()
        if (currentUser) {
          this.storeAuthData(
            response.access_token,
            currentUser,
            response.refresh_token
          )

          console.log('Token refreshed successfully')

          return {
            success: true,
            data: {
              user: currentUser,
              access_token: response.access_token,
              ...(response.refresh_token && {
                refresh_token: response.refresh_token,
              }),
            },
          }
        } else {
          throw new Error('No user data available')
        }
      } else {
        throw new Error('Invalid refresh response')
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Token refresh failed'
      console.error('Token refresh failed:', errorMessage)

      // Clear auth data on refresh failure
      this.clearAuthData()

      const newState = this.getCurrentState()
      this.notifyListeners(newState)

      return {
        success: false,
        error: errorMessage,
      }
    }
  }

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    try {
      // Call logout endpoint to invalidate token on server
      await this.apiClient.delete('/api/auth/logout')
    } catch (error) {
      console.warn(
        'Server logout failed (continuing with local logout):',
        error
      )
    } finally {
      // Always clear local auth data
      this.clearAuthData()

      const newState = this.getCurrentState()
      this.notifyListeners(newState)

      console.log('Logout completed')
    }
  }

  /**
   * Check if user is currently authenticated
   */
  isAuthenticated(): boolean {
    const token = this.getStoredToken()
    const user = this.getStoredUser()

    if (!token || !user) return false

    try {
      // Check if token is expired
      const parts = token.split('.')
      if (parts.length !== 3) {
        console.error('Invalid token format')
        this.clearAuthData()
        return false
      }
      const payload = JSON.parse(atob(parts[1]!))
      const currentTime = Date.now() / 1000

      if (payload.exp < currentTime) {
        console.log('Token expired, clearing auth data')
        this.clearAuthData()
        return false
      }

      return true
    } catch (error) {
      console.error('Error checking token validity:', error)
      this.clearAuthData()
      return false
    }
  }

  /**
   * Get current authenticated user
   */
  getCurrentUser(): User | null {
    if (!this.isAuthenticated()) return null
    return this.getStoredUser()
  }

  /**
   * Get current auth token
   */
  getToken(): string | null {
    if (!this.isAuthenticated()) return null
    return this.getStoredToken()
  }

  // ===============================
  // UTILITY METHODS
  // ===============================

  /**
   * Initialize auth service (call this on app startup)
   */
  async initialize(): Promise<AuthState> {
    const token = this.getStoredToken()

    if (token) {
      // Setup automatic refresh for existing token
      this.setupTokenRefresh(token)

      // Validate token with server (optional)
      if (process.env['NEXT_PUBLIC_VALIDATE_TOKEN_ON_STARTUP'] === 'true') {
        try {
          await this.refreshToken()
        } catch (error) {
          console.warn('Token validation failed on startup:', error)
        }
      }
    }

    const state = this.getCurrentState()
    this.notifyListeners(state)

    return state
  }

  /**
   * Update user profile data in local storage
   */
  updateUserData(updatedUser: Partial<User>): void {
    const currentUser = this.getStoredUser()
    if (currentUser) {
      const newUser = {
        ...currentUser,
        ...updatedUser,
        updated_at: new Date().toISOString(),
      }
      localStorage.setItem('careai_user_data', JSON.stringify(newUser))

      const newState = this.getCurrentState()
      this.notifyListeners(newState)
    }
  }
}

// Create singleton instance
export const authService = new AuthService()
