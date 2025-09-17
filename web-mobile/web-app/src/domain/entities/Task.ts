import { TaskId } from '../value-objects/TaskId'
import { TaskStatus } from '../value-objects/TaskStatus'
import { TaskPriority } from '../value-objects/TaskPriority'
import { TaskCategory } from '../value-objects/TaskCategory'
import { UserId } from '../value-objects/UserId'

/**
 * Task Domain Entity
 *
 * Core business entity representing a task in the system.
 * Implements rich domain model with business rules and invariants.
 * Follows DDD principles and enterprise patterns.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export class Task {
  private static readonly MIN_TITLE_LENGTH = 3
  private static readonly MAX_TITLE_LENGTH = 200
  private static readonly MAX_DESCRIPTION_LENGTH = 2000

  private constructor(
    private readonly _id: TaskId,
    private _title: string,
    private _description: string,
    private _status: TaskStatus,
    private _priority: TaskPriority,
    private _category: TaskCategory,
    private readonly _userId: UserId,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
    private _dueDate?: Date,
    private _completedAt?: Date,
    private _tags: string[] = [],
    private _estimatedMinutes?: number,
    private _actualMinutes?: number,
    private _notes: string = ''
  ) {
    this.validateInvariants()
  }

  /**
   * Factory method to create a new Task
   * @param props Task creation properties
   * @returns New Task instance
   */
  static create(props: {
    title: string
    description: string
    priority: TaskPriority
    category: TaskCategory
    userId: UserId
    dueDate?: Date
    tags?: string[]
    estimatedMinutes?: number
  }): Task {
    const now = new Date()

    return new Task(
      TaskId.createNew(),
      props.title.trim(),
      props.description.trim(),
      TaskStatus.TODO,
      props.priority,
      props.category,
      props.userId,
      now,
      now,
      props.dueDate,
      undefined,
      props.tags || [],
      props.estimatedMinutes,
      undefined,
      ''
    )
  }

  /**
   * Factory method to recreate Task from persistence
   * @param props Task restoration properties
   * @returns Task instance
   */
  static restore(props: {
    id: string
    title: string
    description: string
    status: TaskStatus
    priority: TaskPriority
    category: TaskCategory
    userId: string
    createdAt: Date
    updatedAt: Date
    dueDate?: Date
    completedAt?: Date
    tags?: string[]
    estimatedMinutes?: number
    actualMinutes?: number
    notes?: string
  }): Task {
    return new Task(
      TaskId.fromString(props.id),
      props.title,
      props.description,
      props.status,
      props.priority,
      props.category,
      UserId.create(props.userId),
      props.createdAt,
      props.updatedAt,
      props.dueDate,
      props.completedAt,
      props.tags || [],
      props.estimatedMinutes,
      props.actualMinutes,
      props.notes || ''
    )
  }

  // === Business Logic Methods ===

  /**
   * Mark task as completed
   * @throws Error if task cannot be completed
   */
  complete(): void {
    if (this._status === TaskStatus.COMPLETED) {
      throw new Error('Task is already completed')
    }

    if (this._status === TaskStatus.CANCELLED) {
      throw new Error('Cannot complete a cancelled task')
    }

    this._status = TaskStatus.COMPLETED
    this._completedAt = new Date()
    this._updatedAt = new Date()
  }

  /**
   * Start working on task
   * @throws Error if task cannot be started
   */
  start(): void {
    if (this._status === TaskStatus.COMPLETED) {
      throw new Error('Cannot start a completed task')
    }

    if (this._status === TaskStatus.CANCELLED) {
      throw new Error('Cannot start a cancelled task')
    }

    this._status = TaskStatus.IN_PROGRESS
    this._updatedAt = new Date()
  }

  /**
   * Pause task
   * @throws Error if task cannot be paused
   */
  pause(): void {
    if (this._status !== TaskStatus.IN_PROGRESS) {
      throw new Error('Can only pause tasks that are in progress')
    }

    this._status = TaskStatus.ON_HOLD
    this._updatedAt = new Date()
  }

  /**
   * Cancel task
   * @throws Error if task cannot be cancelled
   */
  cancel(): void {
    if (this._status === TaskStatus.COMPLETED) {
      throw new Error('Cannot cancel a completed task')
    }

    this._status = TaskStatus.CANCELLED
    this._completedAt = undefined
    this._updatedAt = new Date()
  }

  /**
   * Reset task to TODO status
   */
  reset(): void {
    this._status = TaskStatus.TODO
    this._completedAt = undefined
    this._updatedAt = new Date()
  }

  /**
   * Update task details
   * @param updates Partial updates to apply
   */
  update(updates: {
    title?: string
    description?: string
    priority?: TaskPriority
    category?: TaskCategory
    dueDate?: Date
    tags?: string[]
    estimatedMinutes?: number
    notes?: string
  }): void {
    if (updates.title !== undefined) {
      this._title = updates.title.trim()
    }

    if (updates.description !== undefined) {
      this._description = updates.description.trim()
    }

    if (updates.priority !== undefined) {
      this._priority = updates.priority
    }

    if (updates.category !== undefined) {
      this._category = updates.category
    }

    if (updates.dueDate !== undefined) {
      this._dueDate = updates.dueDate
    }

    if (updates.tags !== undefined) {
      this._tags = [...updates.tags]
    }

    if (updates.estimatedMinutes !== undefined) {
      this._estimatedMinutes = updates.estimatedMinutes
    }

    if (updates.notes !== undefined) {
      this._notes = updates.notes.trim()
    }

    this._updatedAt = new Date()
    this.validateInvariants()
  }

  /**
   * Record actual time spent on task
   * @param minutes Time spent in minutes
   */
  recordTimeSpent(minutes: number): void {
    if (minutes < 0) {
      throw new Error('Time spent cannot be negative')
    }

    this._actualMinutes = (this._actualMinutes || 0) + minutes
    this._updatedAt = new Date()
  }

  // === Computed Properties ===

  /**
   * Check if task is overdue
   */
  get isOverdue(): boolean {
    if (!this._dueDate || this._status === TaskStatus.COMPLETED) {
      return false
    }
    return new Date() > this._dueDate
  }

  /**
   * Check if task is due today
   */
  get isDueToday(): boolean {
    if (!this._dueDate) return false

    const today = new Date()
    const due = this._dueDate

    return today.toDateString() === due.toDateString()
  }

  /**
   * Check if task is completed
   */
  get isCompleted(): boolean {
    return this._status === TaskStatus.COMPLETED
  }

  /**
   * Check if task is active (not completed or cancelled)
   */
  get isActive(): boolean {
    return (
      this._status !== TaskStatus.COMPLETED &&
      this._status !== TaskStatus.CANCELLED
    )
  }

  /**
   * Get time efficiency ratio (actual vs estimated)
   */
  get timeEfficiency(): number | null {
    if (!this._estimatedMinutes || !this._actualMinutes) {
      return null
    }
    return this._estimatedMinutes / this._actualMinutes
  }

  // === Getters ===

  get id(): TaskId {
    return this._id
  }

  get title(): string {
    return this._title
  }

  get description(): string {
    return this._description
  }

  get status(): TaskStatus {
    return this._status
  }

  get priority(): TaskPriority {
    return this._priority
  }

  get category(): TaskCategory {
    return this._category
  }

  get userId(): UserId {
    return this._userId
  }

  get createdAt(): Date {
    return this._createdAt
  }

  get updatedAt(): Date {
    return this._updatedAt
  }

  get dueDate(): Date | undefined {
    return this._dueDate
  }

  get completedAt(): Date | undefined {
    return this._completedAt
  }

  get tags(): readonly string[] {
    return [...this._tags]
  }

  get estimatedMinutes(): number | undefined {
    return this._estimatedMinutes
  }

  get actualMinutes(): number | undefined {
    return this._actualMinutes
  }

  get notes(): string {
    return this._notes
  }

  // === Private Methods ===

  /**
   * Validate domain invariants
   * @throws Error if validation fails
   */
  private validateInvariants(): void {
    if (!this._title || this._title.length < Task.MIN_TITLE_LENGTH) {
      throw new Error(
        `Task title must be at least ${Task.MIN_TITLE_LENGTH} characters`
      )
    }

    if (this._title.length > Task.MAX_TITLE_LENGTH) {
      throw new Error(
        `Task title cannot exceed ${Task.MAX_TITLE_LENGTH} characters`
      )
    }

    if (this._description.length > Task.MAX_DESCRIPTION_LENGTH) {
      throw new Error(
        `Task description cannot exceed ${Task.MAX_DESCRIPTION_LENGTH} characters`
      )
    }

    if (this._estimatedMinutes !== undefined && this._estimatedMinutes < 0) {
      throw new Error('Estimated time cannot be negative')
    }

    if (this._actualMinutes !== undefined && this._actualMinutes < 0) {
      throw new Error('Actual time cannot be negative')
    }

    if (this._dueDate && this._dueDate < this._createdAt) {
      throw new Error('Due date cannot be before creation date')
    }

    if (this._completedAt && this._completedAt < this._createdAt) {
      throw new Error('Completion date cannot be before creation date')
    }

    if (this._status === TaskStatus.COMPLETED && !this._completedAt) {
      throw new Error('Completed tasks must have a completion date')
    }

    if (this._status !== TaskStatus.COMPLETED && this._completedAt) {
      throw new Error('Only completed tasks can have a completion date')
    }
  }

  /**
   * Get plain object representation for serialization
   */
  toJSON() {
    return {
      id: this._id.value,
      title: this._title,
      description: this._description,
      status: this._status,
      priority: this._priority,
      category: this._category.value,
      userId: this._userId.value,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
      dueDate: this._dueDate,
      completedAt: this._completedAt,
      tags: this._tags,
      estimatedMinutes: this._estimatedMinutes,
      actualMinutes: this._actualMinutes,
      notes: this._notes,
      isOverdue: this.isOverdue,
      isDueToday: this.isDueToday,
      isCompleted: this.isCompleted,
      isActive: this.isActive,
      timeEfficiency: this.timeEfficiency,
    }
  }
}
