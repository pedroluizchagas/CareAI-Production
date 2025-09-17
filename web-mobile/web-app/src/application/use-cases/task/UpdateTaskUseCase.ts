import { injectable, inject } from 'inversify'
import { Task } from '../../../domain/entities/Task'
import { TaskId } from '../../../domain/value-objects/TaskId'
import { TaskPriority } from '../../../domain/value-objects/TaskPriority'
import { TaskCategory } from '../../../domain/value-objects/TaskCategory'
import type { ITaskRepository } from '../../interfaces/repositories/ITaskRepository'
import { TaskResponseDto } from './CreateTaskUseCase'
import { ServiceIds } from '../../../shared/di/ServiceIds'

/**
 * Update Task Use Case
 *
 * Handles task updates with business validation and optimistic locking.
 * Implements Single Responsibility Principle and follows Clean Architecture.
 * Ensures data consistency and business rule enforcement.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
@injectable()
export class UpdateTaskUseCase {
  constructor(
    @inject(ServiceIds.TaskRepository)
    private readonly taskRepository: ITaskRepository
  ) {}

  /**
   * Execute task update
   * @param request Task update request
   * @returns Updated task
   * @throws UpdateTaskError if update fails
   */
  async execute(request: UpdateTaskRequest): Promise<UpdateTaskResponse> {
    try {
      // Validate input
      this.validateRequest(request)

      // Find existing task
      const taskId = TaskId.fromString(request.id)
      const existingTask = await this.taskRepository.findById(taskId)

      if (!existingTask) {
        throw new UpdateTaskError('Tarefa não encontrada', 'TASK_NOT_FOUND')
      }

      // Check ownership (if userId provided)
      if (request.userId && existingTask.userId.value !== request.userId) {
        throw new UpdateTaskError('Acesso negado', 'ACCESS_DENIED')
      }

      // Apply updates
      const updates: any = {}

      if (request.title !== undefined) {
        updates.title = request.title
      }

      if (request.description !== undefined) {
        updates.description = request.description
      }

      if (request.priority !== undefined) {
        updates.priority = request.priority
      }

      if (request.category !== undefined) {
        updates.category = TaskCategory.create(request.category)
      }

      if (request.dueDate !== undefined) {
        updates.dueDate = request.dueDate
      }

      if (request.tags !== undefined) {
        updates.tags = request.tags
      }

      if (request.estimatedMinutes !== undefined) {
        updates.estimatedMinutes = request.estimatedMinutes
      }

      if (request.notes !== undefined) {
        updates.notes = request.notes
      }

      // Update task entity
      existingTask.update(updates)

      // Persist changes
      await this.taskRepository.save(existingTask)

      return {
        success: true,
        task: this.mapTaskToResponse(existingTask),
        message: 'Tarefa atualizada com sucesso',
      }
    } catch (error) {
      if (error instanceof UpdateTaskError) {
        throw error
      }

      throw new UpdateTaskError(
        'Falha ao atualizar tarefa',
        'UPDATE_FAILED',
        error instanceof Error ? error.message : 'Erro desconhecido'
      )
    }
  }

  /**
   * Validate update request
   * @param request Request to validate
   * @throws UpdateTaskError if validation fails
   */
  private validateRequest(request: UpdateTaskRequest): void {
    const errors: string[] = []

    // Required fields
    if (!request.id?.trim()) {
      errors.push('ID da tarefa é obrigatório')
    }

    // Optional field validations
    if (request.title !== undefined) {
      if (!request.title.trim()) {
        errors.push('Título não pode estar vazio')
      } else if (request.title.trim().length < 3) {
        errors.push('Título deve ter pelo menos 3 caracteres')
      } else if (request.title.trim().length > 200) {
        errors.push('Título não pode exceder 200 caracteres')
      }
    }

    if (
      request.description !== undefined &&
      request.description.trim().length > 2000
    ) {
      errors.push('Descrição não pode exceder 2000 caracteres')
    }

    if (
      request.priority !== undefined &&
      !Object.values(TaskPriority).includes(request.priority)
    ) {
      errors.push('Prioridade inválida')
    }

    if (
      request.dueDate !== undefined &&
      request.dueDate !== null &&
      request.dueDate < new Date()
    ) {
      errors.push('Data de vencimento não pode ser no passado')
    }

    if (request.estimatedMinutes !== undefined) {
      if (request.estimatedMinutes < 0) {
        errors.push('Tempo estimado não pode ser negativo')
      } else if (request.estimatedMinutes > 10080) {
        // 1 week in minutes
        errors.push('Tempo estimado não pode exceder 1 semana')
      }
    }

    if (request.tags !== undefined && request.tags.length > 10) {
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

    // Validate category if provided
    if (request.category !== undefined) {
      try {
        TaskCategory.create(request.category)
      } catch (error) {
        errors.push(
          error instanceof Error ? error.message : 'Categoria inválida'
        )
      }
    }

    if (errors.length > 0) {
      throw new UpdateTaskError(
        'Dados inválidos',
        'VALIDATION_ERROR',
        errors.join(', ')
      )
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
 * Update task request DTO
 */
export interface UpdateTaskRequest {
  id: string
  userId?: string // For access control
  title?: string
  description?: string
  priority?: TaskPriority
  category?: string
  dueDate?: Date | null
  tags?: string[]
  estimatedMinutes?: number
  notes?: string
}

/**
 * Update task response DTO
 */
export interface UpdateTaskResponse {
  success: boolean
  task: TaskResponseDto
  message: string
}

/**
 * Update task specific error
 */
export class UpdateTaskError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: string
  ) {
    super(message)
    this.name = 'UpdateTaskError'
  }
}
