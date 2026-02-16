'use client'

import { useEffect, useState } from 'react'
import { supabaseRealtime } from '@/lib/realtime'

interface PresenceUser {
  userId: string
  userName?: string
  storyId?: string
  sceneId?: string
  action?: string
  online_at: string
}

interface PresenceIndicatorProps {
  workspaceId: string
  storyId?: string
  sceneId?: string
}

export default function PresenceIndicator({ workspaceId, storyId, sceneId }: PresenceIndicatorProps) {
  const [presence, setPresence] = useState<PresenceUser[]>([])

  useEffect(() => {
    const channel = supabaseRealtime.channel(`workspace:${workspaceId}`)

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const users = Object.values(state).flat() as PresenceUser[]
        setPresence(users.filter((u) => 
          (!storyId || u.storyId === storyId) &&
          (!sceneId || u.sceneId === sceneId)
        ))
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        // Handle join
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        // Handle leave
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Track current user's presence
          // This would need user info from auth context
        }
      })

    return () => {
      channel.unsubscribe()
    }
  }, [workspaceId, storyId, sceneId])

  if (presence.length === 0) return null

  return (
    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
      <span>Active:</span>
      <div className="flex -space-x-2">
        {presence.map((user, idx) => (
          <div
            key={user.userId}
            className="w-6 h-6 rounded-full bg-blue-500 border-2 border-white dark:border-gray-800 flex items-center justify-center text-white text-xs"
            title={user.userName || user.userId}
          >
            {(user.userName || user.userId)[0].toUpperCase()}
          </div>
        ))}
      </div>
      {presence.some((u) => u.action === 'editing') && (
        <span className="text-blue-600 dark:text-blue-400">Editing...</span>
      )}
    </div>
  )
}
