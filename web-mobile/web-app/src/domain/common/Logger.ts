/**
 * Structured Logging System
 *
 * Provides a robust logging interface with different levels,
 * structured data, and context tracking. Designed for production
 * environments with proper error tracking and debugging capabilities.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4,
}

export interface LogContext {
  userId?: string
  sessionId?: string
  requestId?: string
  component?: string
  feature?: string
  action?: string
  metadata?: Record<string, any>
  // Extended properties for specific use cases
  trackingId?: string
  errorId?: string
  message?: string
  renderTime?: number
  renderCount?: number
  computationTime?: number
  updateCount?: number
  target?: string
  intersectionRatio?: number
  visibleItems?: number
  loadTime?: number
  memoryUsagePercent?: number
  callCount?: number
  level?: string
  errorName?: string
  errorMessage?: string
  originalErrorId?: string
  avgRenderTime?: number
  computationCount?: number
  delay?: number
  totalItems?: number
  usedJSHeapSize?: number
  variant?: string
  size?: string
}

export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  context?: LogContext
  error?: Error
  data?: Record<string, any>
}

export interface ILogger {
  debug(message: string, context?: LogContext, data?: Record<string, any>): void
  info(message: string, context?: LogContext, data?: Record<string, any>): void
  warn(message: string, context?: LogContext, data?: Record<string, any>): void
  error(
    message: string,
    error?: Error,
    context?: LogContext,
    data?: Record<string, any>
  ): void
  fatal(
    message: string,
    error?: Error,
    context?: LogContext,
    data?: Record<string, any>
  ): void

  withContext(context: LogContext): ILogger
  child(additionalContext: LogContext): ILogger
}

/**
 * Production Logger Implementation
 */
export class Logger implements ILogger {
  private static instance: Logger | null = null
  private globalContext: LogContext = {}
  private minLevel: LogLevel = LogLevel.INFO

  private constructor() {
    // Set log level based on environment
    if (typeof window !== 'undefined') {
      const debugMode = window.location.search.includes('debug=true')
      this.minLevel = debugMode ? LogLevel.DEBUG : LogLevel.INFO
    }
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger()
    }
    return Logger.instance
  }

  static createChild(context: LogContext): ILogger {
    return Logger.getInstance().child(context)
  }

  setGlobalContext(context: LogContext): void {
    this.globalContext = { ...this.globalContext, ...context }
  }

  setMinLevel(level: LogLevel): void {
    this.minLevel = level
  }

  debug(
    message: string,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.log(LogLevel.DEBUG, message, context, data)
  }

  info(
    message: string,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.log(LogLevel.INFO, message, context, data)
  }

  warn(
    message: string,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.log(LogLevel.WARN, message, context, data)
  }

  error(
    message: string,
    error?: Error,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.log(LogLevel.ERROR, message, context, data, error)
  }

  fatal(
    message: string,
    error?: Error,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.log(LogLevel.FATAL, message, context, data, error)
  }

  withContext(context: LogContext): ILogger {
    return new ContextLogger(this, context)
  }

  child(additionalContext: LogContext): ILogger {
    return new ContextLogger(this, additionalContext)
  }

  private log(
    level: LogLevel,
    message: string,
    context?: LogContext,
    data?: Record<string, any>,
    error?: Error
  ): void {
    if (level < this.minLevel) return

    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: { ...this.globalContext, ...context },
      ...(data && { data }),
      ...(error && { error }),
    }

    this.output(logEntry)
  }

  private output(entry: LogEntry): void {
    const formattedMessage = this.formatMessage(entry)

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(formattedMessage, entry.data)
        break
      case LogLevel.INFO:
        console.info(formattedMessage, entry.data)
        break
      case LogLevel.WARN:
        console.warn(formattedMessage, entry.data)
        break
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        console.error(formattedMessage, entry.error, entry.data)
        break
    }

    // In production, send to external logging service
    this.sendToExternalLogger(entry)
  }

  private formatMessage(entry: LogEntry): string {
    const levelName = LogLevel[entry.level]
    const contextStr = this.formatContext(entry.context)

    return `[${entry.timestamp}] ${levelName}: ${entry.message}${contextStr}`
  }

  private formatContext(context?: LogContext): string {
    if (!context) return ''

    const parts: string[] = []

    if (context.userId) parts.push(`user:${context.userId}`)
    if (context.sessionId) parts.push(`session:${context.sessionId}`)
    if (context.component) parts.push(`component:${context.component}`)
    if (context.feature) parts.push(`feature:${context.feature}`)
    if (context.action) parts.push(`action:${context.action}`)

    return parts.length > 0 ? ` (${parts.join(', ')})` : ''
  }

  private sendToExternalLogger(entry: LogEntry): void {
    // In production, implement integration with services like:
    // - Sentry for error tracking
    // - LogRocket for session replay
    // - DataDog for metrics
    // - Custom analytics service

    if (typeof window !== 'undefined' && window.gtag) {
      // Google Analytics 4 example
      window.gtag('event', 'log_entry', {
        level: LogLevel[entry.level],
        message: entry.message,
        component: entry.context?.component,
        feature: entry.context?.feature,
      })
    }
  }
}

/**
 * Context Logger - maintains context across method calls
 */
class ContextLogger implements ILogger {
  constructor(
    private parent: Logger,
    private context: LogContext
  ) {}

  debug(
    message: string,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.parent.debug(message, { ...this.context, ...context }, data)
  }

  info(
    message: string,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.parent.info(message, { ...this.context, ...context }, data)
  }

  warn(
    message: string,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.parent.warn(message, { ...this.context, ...context }, data)
  }

  error(
    message: string,
    error?: Error,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.parent.error(message, error, { ...this.context, ...context }, data)
  }

  fatal(
    message: string,
    error?: Error,
    context?: LogContext,
    data?: Record<string, any>
  ): void {
    this.parent.fatal(message, error, { ...this.context, ...context }, data)
  }

  withContext(context: LogContext): ILogger {
    return new ContextLogger(this.parent, { ...this.context, ...context })
  }

  child(additionalContext: LogContext): ILogger {
    return new ContextLogger(this.parent, {
      ...this.context,
      ...additionalContext,
    })
  }
}

// Singleton instance for global use
export const logger = Logger.getInstance()

// Factory functions for common patterns
export const createComponentLogger = (component: string): ILogger => {
  return logger.child({ component })
}

export const createFeatureLogger = (
  feature: string,
  component?: string
): ILogger => {
  return logger.child({ feature, ...(component && { component }) })
}

export const createUserLogger = (userId: string): ILogger => {
  return logger.child({ userId })
}

// Utility types for enhanced type safety
declare global {
  interface Window {
    gtag?: (...args: any[]) => void
  }
}
