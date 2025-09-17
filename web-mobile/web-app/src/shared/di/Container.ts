// Simple Dependency Injection Container for Enterprise Architecture

export interface ServiceIdentifier<T = unknown> {
  name: string
}

export type Factory<T> = () => T
export type InstanceFactory<T> = () => Promise<T>

class DIContainer {
  private services = new Map<string, any>()
  private singletons = new Map<string, any>()

  // Register a service factory
  bind<T>(identifier: ServiceIdentifier<T>, factory: Factory<T>): void {
    this.services.set(identifier.name, factory)
  }

  // Register a singleton service
  bindSingleton<T>(
    identifier: ServiceIdentifier<T>,
    factory: Factory<T>
  ): void {
    this.services.set(identifier.name, () => {
      if (!this.singletons.has(identifier.name)) {
        this.singletons.set(identifier.name, factory())
      }
      return this.singletons.get(identifier.name)
    })
  }

  // Register a value directly
  bindValue<T>(identifier: ServiceIdentifier<T>, value: T): void {
    this.services.set(identifier.name, () => value)
  }

  // Get a service instance
  get<T>(identifier: ServiceIdentifier<T>): T {
    const factory = this.services.get(identifier.name)
    if (!factory) {
      throw new Error(`Service not found: ${identifier.name}`)
    }
    return factory()
  }

  // Check if service is registered
  has<T>(identifier: ServiceIdentifier<T>): boolean {
    return this.services.has(identifier.name)
  }

  // Clear all services (useful for testing)
  clear(): void {
    this.services.clear()
    this.singletons.clear()
  }
}

// Global container instance
export const container = new DIContainer()

// Service identifiers with types
export const ServiceIds = {
  ChatService: { name: 'ChatService' } as ServiceIdentifier<any>,
  ConversationRepository: {
    name: 'ConversationRepository',
  } as ServiceIdentifier<any>,
  MessageRepository: { name: 'MessageRepository' } as ServiceIdentifier<any>,
  SendMessageUseCase: { name: 'SendMessageUseCase' } as ServiceIdentifier<any>,
  CreateConversationUseCase: {
    name: 'CreateConversationUseCase',
  } as ServiceIdentifier<any>,
} as const
