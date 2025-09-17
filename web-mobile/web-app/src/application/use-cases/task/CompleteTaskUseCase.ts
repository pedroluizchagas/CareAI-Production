import { injectable, inject } from 'inversify'
import { TaskId } from '../../../domain/value-objects/TaskId'
import type { ITaskRepository } from '../../interfaces/repositories/ITaskRepository'
import { TaskResponseDto } from './CreateTaskUseCase'
import { ServiceIds } from '../../../shared/di/ServiceIds'

/**
 * Complete Task Use Case
 *
 * Handles task completion with business validation.
 * Implements Single Responsibility Principle and follows Clean Architecture.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
@injectable()
export class CompleteTaskUseCase {
  constructor(
    @inject(ServiceIds.TaskRepository)
    private readonly taskRepository: ITaskRepository
  ) {}

  /**
   * Execute task completion
   * @param request Task completion request
   * @returns Completed task
   * @throws CompleteTaskError if completion fails
   */
  async execute(request: CompleteTaskRequest): Promise<CompleteTaskResponse> {
    try {
      // Find existing task
      const taskId = TaskId.fromString(request.id)
      const task = await this.taskRepository.findById(taskId)

      if (!task) {
        throw new CompleteTaskError('Tarefa não encontrada', 'TASK_NOT_FOUND')
      }

      // Check ownership
      if (request.userId && task.userId.value !== request.userId) {
        throw new CompleteTaskError('Acesso negado', 'ACCESS_DENIED')
      }

      // Complete task
      task.complete()

      // Record time if provided
      if (request.timeSpentMinutes) {
        task.recordTimeSpent(request.timeSpentMinutes)
      }

      // Persist changes
      await this.taskRepository.save(task)

      return {
        success: true,
        task: this.mapTaskToResponse(task),
        message: 'Tarefa concluída com sucesso!',
      }
    } catch (error) {
      if (error instanceof CompleteTaskError) {
        throw error
      }

      throw new CompleteTaskError(
        'Falha ao concluir tarefa',
        'COMPLETION_FAILED',
        error instanceof Error ? error.message : 'Erro desconhecido'
      )
    }
  }

  /**
   * Map domain task to response DTO
   */
  private mapTaskToResponse(task: any): TaskResponseDto {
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
 * Complete task request DTO
 */
export interface CompleteTaskRequest {
  id: string
  userId?: string
  timeSpentMinutes?: number
}

/**
 * Complete task response DTO
 */
export interface CompleteTaskResponse {
  success: boolean
  task: TaskResponseDto
  message: string
}

/**
 * Complete task specific error
 */
export class CompleteTaskError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: string
  ) {
    super(message)
    this.name = 'CompleteTaskError'
  }
}
