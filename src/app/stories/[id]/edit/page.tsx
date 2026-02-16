'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

interface Scene {
  id: string
  order: number
  narration: string | null
  visualPrompt: string | null
  durationSeconds: number
  status: string
}

export default function EditStoryPage() {
  const params = useParams()
  const router = useRouter()
  const storyId = params.id as string
  const [scenes, setScenes] = useState<Scene[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchStory()
  }, [storyId])

  const fetchStory = async () => {
    try {
      const response = await fetch(`/api/stories/${storyId}`)
      if (response.ok) {
        const data = await response.json()
        setScenes(data.scenes || [])
      }
    } catch (error) {
      console.error('Error fetching story:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSceneUpdate = (sceneId: string, updates: Partial<Scene>) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, ...updates } : s))
    )
  }

  const handleSave = async (sceneId: string) => {
    const scene = scenes.find((s) => s.id === sceneId)
    if (!scene) return

    setSaving(true)
    try {
      const response = await fetch(`/api/scenes/${sceneId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          narration: scene.narration,
          visualPrompt: scene.visualPrompt,
          durationSeconds: scene.durationSeconds,
        }),
      })

      if (response.ok) {
        alert('Scene updated! You can now regenerate affected assets.')
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to update scene')
      }
    } catch (error) {
      console.error('Error updating scene:', error)
      alert('Failed to update scene')
    } finally {
      setSaving(false)
    }
  }

  const handleRegenerate = async (sceneId: string, steps: string[]) => {
    try {
      const response = await fetch(`/api/scenes/${sceneId}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steps }),
      })

      if (response.ok) {
        alert('Regeneration queued! Check back in a few moments.')
        router.push(`/stories/${storyId}`)
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to queue regeneration')
      }
    } catch (error) {
      console.error('Error regenerating scene:', error)
      alert('Failed to queue regeneration')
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
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Edit Storyboard</h1>
          <Link
            href={`/stories/${storyId}`}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Back to Story
          </Link>
        </div>

        <div className="space-y-6">
          {scenes.map((scene) => (
            <div
              key={scene.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-semibold mb-4">Scene {scene.order}</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Narration</label>
                  <textarea
                    value={scene.narration || ''}
                    onChange={(e) => handleSceneUpdate(scene.id, { narration: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Visual Prompt</label>
                  <textarea
                    value={scene.visualPrompt || ''}
                    onChange={(e) => handleSceneUpdate(scene.id, { visualPrompt: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Duration (seconds)</label>
                  <input
                    type="number"
                    min="3"
                    max="30"
                    value={scene.durationSeconds}
                    onChange={(e) =>
                      handleSceneUpdate(scene.id, { durationSeconds: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => handleSave(scene.id)}
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRegenerate(scene.id, ['IMAGE'])}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Regenerate Image
                    </button>
                    <button
                      onClick={() => handleRegenerate(scene.id, ['AUDIO'])}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                      Regenerate Audio
                    </button>
                    <button
                      onClick={() => handleRegenerate(scene.id, ['VIDEO'])}
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                    >
                      Regenerate Video
                    </button>
                    <button
                      onClick={() => handleRegenerate(scene.id, ['IMAGE', 'AUDIO', 'VIDEO'])}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Regenerate All
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
