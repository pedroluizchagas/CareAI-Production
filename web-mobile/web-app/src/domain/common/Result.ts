/**
 * Result Pattern Implementation
 *
 * Implements Railway Programming pattern for better error handling
 * and functional composition. Inspired by Rust's Result<T, E> type.
 *
 * @template T Success value type
 * @template E Error value type
 * @author CareAI Engineering Team
 * @since v1.0.0
 */
export abstract class Result<T, E> {
  /**
   * Creates a successful result
   */
  static success<T, E>(value: T): Result<T, E> {
    return new Success(value)
  }

  /**
   * Creates a failed result
   */
  static failure<T, E>(error: E): Result<T, E> {
    return new Failure(error)
  }

  /**
   * Creates a result from a potentially throwing function
   */
  static fromThrowing<T>(fn: () => T): Result<T, Error> {
    try {
      return Result.success(fn())
    } catch (error) {
      return Result.failure(error as Error)
    }
  }

  /**
   * Creates a result from a Promise
   */
  static async fromPromise<T>(promise: Promise<T>): Promise<Result<T, Error>> {
    try {
      const value = await promise
      return Result.success(value)
    } catch (error) {
      return Result.failure(error as Error)
    }
  }

  abstract isSuccess(): this is Success<T, E>
  abstract isFailure(): this is Failure<T, E>

  abstract map<U>(fn: (value: T) => U): Result<U, E>
  abstract mapError<F>(fn: (error: E) => F): Result<T, F>
  abstract flatMap<U>(fn: (value: T) => Result<U, E>): Result<U, E>
  abstract match<U>(onSuccess: (value: T) => U, onFailure: (error: E) => U): U
  abstract getOrElse(defaultValue: T): T
  abstract getOrThrow(): T
}

/**
 * Success implementation
 */
export class Success<T, E> extends Result<T, E> {
  constructor(private readonly value: T) {
    super()
  }

  isSuccess(): this is Success<T, E> {
    return true
  }

  isFailure(): this is Failure<T, E> {
    return false
  }

  map<U>(fn: (value: T) => U): Result<U, E> {
    return Result.success(fn(this.value))
  }

  mapError<F>(_fn: (error: E) => F): Result<T, F> {
    return Result.success(this.value)
  }

  flatMap<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    return fn(this.value)
  }

  match<U>(onSuccess: (value: T) => U, _onFailure: (error: E) => U): U {
    return onSuccess(this.value)
  }

  getOrElse(_defaultValue: T): T {
    return this.value
  }

  getOrThrow(): T {
    return this.value
  }

  getValue(): T {
    return this.value
  }
}

/**
 * Failure implementation
 */
export class Failure<T, E> extends Result<T, E> {
  constructor(private readonly error: E) {
    super()
  }

  isSuccess(): this is Success<T, E> {
    return false
  }

  isFailure(): this is Failure<T, E> {
    return true
  }

  map<U>(_fn: (value: T) => U): Result<U, E> {
    return Result.failure(this.error)
  }

  mapError<F>(fn: (error: E) => F): Result<T, F> {
    return Result.failure(fn(this.error))
  }

  flatMap<U>(_fn: (value: T) => Result<U, E>): Result<U, E> {
    return Result.failure(this.error)
  }

  match<U>(_onSuccess: (value: T) => U, onFailure: (error: E) => U): U {
    return onFailure(this.error)
  }

  getOrElse(defaultValue: T): T {
    return defaultValue
  }

  getOrThrow(): T {
    if (this.error instanceof Error) {
      throw this.error
    }
    throw new Error(String(this.error))
  }

  getError(): E {
    return this.error
  }
}

// Utility types for common Result patterns
export type AsyncResult<T, E = Error> = Promise<Result<T, E>>
export type VoidResult<E = Error> = Result<void, E>
export type AsyncVoidResult<E = Error> = Promise<VoidResult<E>>

// Helper functions for Result composition
export const combine = <T, E>(results: Result<T, E>[]): Result<T[], E> => {
  const values: T[] = []

  for (const result of results) {
    if (result.isFailure()) {
      return result as Result<T[], E>
    }
    // Type guard ensures this is a Success instance
    values.push((result as Success<T, E>).getValue())
  }

  return Result.success(values)
}

export const sequence = async <T, E>(
  asyncResults: AsyncResult<T, E>[]
): Promise<Result<T[], E>> => {
  const results = await Promise.all(asyncResults)
  return combine(results)
}
