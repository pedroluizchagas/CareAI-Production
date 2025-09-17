// Type guards para validação de tipos em runtime

import {
  NonEmptyString,
  PositiveNumber,
  EmailAddress,
  URL,
  ISO8601Date,
  NonEmptyArray,
  AsyncState,
  ApiResponse,
  ApiError,
  PaginatedResponse,
  Permission,
  LogLevel,
  ThemeMode,
  LocaleCode,
} from './utility-types'

// Type guards básicos
export const isString = (value: unknown): value is string => {
  return typeof value === 'string'
}

export const isNumber = (value: unknown): value is number => {
  return typeof value === 'number' && !isNaN(value)
}

export const isBoolean = (value: unknown): value is boolean => {
  return typeof value === 'boolean'
}

export const isObject = (value: unknown): value is Record<string, unknown> => {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export const isArray = (value: unknown): value is unknown[] => {
  return Array.isArray(value)
}

export const isDate = (value: unknown): value is Date => {
  return value instanceof Date && !isNaN(value.getTime())
}

export const isNull = (value: unknown): value is null => {
  return value === null
}

export const isUndefined = (value: unknown): value is undefined => {
  return value === undefined
}

export const isNullOrUndefined = (
  value: unknown
): value is null | undefined => {
  return value === null || value === undefined
}

export const isDefined = <T>(value: T | null | undefined): value is T => {
  return value !== null && value !== undefined
}

// Type guards para tipos branded
export const isNonEmptyString = (value: unknown): value is NonEmptyString => {
  return isString(value) && value.trim().length > 0
}

export const isPositiveNumber = (value: unknown): value is PositiveNumber => {
  return isNumber(value) && value > 0
}

export const isEmailAddress = (value: unknown): value is EmailAddress => {
  if (!isString(value)) return false
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(value)
}

export const isURL = (value: unknown): value is URL => {
  if (!isString(value)) return false
  try {
    new globalThis.URL(value)
    return true
  } catch {
    return false
  }
}

export const isISO8601Date = (value: unknown): value is ISO8601Date => {
  if (!isString(value)) return false
  const date = new Date(value)
  return !isNaN(date.getTime()) && value === date.toISOString()
}

// Type guards para arrays
export const isNonEmptyArray = <T>(value: T[]): value is NonEmptyArray<T> => {
  return isArray(value) && value.length > 0
}

export const isArrayOf = <T>(
  value: unknown,
  guard: (item: unknown) => item is T
): value is T[] => {
  return isArray(value) && value.every(guard)
}

// Type guards para objetos com propriedades específicas
export const hasProperty = <K extends string>(
  obj: unknown,
  prop: K
): obj is Record<K, unknown> => {
  return isObject(obj) && prop in obj
}

export const hasProperties = <K extends string>(
  obj: unknown,
  props: K[]
): obj is Record<K, unknown> => {
  return isObject(obj) && props.every((prop) => prop in obj)
}

// Type guards para AsyncState
export const isAsyncStateIdle = (
  state: AsyncState<any, any>
): state is { status: 'idle' } => {
  return isObject(state) && state.status === 'idle'
}

export const isAsyncStateLoading = (
  state: AsyncState<any, any>
): state is { status: 'loading' } => {
  return isObject(state) && state.status === 'loading'
}

export const isAsyncStateSuccess = <T>(
  state: AsyncState<T, any>
): state is { status: 'success'; data: T } => {
  return isObject(state) && state.status === 'success' && 'data' in state
}

export const isAsyncStateError = <E>(
  state: AsyncState<any, E>
): state is { status: 'error'; error: E } => {
  return isObject(state) && state.status === 'error' && 'error' in state
}

// Type guards para API responses
export const isApiResponse = <T>(
  value: unknown,
  dataGuard: (data: unknown) => data is T
): value is ApiResponse<T> => {
  return (
    isObject(value) &&
    'data' in value &&
    'message' in value &&
    'success' in value &&
    'timestamp' in value &&
    dataGuard(value['data']) &&
    isString(value['message']) &&
    isBoolean(value['success']) &&
    isISO8601Date(value['timestamp'])
  )
}

export const isApiError = (value: unknown): value is ApiError => {
  return (
    isObject(value) &&
    'message' in value &&
    'code' in value &&
    'timestamp' in value &&
    isString(value['message']) &&
    isString(value['code']) &&
    isISO8601Date(value['timestamp'])
  )
}

export const isPaginatedResponse = <T>(
  value: unknown,
  itemGuard: (item: unknown) => item is T
): value is PaginatedResponse<T> => {
  return isApiResponse(
    value,
    (
      data
    ): data is {
      items: T[]
      totalItems: number
      totalPages: number
      currentPage: number
      pageSize: number
      hasNext: boolean
      hasPrevious: boolean
    } => {
      return (
        isObject(data) &&
        'items' in data &&
        'totalItems' in data &&
        'totalPages' in data &&
        'currentPage' in data &&
        'pageSize' in data &&
        'hasNext' in data &&
        'hasPrevious' in data &&
        isArrayOf(data['items'], itemGuard) &&
        isNumber(data['totalItems']) &&
        isNumber(data['totalPages']) &&
        isNumber(data['currentPage']) &&
        isNumber(data['pageSize']) &&
        isBoolean(data['hasNext']) &&
        isBoolean(data['hasPrevious'])
      )
    }
  )
}

// Type guards para permissões
export const isPermission = (value: unknown): value is Permission => {
  return isString(value) && ['read', 'write', 'delete', 'admin'].includes(value)
}

export const isPermissionArray = (value: unknown): value is Permission[] => {
  return isArrayOf(value, isPermission)
}

// Type guards para logs
export const isLogLevel = (value: unknown): value is LogLevel => {
  return isString(value) && ['debug', 'info', 'warn', 'error'].includes(value)
}

// Type guards para theme
export const isThemeMode = (value: unknown): value is ThemeMode => {
  return isString(value) && ['light', 'dark', 'system'].includes(value)
}

// Type guards para locale
export const isLocaleCode = (value: unknown): value is LocaleCode => {
  return isString(value) && ['pt-BR', 'en-US', 'es-ES'].includes(value)
}

// Type guards para React
export const isReactElement = (value: unknown): value is React.ReactElement => {
  return (
    isObject(value) &&
    '$$typeof' in value &&
    'type' in value &&
    'props' in value
  )
}

export const isReactComponent = (
  value: unknown
): value is React.ComponentType<any> => {
  return typeof value === 'function' || isReactElement(value)
}

// Type guards para formulários
export const isFormField = <T>(
  value: unknown,
  valueGuard: (v: unknown) => v is T
): value is {
  value: T
  error: string | null
  touched: boolean
  dirty: boolean
} => {
  return (
    isObject(value) &&
    'value' in value &&
    'error' in value &&
    'touched' in value &&
    'dirty' in value &&
    valueGuard(value['value']) &&
    (isString(value['error']) || isNull(value['error'])) &&
    isBoolean(value['touched']) &&
    isBoolean(value['dirty'])
  )
}

// Type guards para eventos
export const isEvent = (value: unknown): value is Event => {
  return value instanceof Event
}

export const isMouseEvent = (value: unknown): value is MouseEvent => {
  return value instanceof MouseEvent
}

export const isKeyboardEvent = (value: unknown): value is KeyboardEvent => {
  return value instanceof KeyboardEvent
}

export const isFormEvent = (
  value: unknown
): value is Event & { target: HTMLFormElement } => {
  return isEvent(value) && value.target instanceof HTMLFormElement
}

export const isInputEvent = (
  value: unknown
): value is Event & { target: HTMLInputElement } => {
  return isEvent(value) && value.target instanceof HTMLInputElement
}

// Type guards para elementos DOM
export const isHTMLElement = (value: unknown): value is HTMLElement => {
  return value instanceof HTMLElement
}

export const isHTMLInputElement = (
  value: unknown
): value is HTMLInputElement => {
  return value instanceof HTMLInputElement
}

export const isHTMLFormElement = (value: unknown): value is HTMLFormElement => {
  return value instanceof HTMLFormElement
}

export const isHTMLButtonElement = (
  value: unknown
): value is HTMLButtonElement => {
  return value instanceof HTMLButtonElement
}

// Type guards para storage
export const isStorageAvailable = (storage: Storage): boolean => {
  try {
    const test = '__storage_test__'
    storage.setItem(test, test)
    storage.removeItem(test)
    return true
  } catch {
    return false
  }
}

export const isLocalStorageAvailable = (): boolean => {
  return (
    typeof window !== 'undefined' &&
    window.localStorage !== undefined &&
    isStorageAvailable(window.localStorage)
  )
}

export const isSessionStorageAvailable = (): boolean => {
  return (
    typeof window !== 'undefined' &&
    window.sessionStorage !== undefined &&
    isStorageAvailable(window.sessionStorage)
  )
}

// Type guards para erros
export const isError = (value: unknown): value is Error => {
  return value instanceof Error
}

export const isErrorWithMessage = (
  value: unknown
): value is Error & { message: string } => {
  return isError(value) && isString(value.message)
}

export const isErrorWithCode = (
  value: unknown
): value is Error & { code: string } => {
  return isError(value) && 'code' in value && isString(value.code)
}

// Type guards para promises
export const isPromise = <T>(value: unknown): value is Promise<T> => {
  return value instanceof Promise
}

export const isPromiseLike = <T>(value: unknown): value is PromiseLike<T> => {
  return (
    isObject(value) && 'then' in value && typeof value['then'] === 'function'
  )
}

// Type guards para funções
export const isFunction = (value: unknown): value is Function => {
  return typeof value === 'function'
}

export const isAsyncFunction = (
  value: unknown
): value is (...args: any[]) => Promise<any> => {
  return isFunction(value) && value.constructor.name === 'AsyncFunction'
}

// Type guards compostos
export const isValidUser = (
  value: unknown
): value is {
  id: string
  email: EmailAddress
  name: NonEmptyString
  createdAt: ISO8601Date
} => {
  return (
    isObject(value) &&
    'id' in value &&
    'email' in value &&
    'name' in value &&
    'createdAt' in value &&
    isString(value['id']) &&
    isEmailAddress(value['email']) &&
    isNonEmptyString(value['name']) &&
    isISO8601Date(value['createdAt'])
  )
}

// Utilitários para type narrowing
export const assertIsString = (value: unknown): asserts value is string => {
  if (!isString(value)) {
    throw new Error('Expected string')
  }
}

export const assertIsNumber = (value: unknown): asserts value is number => {
  if (!isNumber(value)) {
    throw new Error('Expected number')
  }
}

export const assertIsObject = (
  value: unknown
): asserts value is Record<string, unknown> => {
  if (!isObject(value)) {
    throw new Error('Expected object')
  }
}

export const assertIsArray = (value: unknown): asserts value is unknown[] => {
  if (!isArray(value)) {
    throw new Error('Expected array')
  }
}

export const assertIsDefined = <T>(
  value: T | null | undefined
): asserts value is T => {
  if (!isDefined(value)) {
    throw new Error('Expected defined value')
  }
}

// Helper para criar type guards customizados
export const createCustomGuard = <T>(
  predicate: (value: unknown) => boolean,
  errorMessage?: string
) => {
  return (value: unknown): value is T => {
    if (!predicate(value)) {
      if (errorMessage) {
        throw new Error(errorMessage)
      }
      return false
    }
    return true
  }
}

// Type guard para validação de schemas
export const createSchemaGuard = <T extends Record<string, any>>(schema: {
  [K in keyof T]: (value: unknown) => value is T[K]
}) => {
  return (value: unknown): value is T => {
    if (!isObject(value)) return false

    return Object.entries(schema).every(([key, guard]) => {
      const propertyValue = value[key]
      return guard(propertyValue)
    })
  }
}
