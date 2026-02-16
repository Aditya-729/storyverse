import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables for realtime')
}

export const supabaseRealtime = createClient(supabaseUrl, supabaseAnonKey)

export type RealtimeEvent = 
  | 'scene_editing_start'
  | 'scene_editing_end'
  | 'approval_state_change'
  | 'presence_update'

export interface RealtimeMessage {
  event: RealtimeEvent
  userId: string
  userName?: string
  workspaceId: string
  storyId?: string
  sceneId?: string
  data?: Record<string, any>
  timestamp: string
}

export function subscribeToWorkspace(
  workspaceId: string,
  callback: (message: RealtimeMessage) => void
) {
  const channel = supabaseRealtime.channel(`workspace:${workspaceId}`)
  
  channel
    .on('broadcast', { event: '*' }, (payload) => {
      callback(payload.payload as RealtimeMessage)
    })
    .subscribe()

  return () => {
    channel.unsubscribe()
  }
}

export function broadcastToWorkspace(
  workspaceId: string,
  message: Omit<RealtimeMessage, 'timestamp'>
) {
  const channel = supabaseRealtime.channel(`workspace:${workspaceId}`)
  
  channel.send({
    type: 'broadcast',
    event: message.event,
    payload: {
      ...message,
      timestamp: new Date().toISOString(),
    },
  })
}

export function trackPresence(
  workspaceId: string,
  userId: string,
  presence: {
    storyId?: string
    sceneId?: string
    action?: string
  }
) {
  const channel = supabaseRealtime.channel(`workspace:${workspaceId}`)
  
  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState()
      // Handle presence sync
    })
    .on('presence', { event: 'join' }, ({ key, newPresences }) => {
      // Handle user join
    })
    .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
      // Handle user leave
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          userId,
          ...presence,
          online_at: new Date().toISOString(),
        })
      }
    })

  return () => {
    channel.untrack()
    channel.unsubscribe()
  }
}
