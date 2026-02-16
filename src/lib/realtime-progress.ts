// Real-time progress emitter using Supabase Realtime
import { createClient } from '@supabase/supabase-js'
import { getEnv } from './env'

const env = getEnv()

// Create Supabase client for realtime
const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
})

export type ProgressEventType =
  | 'job.started'
  | 'job.completed'
  | 'job.failed'
  | 'step.started'
  | 'step.progress'
  | 'step.completed'
  | 'step.failed'
  | 'step.retry'
  | 'log.info'
  | 'log.warn'
  | 'log.error'

export interface ProgressEvent {
  type: ProgressEventType
  storyId: string
  workflowJobId?: string
  stepType?: string
  sceneId?: string
  message: string
  metadata?: Record<string, any>
  timestamp: string
}

/**
 * Emit a progress event to realtime channel
 */
export async function emitProgress(event: Omit<ProgressEvent, 'timestamp'>): Promise<void> {
  if (process.env.ENABLE_REALTIME !== 'true') {
    // Realtime disabled, just log
    console.log(`[Progress] ${event.type}: ${event.message}`)
    return
  }

  const fullEvent: ProgressEvent = {
    ...event,
    timestamp: new Date().toISOString(),
  }

  try {
    // Broadcast to story-specific channel
    const channel = supabase.channel(`story:${event.storyId}`, {
      config: {
        broadcast: { self: true },
      },
    })
    
    // Subscribe first, then send
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'progress',
          payload: fullEvent,
        })
      }
    })

    // Also broadcast to workspace channel for notifications
    if (event.metadata?.workspaceId) {
      const workspaceChannel = supabase.channel(`workspace:${event.metadata.workspaceId}`, {
        config: {
          broadcast: { self: true },
        },
      })
      workspaceChannel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          workspaceChannel.send({
            type: 'broadcast',
            event: 'notification',
            payload: {
              ...fullEvent,
              notification: true,
            },
          })
        }
      })
    }
  } catch (error) {
    // Fail silently - don't break workflow if realtime fails
    console.warn('Failed to emit progress event:', error)
  }
}

/**
 * Helper functions for common events
 */
export const ProgressEmitter = {
  jobStarted: (storyId: string, workflowJobId: string, metadata?: Record<string, any>) =>
    emitProgress({
      type: 'job.started',
      storyId,
      workflowJobId,
      message: 'Workflow job started',
      metadata,
    }),

  jobCompleted: (storyId: string, workflowJobId: string, metadata?: Record<string, any>) =>
    emitProgress({
      type: 'job.completed',
      storyId,
      workflowJobId,
      message: 'Workflow job completed successfully',
      metadata,
    }),

  jobFailed: (storyId: string, workflowJobId: string, error: string, metadata?: Record<string, any>) =>
    emitProgress({
      type: 'job.failed',
      storyId,
      workflowJobId,
      message: `Workflow job failed: ${error}`,
      metadata: { ...metadata, error },
    }),

  stepStarted: (storyId: string, workflowJobId: string, stepType: string, sceneId?: string, metadata?: Record<string, any>) =>
    emitProgress({
      type: 'step.started',
      storyId,
      workflowJobId,
      stepType,
      sceneId,
      message: `Starting ${stepType}${sceneId ? ` for scene ${sceneId}` : ''}`,
      metadata,
    }),

  stepProgress: (storyId: string, workflowJobId: string, stepType: string, message: string, progress?: number, sceneId?: string) =>
    emitProgress({
      type: 'step.progress',
      storyId,
      workflowJobId,
      stepType,
      sceneId,
      message,
      metadata: { progress },
    }),

  stepCompleted: (storyId: string, workflowJobId: string, stepType: string, sceneId?: string, metadata?: Record<string, any>) =>
    emitProgress({
      type: 'step.completed',
      storyId,
      workflowJobId,
      stepType,
      sceneId,
      message: `Completed ${stepType}${sceneId ? ` for scene ${sceneId}` : ''}`,
      metadata,
    }),

  stepFailed: (storyId: string, workflowJobId: string, stepType: string, error: string, sceneId?: string) =>
    emitProgress({
      type: 'step.failed',
      storyId,
      workflowJobId,
      stepType,
      sceneId,
      message: `Failed ${stepType}: ${error}`,
      metadata: { error },
    }),

  stepRetry: (storyId: string, workflowJobId: string, stepType: string, attempt: number, error: string, sceneId?: string) =>
    emitProgress({
      type: 'step.retry',
      storyId,
      workflowJobId,
      stepType,
      sceneId,
      message: `Retrying ${stepType} (attempt ${attempt}): ${error}`,
      metadata: { attempt, error },
    }),

  log: (storyId: string, level: 'info' | 'warn' | 'error', message: string, metadata?: Record<string, any>) =>
    emitProgress({
      type: `log.${level}` as ProgressEventType,
      storyId,
      message,
      metadata,
    }),
}
