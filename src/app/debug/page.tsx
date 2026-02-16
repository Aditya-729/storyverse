'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function DebugPage() {
  const [stories, setStories] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const fetchAllStories = async () => {
    setLoading(true)
    try {
      // Try to get all stories via test route
      const response = await fetch('/api/stories/test')
      if (response.ok) {
        const data = await response.json()
        setStories(Array.isArray(data) ? data : [data])
      } else {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Failed to fetch stories:', error)
      }
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Debug Page</h1>
        
        <div className="space-y-4 mb-6">
          <button
            onClick={fetchAllStories}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Fetch All Stories (Test Route)'}
          </button>
          
          <Link
            href="/"
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 inline-block"
          >
            ← Create New Story
          </Link>
        </div>

        {stories.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Found {stories.length} stories:</h2>
            {stories.map((story) => (
              <div key={story.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold">{story.title || story.topic}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">ID: {story.id}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Status: {story.status}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Created: {new Date(story.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Link
                    href={`/stories/${story.id}`}
                    className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                  >
                    View →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 p-4 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
          <h3 className="font-semibold mb-2">Debug Instructions:</h3>
          <ol className="list-decimal list-inside space-y-1 text-sm">
            <li>Click "Fetch All Stories" to see all stories in the database</li>
            <li>Click "View" on any story to see if it loads</li>
            <li>Check browser console (F12) for any errors</li>
            <li>Check terminal where `npm run dev` is running for backend logs</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
