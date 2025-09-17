/**
 * Service Identifiers for Dependency Injection
 *
 * Centralized service registry following IoC Container patterns.
 * Enables loose coupling and testability across the application.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export const ServiceIds = {
  // Repository interfaces
  ConversationRepository: Symbol.for('ConversationRepository'),
  MessageRepository: Symbol.for('MessageRepository'),
  TaskRepository: Symbol.for('TaskRepository'),

  // Services
  ChatService: Symbol.for('ChatService'),

  // Chat use cases
  CreateConversationUseCase: Symbol.for('CreateConversationUseCase'),
  SendMessageUseCase: Symbol.for('SendMessageUseCase'),

  // Task use cases
  CreateTaskUseCase: Symbol.for('CreateTaskUseCase'),
  UpdateTaskUseCase: Symbol.for('UpdateTaskUseCase'),
  CompleteTaskUseCase: Symbol.for('CompleteTaskUseCase'),
} as const

export type ServiceId = (typeof ServiceIds)[keyof typeof ServiceIds]
