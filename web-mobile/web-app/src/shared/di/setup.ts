import { Container } from 'inversify'
import { ServiceIds } from './ServiceIds'

// Re-export ServiceIds for backward compatibility
export { ServiceIds }

// ✅ OTIMIZAÇÃO: Lazy imports para reduzir bundle inicial
const importUseCases = () =>
  import('../../application/use-cases/chat/CreateConversationUseCase').then(
    (module) => module.CreateConversationUseCase
  )
const importSendMessage = () =>
  import('../../application/use-cases/chat/SendMessageUseCase').then(
    (module) => module.SendMessageUseCase
  )
const importCreateTask = () =>
  import('../../application/use-cases/task/CreateTaskUseCase').then(
    (module) => module.CreateTaskUseCase
  )
const importUpdateTask = () =>
  import('../../application/use-cases/task/UpdateTaskUseCase').then(
    (module) => module.UpdateTaskUseCase
  )
const importCompleteTask = () =>
  import('../../application/use-cases/task/CompleteTaskUseCase').then(
    (module) => module.CompleteTaskUseCase
  )

// ✅ OTIMIZAÇÃO: Lazy imports para repositórios
const importRepositories = () =>
  Promise.all([
    import(
      '../../infrastructure/repositories/InMemoryConversationRepository'
    ).then((module) => module.InMemoryConversationRepository),
    import('../../infrastructure/repositories/InMemoryMessageRepository').then(
      (module) => module.InMemoryMessageRepository
    ),
    import('../../infrastructure/repositories/InMemoryTaskRepository').then(
      (module) => module.InMemoryTaskRepository
    ),
    import('../../infrastructure/repositories/HttpTaskRepository').then(
      (module) => module.HttpTaskRepository
    ),
    import('../../infrastructure/services/MockChatService').then(
      (module) => module.MockChatService
    ),
    import('../../infrastructure/services/WebSocketChatService').then(
      (module) => module.WebSocketChatService
    ),
  ])

/**
 * Configuration for DI based on environment
 */
export const DIConfig = {
  // Check if we should use HTTP repositories (backend connected)
  useHttpRepositories:
    process.env['NEXT_PUBLIC_API_BASE_URL'] &&
    process.env['NEXT_PUBLIC_ENV'] !== 'offline',

  // API configuration
  apiBaseUrl:
    process.env['NEXT_PUBLIC_API_BASE_URL'] || 'http://localhost:4000',

  // Debug mode
  debugMode: process.env['NEXT_PUBLIC_DEBUG_API'] === 'true',
}

/**
 * IoC Container instance
 * Manages dependency injection across the application
 */
export const container = new Container()

// Flag to track if dependencies are initialized
let isInitialized = false
let isInitializing = false

/**
 * ✅ OTIMIZAÇÃO: Setup assíncrono para não bloquear o carregamento
 * Configures all service dependencies and their implementations
 */
export async function setupDependencies(): Promise<void> {
  if (isInitialized || isInitializing) return

  isInitializing = true

  try {
    // Clear existing bindings (useful for testing)
    container.unbindAll()

    // Log current DI configuration
    if (DIConfig.debugMode) {
      console.log('🔧 DI Configuration:', {
        useHttpRepositories: DIConfig.useHttpRepositories,
        apiBaseUrl: DIConfig.apiBaseUrl,
        environment: process.env['NEXT_PUBLIC_ENV'],
      })
    }

    // ✅ OTIMIZAÇÃO: Carregar repositórios assincronamente
    const [
      InMemoryConversationRepository,
      InMemoryMessageRepository,
      InMemoryTaskRepository,
      HttpTaskRepository,
      MockChatService,
      WebSocketChatService,
    ] = await importRepositories()

    // Repository bindings
    container
      .bind(ServiceIds.ConversationRepository)
      .to(InMemoryConversationRepository)
      .inSingletonScope()

    container
      .bind(ServiceIds.MessageRepository)
      .to(InMemoryMessageRepository)
      .inSingletonScope()

    // Task Repository baseado na configuração
    if (DIConfig.useHttpRepositories) {
      console.log('🌐 Using HTTP Task Repository (backend integration enabled)')
      container
        .bind(ServiceIds.TaskRepository)
        .to(HttpTaskRepository)
        .inSingletonScope()
    } else {
      console.log('💾 Using InMemory Task Repository (offline mode)')
      container
        .bind(ServiceIds.TaskRepository)
        .to(InMemoryTaskRepository)
        .inSingletonScope()
    }

    // Chat Service baseado na configuração
    if (DIConfig.useHttpRepositories) {
      console.log('🔗 Using WebSocket Chat Service (real-time enabled)')
      container
        .bind(ServiceIds.ChatService)
        .to(WebSocketChatService)
        .inSingletonScope()
    } else {
      console.log('🤖 Using Mock Chat Service (offline mode)')
      container
        .bind(ServiceIds.ChatService)
        .to(MockChatService)
        .inSingletonScope()
    }

    // ✅ OTIMIZAÇÃO: Carregar use cases assincronamente
    const [
      CreateConversationUseCase,
      SendMessageUseCase,
      CreateTaskUseCase,
      UpdateTaskUseCase,
      CompleteTaskUseCase,
    ] = await Promise.all([
      importUseCases(),
      importSendMessage(),
      importCreateTask(),
      importUpdateTask(),
      importCompleteTask(),
    ])

    // Use case bindings
    container
      .bind(ServiceIds.CreateConversationUseCase)
      .to(CreateConversationUseCase)
      .inTransientScope()

    container
      .bind(ServiceIds.SendMessageUseCase)
      .to(SendMessageUseCase)
      .inTransientScope()

    container
      .bind(ServiceIds.CreateTaskUseCase)
      .to(CreateTaskUseCase)
      .inTransientScope()

    container
      .bind(ServiceIds.UpdateTaskUseCase)
      .to(UpdateTaskUseCase)
      .inTransientScope()

    container
      .bind(ServiceIds.CompleteTaskUseCase)
      .to(CompleteTaskUseCase)
      .inTransientScope()

    isInitialized = true
    isInitializing = false
  } catch (error) {
    isInitializing = false
    console.error('Error setting up dependencies:', error)
    throw error
  }
}

/**
 * ✅ OTIMIZAÇÃO: Get service com setup assíncrono
 * Type-safe service resolution with proper error handling
 */
export async function getService<T>(serviceId: symbol): Promise<T> {
  if (!isInitialized) {
    await setupDependencies()
  }

  try {
    return container.get<T>(serviceId)
  } catch (error) {
    console.error(`Failed to resolve service ${serviceId.toString()}:`, error)
    throw new Error(`Service resolution failed for ${serviceId.toString()}`)
  }
}

/**
 * ✅ COMPATIBILIDADE: Versão síncrona para componentes existentes
 */
export function getServiceSync<T>(serviceId: symbol): T {
  if (!isInitialized) {
    // Setup síncrono para compatibilidade (não recomendado para produção)
    console.warn(
      'Using synchronous service resolution. Consider using async version.'
    )
    return container.get<T>(serviceId)
  }

  try {
    return container.get<T>(serviceId)
  } catch (error) {
    console.error(`Failed to resolve service ${serviceId.toString()}:`, error)
    throw new Error(`Service resolution failed for ${serviceId.toString()}`)
  }
}

/**
 * Check if service is bound in container
 */
export function isServiceBound(serviceId: symbol): boolean {
  return container.isBound(serviceId)
}

/**
 * Rebind service with new implementation
 */
export function rebindService<T>(
  serviceId: symbol,
  implementation: new (...args: any[]) => T
): void {
  if (container.isBound(serviceId)) {
    container.unbind(serviceId)
  }
  container.bind<T>(serviceId).to(implementation)
}

/**
 * Get current configuration
 */
export function getCurrentConfig() {
  return {
    ...DIConfig,
    isOnline: DIConfig.useHttpRepositories,
    isOffline: !DIConfig.useHttpRepositories,
  }
}

/**
 * Force switch to HTTP repositories (for testing)
 */
export function enableHttpRepositories(): void {
  console.log('🔄 Switching to HTTP repositories...')
  setupDependencies()
}

/**
 * Force switch to InMemory repositories (offline mode)
 */
export function enableOfflineMode(): void {
  console.log('📴 Switching to offline mode...')
  setupDependencies()
}

// Initialize dependencies when module is loaded
if (typeof window !== 'undefined') {
  setupDependencies()

  // Log startup configuration
  if (DIConfig.debugMode) {
    console.log('🚀 CareAI DI Container initialized:', getCurrentConfig())
  }
}
