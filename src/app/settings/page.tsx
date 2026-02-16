'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/client-auth'
import Link from 'next/link'

interface Webhook {
  id: string
  url: string
  event: string
  isActive: boolean
  createdAt: string
}

export default function SettingsPage() {
  const router = useRouter()
  const [webhooks, setWebhooks] = useState<Webhook[]>([])
  const [loading, setLoading] = useState(true)
  const [newWebhook, setNewWebhook] = useState({ url: '', event: 'story.completed' as const })

  useEffect(() => {
    checkAuth()
    fetchWebhooks()
  }, [])

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/')
      return
    }
  }

  const fetchWebhooks = async () => {
    try {
      const response = await fetch('/api/webhooks')
      if (response.ok) {
        const data = await response.json()
        setWebhooks(data)
      }
    } catch (error) {
      console.error('Error fetching webhooks:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWebhook),
      })

      if (response.ok) {
        setNewWebhook({ url: '', event: 'story.completed' })
        fetchWebhooks()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to create webhook')
      }
    } catch (error) {
      console.error('Error creating webhook:', error)
      alert('Failed to create webhook')
    }
  }

  const handleDeleteWebhook = async (id: string) => {
    if (!confirm('Are you sure you want to delete this webhook?')) return

    try {
      const response = await fetch(`/api/webhooks/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchWebhooks()
      }
    } catch (error) {
      console.error('Error deleting webhook:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Settings</h1>
          <Link
            href="/dashboard"
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* Webhooks Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold mb-4">Webhooks</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Receive notifications when your stories are completed or fail.
          </p>

          <form onSubmit={handleCreateWebhook} className="mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="url"
                placeholder="Webhook URL"
                value={newWebhook.url}
                onChange={(e) => setNewWebhook({ ...newWebhook, url: e.target.value })}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
                required
              />
              <select
                value={newWebhook.event}
                onChange={(e) => setNewWebhook({ ...newWebhook, event: e.target.value as any })}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
              >
                <option value="story.completed">Story Completed</option>
                <option value="story.failed">Story Failed</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Webhook
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {webhooks.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-400">No webhooks configured</p>
            ) : (
              webhooks.map((webhook) => (
                <div
                  key={webhook.id}
                  className="flex justify-between items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <div>
                    <div className="font-semibold">{webhook.url}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Event: {webhook.event} • {webhook.isActive ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteWebhook(webhook.id)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* API Keys Section (Placeholder) */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">API Keys</h2>
          <p className="text-gray-600 dark:text-gray-400">
            API key management coming soon. For now, contact support to get API access.
          </p>
        </div>
      </div>
    </div>
  )
}
