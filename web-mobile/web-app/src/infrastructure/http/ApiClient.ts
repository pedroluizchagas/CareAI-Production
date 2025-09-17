/**
 * HTTP Client for Backend APIs
 * Handles authentication, retries, and error management
 */
export class ApiClient {
  private readonly baseUrl: string
  private readonly timeout: number = 30000
  private authToken?: string

  constructor(
    baseUrl: string = process.env['NEXT_PUBLIC_API_BASE_URL'] ||
      'http://localhost:4000'
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, '') // Remove trailing slash
  }

  setAuthToken(token: string): void {
    this.authToken = token
  }

  clearAuthToken(): void {
    delete this.authToken
  }

  async get<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', endpoint, undefined, options)
  }

  async post<T>(
    endpoint: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>('POST', endpoint, data, options)
  }

  async put<T>(
    endpoint: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>('PUT', endpoint, data, options)
  }

  async patch<T>(
    endpoint: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>('PATCH', endpoint, data, options)
  }

  async delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', endpoint, undefined, options)
  }

  private async request<T>(
    method: string,
    endpoint: string,
    data?: any,
    options: RequestOptions = {}
  ): Promise<T> {
    const {
      timeout = this.timeout,
      retries = 1,
      headers = {},
      ...fetchOptions
    } = options

    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`

    // Build headers
    const requestHeaders = new Headers({
      'Content-Type': 'application/json',
      ...(headers as Record<string, string>),
    })

    if (this.authToken) {
      requestHeaders.set('Authorization', `Bearer ${this.authToken}`)
    }

    // Build request config
    const requestConfig: RequestInit = {
      method,
      headers: requestHeaders,
      signal: AbortSignal.timeout(timeout),
      ...fetchOptions,
    }

    if (data && method !== 'GET') {
      requestConfig.body = JSON.stringify(data)
    }

    // Execute request with retries
    let lastError: Error
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        console.log(
          `🌐 API ${method} ${url} (attempt ${attempt + 1}/${retries + 1})`
        )

        const response = await fetch(url, requestConfig)

        if (!response.ok) {
          throw new ApiError(
            `HTTP ${response.status}: ${response.statusText}`,
            response.status,
            await this.parseErrorResponse(response)
          )
        }

        // Handle empty responses
        if (
          response.status === 204 ||
          response.headers.get('content-length') === '0'
        ) {
          return undefined as T
        }

        const result = await response.json()
        console.log(`✅ API ${method} ${url} success`)
        return result
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error')

        if (attempt < retries && this.isRetryableError(lastError)) {
          const delay = this.getRetryDelay(attempt)
          console.warn(
            `⚠️ API ${method} ${url} failed, retrying in ${delay}ms...`
          )
          await this.sleep(delay)
          continue
        }

        console.error(`❌ API ${method} ${url} failed:`, lastError)
        throw lastError
      }
    }

    throw lastError!
  }

  private async parseErrorResponse(response: Response): Promise<any> {
    try {
      const contentType = response.headers.get('content-type')
      if (contentType?.includes('application/json')) {
        return await response.json()
      }
      return { message: await response.text() }
    } catch {
      return { message: 'Failed to parse error response' }
    }
  }

  private isRetryableError(error: Error): boolean {
    // Retry on network errors and certain HTTP status codes
    if (error.name === 'TypeError' || error.name === 'AbortError') {
      return true
    }

    if (error instanceof ApiError) {
      // Retry on server errors and rate limits
      return [429, 500, 502, 503, 504].includes(error.status)
    }

    return false
  }

  private getRetryDelay(attempt: number): number {
    // Exponential backoff: 1s, 2s, 4s...
    return Math.min(1000 * Math.pow(2, attempt), 10000)
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.get('/health')
  }
}

export interface RequestOptions extends Omit<RequestInit, 'method' | 'body'> {
  timeout?: number
  retries?: number
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly response?: any
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

// Singleton instance
export const apiClient = new ApiClient()

// Task API endpoints
export const TasksApi = {
  list: (userId: string) => apiClient.get(`/api/users/${userId}/tasks`),
  create: (userId: string, task: any) =>
    apiClient.post(`/api/users/${userId}/tasks`, task),
  update: (userId: string, taskId: string, updates: any) =>
    apiClient.patch(`/api/users/${userId}/tasks/${taskId}`, updates),
  delete: (userId: string, taskId: string) =>
    apiClient.delete(`/api/users/${userId}/tasks/${taskId}`),
  getById: (userId: string, taskId: string) =>
    apiClient.get(`/api/users/${userId}/tasks/${taskId}`),
}

// Chat API endpoints
export const ChatApi = {
  listConversations: (userId: string) =>
    apiClient.get(`/api/users/${userId}/conversations`),
  createConversation: (userId: string, title: string) =>
    apiClient.post(`/api/users/${userId}/conversations`, { title }),
  getMessages: (userId: string, conversationId: string) =>
    apiClient.get(
      `/api/users/${userId}/conversations/${conversationId}/messages`
    ),
}
