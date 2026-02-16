'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import type { ProgressEvent, ProgressEventType } from '@/lib/realtime-progress'

interface LiveLogsProps {
  storyId: string
  workspaceId?: string
}

export default function LiveLogs({ storyId, workspaceId }: LiveLogsProps) {
  const [logs, setLogs] = useState<ProgressEvent[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const logsEndRef = useRef<HTMLDivElement>(null)
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null)

  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn('Supabase credentials not configured for realtime')
      return
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    supabaseRef.current = supabase

    // Subscribe to story-specific channel
    const channel = supabase.channel(`story:${storyId}`)

    channel
      .on('broadcast', { event: 'progress' }, (payload) => {
        const event = payload.payload as ProgressEvent
        setLogs((prev) => [...prev, event].slice(-100)) // Keep last 100 logs
      })
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
      })

    // Also subscribe to workspace channel for notifications
    if (workspaceId) {
      const workspaceChannel = supabase.channel(`workspace:${workspaceId}`)
      workspaceChannel
        .on('broadcast', { event: 'notification' }, (payload) => {
          const event = payload.payload as ProgressEvent
          if (event.storyId === storyId) {
            setLogs((prev) => [...prev, event].slice(-100))
          }
        })
        .subscribe()
    }

    return () => {
      channel.unsubscribe()
      if (workspaceId) {
        supabase.channel(`workspace:${workspaceId}`).unsubscribe()
      }
    }
  }, [storyId, workspaceId])

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const getLogIcon = (type: ProgressEventType) => {
    if (type.startsWith('job.completed') || type.startsWith('step.completed')) {
      return '✅'
    }
    if (type.startsWith('job.failed') || type.startsWith('step.failed') || type.startsWith('log.error')) {
      return '❌'
    }
    if (type.startsWith('step.retry') || type.startsWith('log.warn')) {
      return '⚠️'
    }
    if (type.startsWith('step.started') || type.startsWith('job.started')) {
      return '🔄'
    }
    if (type.startsWith('step.progress')) {
      return '⏳'
    }
    return 'ℹ️'
  }

  const getLogColor = (type: ProgressEventType) => {
    if (type.startsWith('job.completed') || type.startsWith('step.completed')) {
      return 'text-green-600 dark:text-green-400'
    }
    if (type.startsWith('job.failed') || type.startsWith('step.failed') || type.startsWith('log.error')) {
      return 'text-red-600 dark:text-red-400'
    }
    if (type.startsWith('step.retry') || type.startsWith('log.warn')) {
      return 'text-yellow-600 dark:text-yellow-400'
    }
    if (type.startsWith('step.started') || type.startsWith('job.started')) {
      return 'text-blue-600 dark:text-blue-400'
    }
    return 'text-gray-600 dark:text-gray-400'
  }

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString()
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Live Backend Logs</h3>
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      <div className="bg-gray-900 dark:bg-black rounded-lg p-4 font-mono text-sm h-96 overflow-y-auto">
        {logs.length === 0 ? (
          <div className="text-gray-500 dark:text-gray-400">
            Waiting for logs... {!isConnected && '(Connecting...)'}
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              className={`mb-2 ${getLogColor(log.type)}`}
            >
              <span className="text-gray-500 dark:text-gray-400 mr-2">
                [{formatTime(log.timestamp)}]
              </span>
              <span className="mr-2">{getLogIcon(log.type)}</span>
              <span>{log.message}</span>
              {log.stepType && (
                <span className="text-gray-500 dark:text-gray-400 ml-2">
                  ({log.stepType})
                </span>
              )}
              {log.metadata?.progress !== undefined && (
                <span className="text-gray-500 dark:text-gray-400 ml-2">
                  [{Math.round(log.metadata.progress * 100)}%]
                </span>
              )}
            </div>
          ))
        )}
        <div ref={logsEndRef} />
      </div>
    </div>
  )
}
