'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import type { ProgressEvent } from '@/lib/realtime-progress'

interface Toast {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
  timestamp: Date
}

interface ToastNotificationsProps {
  storyId: string
  workspaceId?: string
}

export default function ToastNotifications({ storyId, workspaceId }: ToastNotificationsProps) {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Subscribe to workspace notifications
    const channel = workspaceId
      ? supabase.channel(`workspace:${workspaceId}`)
      : supabase.channel(`story:${storyId}`)

    channel
      .on('broadcast', { event: 'notification' }, (payload) => {
        const event = payload.payload as ProgressEvent & { notification?: boolean }
        
        // Only show notifications for important events
        if (!event.notification) return

        const toastType = 
          event.type.includes('completed') ? 'success' :
          event.type.includes('failed') ? 'error' :
          event.type.includes('retry') ? 'warning' :
          'info'

        const toast: Toast = {
          id: `${Date.now()}-${Math.random()}`,
          type: toastType,
          message: event.message,
          timestamp: new Date(event.timestamp),
        }

        setToasts((prev) => [...prev, toast].slice(-5)) // Keep last 5 toasts

        // Auto-remove toast after 5 seconds
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== toast.id))
        }, 5000)
      })
      .subscribe()

    return () => {
      channel.unsubscribe()
    }
  }, [storyId, workspaceId])

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  const getToastStyles = (type: Toast['type']) => {
    switch (type) {
      case 'success':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200'
      case 'error':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
      case 'warning':
        return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200'
      default:
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200'
    }
  }

  const getToastIcon = (type: Toast['type']) => {
    switch (type) {
      case 'success':
        return '✅'
      case 'error':
        return '❌'
      case 'warning':
        return '⚠️'
      default:
        return 'ℹ️'
    }
  }

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`${getToastStyles(toast.type)} border rounded-lg p-4 shadow-lg min-w-[300px] max-w-md flex items-start gap-3 animate-in slide-in-from-right`}
        >
          <span className="text-xl">{getToastIcon(toast.type)}</span>
          <div className="flex-1">
            <p className="font-medium text-sm">{toast.message}</p>
            <p className="text-xs opacity-70 mt-1">
              {toast.timestamp.toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  )
}
