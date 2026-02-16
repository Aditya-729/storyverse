export interface LogContext {
  traceId?: string
  userId?: string
  storyId?: string
  sceneId?: string
  stepType?: string
  [key: string]: any
}

export function log(level: 'info' | 'warn' | 'error', message: string, context?: LogContext) {
  const timestamp = new Date().toISOString()
  const logEntry = {
    timestamp,
    level,
    message,
    ...context,
  }

  // In production, send to logging service (Datadog, Logtail, etc.)
  if (process.env.NODE_ENV === 'production') {
    // TODO: Send to logging service
    console.log(JSON.stringify(logEntry))
  } else {
    console.log(`[${level.toUpperCase()}] ${message}`, context || '')
  }
}

export function logJobStart(traceId: string, storyId: string, userId: string) {
  log('info', 'Workflow job started', { traceId, storyId, userId })
}

export function logStepStart(traceId: string, stepType: string, sceneId?: string) {
  log('info', 'Workflow step started', { traceId, stepType, sceneId })
}

export function logStepComplete(traceId: string, stepType: string, sceneId?: string) {
  log('info', 'Workflow step completed', { traceId, stepType, sceneId })
}

export function logStepRetry(traceId: string, stepType: string, attempt: number, error: string) {
  log('warn', 'Workflow step retry', { traceId, stepType, attempt, error })
}

export function logStepFailure(traceId: string, stepType: string, error: string) {
  log('error', 'Workflow step failed', { traceId, stepType, error })
}

export function logJobResume(traceId: string, storyId: string) {
  log('info', 'Workflow job resumed', { traceId, storyId })
}

export function logJobComplete(traceId: string, storyId: string) {
  log('info', 'Workflow job completed', { traceId, storyId })
}

export function logJobFailure(traceId: string, storyId: string, error: string) {
  log('error', 'Workflow job failed', { traceId, storyId, error })
}
