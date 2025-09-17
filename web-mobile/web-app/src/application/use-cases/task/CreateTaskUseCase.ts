import { injectable, inject } from 'inversify'
import { Task } from '../../../domain/entities/Task'
import { TaskPriority } from '../../../domain/value-objects/TaskPriority'
import { TaskCategory } from '../../../domain/value-objects/TaskCategory'
import { UserId } from '../../../domain/value-objects/UserId'
import type { ITaskRepository } from '../../interfaces/repositories/ITaskRepository'
import { ServiceIds } from '../../../shared/di/ServiceIds'

/**
 * Create Task Use Case
 *
 * Handles task creation with business validation and persistence.
 * Implements Single Responsibility Principle and follows Clean Architecture.
 * Validates business rules and ensures data integrity.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
@injectable()
export class CreateTaskUseCase {
  constructor(
    @inject(ServiceIds.TaskRepository)
    private readonly taskRepository: ITaskRepository
  ) {}

  /**
   * Execute task creation
   * @param request Task creation request
   * @returns Created task
   * @throws CreateTaskError if creation fails
   */
  async execute(request: CreateTaskRequest): Promise<CreateTaskResponse> {
    try {
      // Validate input
      this.validateRequest(request)

      // Create value objects
      const category = TaskCategory.create(request.category)
      const userId = UserId.create(request.userId)

      // Create task entity
      const task = Task.create({
        title: request.title,
        description: request.description,
        priority: request.priority,
        category,
        userId,
        ...(request.dueDate && { dueDate: request.dueDate }),
        ...(request.tags && { tags: request.tags }),
        ...(request.estimatedMinutes && {
          estimatedMinutes: request.estimatedMinutes,
        }),
      })

      // Persist task
      await this.taskRepository.save(task)

      // Return response
      return {
        success: true,
        task: this.mapTaskToResponse(task),
        message: 'Tarefa criada com sucesso',
      }
    } catch (error) {
      if (error instanceof CreateTaskError) {
        throw error
      }

      throw new CreateTaskError(
        'Falha ao criar tarefa',
        error instanceof Error ? error.message : 'Erro desconhecido'
      )
    }
  }

  /**
   * Validate creation request
   * @param request Request to validate
   * @throws CreateTaskError if validation fails
   */
  private validateRequest(request: CreateTaskRequest): void {
    const errors: string[] = []

    // Required fields
    if (!request.title?.trim()) {
      errors.push('Título é obrigatório')
    }

    if (!request.description?.trim()) {
      errors.push('Descrição é obrigatória')
    }

    if (!request.category?.trim()) {
      errors.push('Categoria é obrigatória')
    }

    if (!request.userId?.trim()) {
      errors.push('ID do usuário é obrigatório')
    }

    if (!Object.values(TaskPriority).includes(request.priority)) {
      errors.push('Prioridade inválida')
    }

    // Business rules
    if (request.title && request.title.trim().length < 3) {
      errors.push('Título deve ter pelo menos 3 caracteres')
    }

    if (request.title && request.title.trim().length > 200) {
      errors.push('Título não pode exceder 200 caracteres')
    }

    if (request.description && request.description.trim().length > 2000) {
      errors.push('Descrição não pode exceder 2000 caracteres')
    }

    if (request.dueDate && request.dueDate < new Date()) {
      errors.push('Data de vencimento não pode ser no passado')
    }

    if (
      request.estimatedMinutes !== undefined &&
      request.estimatedMinutes < 0
    ) {
      errors.push('Tempo estimado não pode ser negativo')
    }

    if (
      request.estimatedMinutes !== undefined &&
      request.estimatedMinutes > 10080
    ) {
      // 1 week in minutes
      errors.push('Tempo estimado não pode exceder 1 semana')
    }

    if (request.tags && request.tags.length > 10) {
      errors.push('Máximo de 10 tags permitidas')
    }

    if (request.tags) {
      const invalidTags = request.tags.filter(
        (tag) => !tag.trim() || tag.trim().length > 50
      )
      if (invalidTags.length > 0) {
        errors.push('Tags devem ter entre 1 e 50 caracteres')
      }
    }

    // Validate category
    try {
      TaskCategory.create(request.category)
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Categoria inválida')
    }

    if (errors.length > 0) {
      throw new CreateTaskError('Dados inválidos', errors.join(', '))
    }
  }

  /**
   * Map domain task to response DTO
   * @param task Domain task
   * @returns Response DTO
   */
  private mapTaskToResponse(task: Task): TaskResponseDto {
    return {
      id: task.id.value,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      category: task.category.value,
      userId: task.userId.value,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      dueDate: task.dueDate,
      completedAt: task.completedAt,
      tags: [...task.tags],
      estimatedMinutes: task.estimatedMinutes,
      actualMinutes: task.actualMinutes,
      notes: task.notes,
      isOverdue: task.isOverdue,
      isDueToday: task.isDueToday,
      isCompleted: task.isCompleted,
      isActive: task.isActive,
    }
  }
}

/**
 * Create task request DTO
 */
export interface CreateTaskRequest {
  title: string
  description: string
  priority: TaskPriority
  category: string
  userId: string
  dueDate?: Date
  tags?: string[]
  estimatedMinutes?: number
}

/**
 * Create task response DTO
 */
export interface CreateTaskResponse {
  success: boolean
  task: TaskResponseDto
  message: string
}

/**
 * Task response DTO
 */
export interface TaskResponseDto {
  id: string
  title: string
  description: string
  status: string
  priority: TaskPriority
  category: string
  userId: string
  createdAt: Date
  updatedAt: Date
  dueDate?: Date | undefined
  completedAt?: Date | undefined
  tags: string[]
  estimatedMinutes?: number | undefined
  actualMinutes?: number | undefined
  notes: string
  isOverdue: boolean
  isDueToday: boolean
  isCompleted: boolean
  isActive: boolean
}

/**
 * Create task error
 */
export class CreateTaskError extends Error {
  constructor(
    message: string,
    public readonly details: string
  ) {
    super(message)
    this.name = 'CreateTaskError'
  }
}
