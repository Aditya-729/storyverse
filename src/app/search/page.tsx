'use client'

import { useState } from 'react'
import Link from 'next/link'

interface SearchResult {
  storyId: string
  sceneId?: string
  assetId: string
  similarity: number
  story?: {
    id: string
    title: string
    topic: string
  }
}

export default function SearchPage() {
  const [searchType, setSearchType] = useState<'text' | 'image' | 'audio'>('text')
  const [query, setQuery] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)

  const handleTextSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return

    setLoading(true)
    try {
      const response = await fetch('/api/search/by-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), limit: 20 }),
      })

      if (response.ok) {
        const data = await response.json()
        setResults(data.results || [])
      } else {
        const error = await response.json()
        alert(error.error || 'Search failed')
      }
    } catch (error) {
      console.error('Search error:', error)
      alert('Search failed')
    } finally {
      setLoading(false)
    }
  }

  const handleImageSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!imageFile) return

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('image', imageFile)

      const response = await fetch('/api/search/by-image', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setResults(data.results || [])
      } else {
        const error = await response.json()
        alert(error.error || 'Search failed')
      }
    } catch (error) {
      console.error('Search error:', error)
      alert('Search failed')
    } finally {
      setLoading(false)
    }
  }

  const handleAudioSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!audioFile) return

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('audio', audioFile)

      const response = await fetch('/api/search/by-audio', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setResults(data.results || [])
      } else {
        const error = await response.json()
        alert(error.error || 'Search failed')
      }
    } catch (error) {
      console.error('Search error:', error)
      alert('Search failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Multimodal Search</h1>
          <Link
            href="/dashboard"
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Dashboard
          </Link>
        </div>

        {/* Search Type Selector */}
        <div className="mb-6 flex gap-4">
          <button
            onClick={() => setSearchType('text')}
            className={`px-4 py-2 rounded-lg ${
              searchType === 'text'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700'
            }`}
          >
            Text Search
          </button>
          <button
            onClick={() => setSearchType('image')}
            className={`px-4 py-2 rounded-lg ${
              searchType === 'image'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700'
            }`}
          >
            Image Search
          </button>
          <button
            onClick={() => setSearchType('audio')}
            className={`px-4 py-2 rounded-lg ${
              searchType === 'audio'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700'
            }`}
          >
            Audio Search
          </button>
        </div>

        {/* Search Forms */}
        {searchType === 'text' && (
          <form onSubmit={handleTextSearch} className="mb-8">
            <div className="flex gap-4">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter search query..."
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Searching...' : 'Search'}
              </button>
            </div>
          </form>
        )}

        {searchType === 'image' && (
          <form onSubmit={handleImageSearch} className="mb-8">
            <div className="space-y-4">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="w-full"
                disabled={loading}
              />
              {imageFile && (
                <div>
                  <img
                    src={URL.createObjectURL(imageFile)}
                    alt="Preview"
                    className="max-w-md rounded-lg"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loading || !imageFile}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Searching...' : 'Search'}
              </button>
            </div>
          </form>
        )}

        {searchType === 'audio' && (
          <form onSubmit={handleAudioSearch} className="mb-8">
            <div className="space-y-4">
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                className="w-full"
                disabled={loading}
              />
              {audioFile && (
                <div>
                  <audio src={URL.createObjectURL(audioFile)} controls />
                </div>
              )}
              <button
                type="submit"
                disabled={loading || !audioFile}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Searching...' : 'Search'}
              </button>
            </div>
          </form>
        )}

        {/* Results */}
        {results.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Results ({results.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.map((result, idx) => (
                <Link
                  key={idx}
                  href={`/stories/${result.storyId}${result.sceneId ? `#scene-${result.sceneId}` : ''}`}
                  className="block p-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
                >
                  <div className="mb-2">
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Similarity: {(result.similarity * 100).toFixed(1)}%
                    </div>
                    {result.story && (
                      <div>
                        <h3 className="font-semibold">{result.story.title || result.story.topic}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {result.story.topic}
                        </p>
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {results.length === 0 && !loading && (
          <div className="text-center py-12 text-gray-600 dark:text-gray-400">
            No results yet. Try a search!
          </div>
        )}
      </div>
    </div>
  )
}
