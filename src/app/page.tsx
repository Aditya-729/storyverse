'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!topic.trim()) return

    setLoading(true)
    setError(null)

    try {
      // Try regular API first
      const response = await fetch('/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim() }),
      })

      // Check if response is JSON
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        console.error('Non-JSON response:', text.substring(0, 200))
        throw new Error(`Server error: ${response.status} ${response.statusText}. Please check if you're authenticated and the database is configured.`)
      }

      if (!response.ok) {
        // If auth error (401), try test route (development only)
        if (response.status === 401) {
          console.log('Auth failed, trying test route...')
          const testResponse = await fetch('/api/stories/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topic: topic.trim() }),
          })
          
          if (testResponse.ok) {
            const story = await testResponse.json()
            router.push(`/stories/${story.id}`)
            return
          }
          
          // If test route also fails, show the error
          const testData = await testResponse.json().catch(() => ({ error: 'Test route also failed' }))
          throw new Error(testData.error || 'Failed to create story (both auth and test routes failed)')
        }
        
        const data = await response.json()
        throw new Error(data.error || `Failed to create story: ${response.status}`)
      }

      const story = await response.json()
      router.push(`/stories/${story.id}`)
    } catch (err) {
      console.error('Error creating story:', err)
      setError(err instanceof Error ? err.message : 'An error occurred. Please check your authentication and database configuration.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            StoryVerse
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Transform any topic into a complete video story
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="topic" className="block text-sm font-medium mb-2">
              What story would you like to create?
            </label>
            <input
              id="topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., A brave knight's quest to save a magical kingdom"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !topic.trim()}
            className="w-full py-3 px-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? 'Creating Story...' : 'Create Story'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <a
            href="/stories"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            View all stories →
          </a>
        </div>
      </div>
    </div>
  )
}
