export enum ErrorType {
  // Retryable errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  RATE_LIMIT = 'RATE_LIMIT',
  TEMPORARY_SERVICE_ERROR = 'TEMPORARY_SERVICE_ERROR',
  
  // Fatal errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  INVALID_STATE = 'INVALID_STATE',
  PERMANENT_SERVICE_ERROR = 'PERMANENT_SERVICE_ERROR',
}

export interface AppError extends Error {
  type: ErrorType
  retryable: boolean
  statusCode: number
  metadata?: Record<string, any>
}

export class StoryVerseError extends Error implements AppError {
  type: ErrorType
  retryable: boolean
  statusCode: number
  metadata?: Record<string, any>

  constructor(
    message: string,
    type: ErrorType,
    statusCode: number = 500,
    metadata?: Record<string, any>
  ) {
    super(message)
    this.name = 'StoryVerseError'
    this.type = type
    this.statusCode = statusCode
    this.metadata = metadata
    
    // Determine if retryable
    this.retryable = [
      ErrorType.NETWORK_ERROR,
      ErrorType.TIMEOUT,
      ErrorType.RATE_LIMIT,
      ErrorType.TEMPORARY_SERVICE_ERROR,
    ].includes(type)
  }
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof StoryVerseError) {
    return error.retryable
  }
  
  // Check common retryable error patterns
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    return (
      message.includes('network') ||
      message.includes('timeout') ||
      message.includes('rate limit') ||
      message.includes('temporary')
    )
  }
  
  return false
}

export function classifyError(error: unknown): { type: ErrorType; retryable: boolean } {
  if (error instanceof StoryVerseError) {
    return { type: error.type, retryable: error.retryable }
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    
    if (message.includes('network') || message.includes('fetch')) {
      return { type: ErrorType.NETWORK_ERROR, retryable: true }
    }
    if (message.includes('timeout')) {
      return { type: ErrorType.TIMEOUT, retryable: true }
    }
    if (message.includes('rate limit') || message.includes('quota')) {
      return { type: ErrorType.RATE_LIMIT, retryable: true }
    }
    if (message.includes('unauthorized') || message.includes('auth')) {
      return { type: ErrorType.AUTHENTICATION_ERROR, retryable: false }
    }
    if (message.includes('forbidden') || message.includes('permission')) {
      return { type: ErrorType.AUTHORIZATION_ERROR, retryable: false }
    }
    if (message.includes('not found')) {
      return { type: ErrorType.NOT_FOUND, retryable: false }
    }
  }

  return { type: ErrorType.PERMANENT_SERVICE_ERROR, retryable: false }
}
