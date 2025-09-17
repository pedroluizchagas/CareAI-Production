// Utility types para melhorar type safety em todo o projeto

// Tipos básicos mais seguros
export type NonEmptyString = string & { readonly _brand: unique symbol }
export type PositiveNumber = number & { readonly _brand: unique symbol }
export type EmailAddress = string & { readonly _brand: unique symbol }
export type URL = string & { readonly _brand: unique symbol }
export type ISO8601Date = string & { readonly _brand: unique symbol }

// Helpers para criar tipos branded
export const createNonEmptyString = (value: string): NonEmptyString | null => {
  return value.trim().length > 0 ? (value as NonEmptyString) : null
}

export const createPositiveNumber = (value: number): PositiveNumber | null => {
  return value > 0 ? (value as PositiveNumber) : null
}

export const createEmailAddress = (value: string): EmailAddress | null => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(value) ? (value as EmailAddress) : null
}

export const createURL = (value: string): URL | null => {
  try {
    new globalThis.URL(value)
    return value as URL
  } catch {
    return null
  }
}

export const createISO8601Date = (value: string): ISO8601Date | null => {
  const date = new Date(value)
  return !isNaN(date.getTime()) ? (value as ISO8601Date) : null
}

// Tipos para manipulação de arrays
export type NonEmptyArray<T> = [T, ...T[]]
export type ReadonlyNonEmptyArray<T> = readonly [T, ...T[]]

export const isNonEmptyArray = <T>(arr: T[]): arr is NonEmptyArray<T> => {
  return arr.length > 0
}

// Tipos para chaves de objetos
export type DeepKeys<T> =
  T extends Record<string, any>
    ? {
        [K in keyof T]: K extends string
          ? T[K] extends Record<string, any>
            ? `${K}` | `${K}.${DeepKeys<T[K]>}`
            : `${K}`
          : never
      }[keyof T]
    : never

export type DeepValue<T, K extends DeepKeys<T>> = K extends keyof T
  ? T[K]
  : K extends `${infer First}.${infer Rest}`
    ? First extends keyof T
      ? Rest extends DeepKeys<T[First]>
        ? DeepValue<T[First], Rest>
        : never
      : never
    : never

// Tipos para estados assíncronos
export type AsyncState<T, E = Error> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: E }

export type AsyncStateIdle = { status: 'idle' }
export type AsyncStateLoading = { status: 'loading' }
export type AsyncStateSuccess<T> = { status: 'success'; data: T }
export type AsyncStateError<E = Error> = { status: 'error'; error: E }

// Helpers para AsyncState
export const createAsyncState = {
  idle: (): AsyncStateIdle => ({ status: 'idle' }),
  loading: (): AsyncStateLoading => ({ status: 'loading' }),
  success: <T>(data: T): AsyncStateSuccess<T> => ({ status: 'success', data }),
  error: <E = Error>(error: E): AsyncStateError<E> => ({
    status: 'error',
    error,
  }),
}

export const isAsyncState = {
  idle: (state: AsyncState<any, any>): state is AsyncStateIdle =>
    state.status === 'idle',
  loading: (state: AsyncState<any, any>): state is AsyncStateLoading =>
    state.status === 'loading',
  success: <T>(state: AsyncState<T, any>): state is AsyncStateSuccess<T> =>
    state.status === 'success',
  error: <E>(state: AsyncState<any, E>): state is AsyncStateError<E> =>
    state.status === 'error',
}

// Tipos para formulários
export type FormField<T> = {
  value: T
  error: string | null
  touched: boolean
  dirty: boolean
}

export type FormState<T extends Record<string, any>> = {
  [K in keyof T]: FormField<T[K]>
} & {
  isValid: boolean
  isSubmitting: boolean
  submitCount: number
}

// Tipos para APIs
export type ApiResponse<T> = {
  data: T
  message: string
  success: boolean
  timestamp: ISO8601Date
}

export type ApiError = {
  message: string
  code: string
  details?: Record<string, any>
  timestamp: ISO8601Date
}

export type PaginatedResponse<T> = ApiResponse<{
  items: T[]
  totalItems: number
  totalPages: number
  currentPage: number
  pageSize: number
  hasNext: boolean
  hasPrevious: boolean
}>

// Tipos para permissões
export type Permission = 'read' | 'write' | 'delete' | 'admin'

export type ResourcePermission<T extends string> = {
  resource: T
  permissions: Permission[]
}

export type UserPermissions<T extends string> = {
  resources: ResourcePermission<T>[]
  isAdmin: boolean
}

// Tipos para configurações
export type Config<T extends Record<string, any>> = {
  readonly [K in keyof T]: T[K]
}

export type ConfigWithDefaults<
  T extends Record<string, any>,
  D extends Partial<T>,
> = {
  [K in keyof T]: K extends keyof D ? T[K] : T[K] | undefined
}

// Tipos para validação
export type ValidationRule<T> = {
  validate: (value: T) => boolean
  message: string
}

export type ValidationRules<T extends Record<string, any>> = {
  [K in keyof T]?: ValidationRule<T[K]>[]
}

export type ValidationResult<T extends Record<string, any>> = {
  isValid: boolean
  errors: {
    [K in keyof T]?: string[]
  }
}

// Tipos para eventos
export type EventHandler<T = void> = (data: T) => void
export type AsyncEventHandler<T = void> = (data: T) => Promise<void>

export type EventMap = Record<string, any>

export type EventEmitter<T extends EventMap> = {
  on: <K extends keyof T>(event: K, handler: EventHandler<T[K]>) => void
  off: <K extends keyof T>(event: K, handler: EventHandler<T[K]>) => void
  emit: <K extends keyof T>(event: K, data: T[K]) => void
}

// Tipos para cache
export type CacheEntry<T> = {
  data: T
  timestamp: number
  ttl: number
}

export type Cache<T extends Record<string, any>> = {
  get: <K extends keyof T>(key: K) => T[K] | null
  set: <K extends keyof T>(key: K, value: T[K], ttl?: number) => void
  delete: <K extends keyof T>(key: K) => void
  clear: () => void
  has: <K extends keyof T>(key: K) => boolean
  keys: () => (keyof T)[]
}

// Tipos para localStorage/sessionStorage
export type StorageValue = string | number | boolean | object | null

export type StorageAdapter = {
  get: (key: string) => StorageValue | null
  set: (key: string, value: StorageValue) => void
  remove: (key: string) => void
  clear: () => void
  keys: () => string[]
}

// Tipos para theme
export type ThemeMode = 'light' | 'dark' | 'system'

export type ThemeConfig = {
  mode: ThemeMode
  colors: Record<string, string>
  fonts: Record<string, string>
  spacing: Record<string, string>
  breakpoints: Record<string, string>
}

// Tipos para componentes
export type ComponentProps<T extends React.ComponentType<any>> =
  T extends React.ComponentType<infer P> ? P : never

export type ComponentRef<T extends React.ComponentType<any>> =
  T extends React.ForwardRefExoticComponent<any> ? React.ComponentRef<T> : never

// Tipos para hooks
export type HookReturn<T> = T extends (...args: any[]) => infer R ? R : never

// Tipos para roteamento
export type Route = {
  path: string
  component: React.ComponentType<any>
  exact?: boolean
  guards?: Array<() => boolean>
  meta?: Record<string, any>
}

export type RouteParams<T extends string> =
  T extends `${string}:${infer Param}/${infer Rest}`
    ? { [K in Param]: string } & RouteParams<Rest>
    : T extends `${string}:${infer Param}`
      ? { [K in Param]: string }
      : {}

// Tipos para internacionalização
export type LocaleCode = 'pt-BR' | 'en-US' | 'es-ES'

export type TranslationKey = string
export type TranslationValues = Record<string, string | number>

export type Translations = Record<TranslationKey, string>

export type I18nConfig = {
  defaultLocale: LocaleCode
  locales: LocaleCode[]
  translations: Record<LocaleCode, Translations>
}

// Tipos para testes
export type MockFunction<T extends (...args: any[]) => any> =
  jest.MockedFunction<T>

export type TestWrapper = {
  wrapper: React.ComponentType<{ children: React.ReactNode }>
}

export type TestRenderOptions = {
  wrapper?: React.ComponentType<{ children: React.ReactNode }>
  container?: HTMLElement
  baseElement?: HTMLElement
  hydrate?: boolean
  legacyRoot?: boolean
}

// Tipos para performance
export type PerformanceMetric = {
  name: string
  value: number
  unit: 'ms' | 'bytes' | 'count'
  timestamp: number
}

export type PerformanceEntry = {
  name: string
  entryType: string
  startTime: number
  duration: number
}

// Tipos para logging
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export type LogEntry = {
  level: LogLevel
  message: string
  timestamp: ISO8601Date
  context?: Record<string, any>
  stack?: string
}

export type Logger = {
  debug: (message: string, context?: Record<string, any>) => void
  info: (message: string, context?: Record<string, any>) => void
  warn: (message: string, context?: Record<string, any>) => void
  error: (message: string, context?: Record<string, any>) => void
}

// Tipos para métricas
export type MetricType = 'counter' | 'gauge' | 'histogram' | 'summary'

export type Metric = {
  name: string
  type: MetricType
  value: number
  labels?: Record<string, string>
  timestamp: number
}

export type MetricsCollector = {
  collect: () => Metric[]
  register: (metric: Metric) => void
  clear: () => void
}

// Tipos para feature flags
export type FeatureFlag = {
  name: string
  enabled: boolean
  rolloutPercentage?: number
  conditions?: Array<{
    key: string
    operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'nin'
    value: any
  }>
}

export type FeatureFlagProvider = {
  isEnabled: (flagName: string, context?: Record<string, any>) => boolean
  getFlag: (flagName: string) => FeatureFlag | null
  getAllFlags: () => FeatureFlag[]
}

// Tipos para analytics
export type AnalyticsEvent = {
  name: string
  properties?: Record<string, any>
  userId?: string
  sessionId?: string
  timestamp: ISO8601Date
}

export type AnalyticsProvider = {
  track: (event: AnalyticsEvent) => void
  identify: (userId: string, traits?: Record<string, any>) => void
  page: (name: string, properties?: Record<string, any>) => void
  group: (groupId: string, traits?: Record<string, any>) => void
}
