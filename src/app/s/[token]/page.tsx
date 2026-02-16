'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

interface Scene {
  id: string
  order: number
  narration: string | null
  visualPrompt: string | null
  durationSeconds: number
  assets: Array<{
    id: string
    type: string
    publicUrl: string | null
  }>
}

interface Story {
  id: string
  topic: string
  title: string | null
  fullStoryText: string | null
  finalVideoUrl: string | null
  scenes: Scene[]
}

export default function PublicSharePage() {
  const params = useParams()
  const token = params.token as string
  const [story, setStory] = useState<Story | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStory()
  }, [token])

  const fetchStory = async () => {
    try {
      const response = await fetch(`/api/public/stories/${token}`)
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Story not found')
      }
      const data = await response.json()
      setStory(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load story')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading story...</div>
      </div>
    )
  }

  if (error || !story) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Story Not Found</h1>
          <p className="text-gray-600 dark:text-gray-400">{error || 'This story may have been deleted or the link is invalid.'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 mb-8">
          <h1 className="text-4xl font-bold mb-2">{story.title || story.topic}</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">{story.topic}</p>

          {story.fullStoryText && (
            <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
              <h2 className="font-semibold mb-2">Full Story</h2>
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {story.fullStoryText}
              </p>
            </div>
          )}

          {story.finalVideoUrl && (
            <div className="mb-6">
              <h2 className="font-semibold mb-2">Final Video</h2>
              <video
                src={story.finalVideoUrl}
                controls
                className="w-full rounded-lg"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-bold">Scenes</h2>
          {story.scenes.map((scene) => {
            const imageAsset = scene.assets.find((a) => a.type === 'IMAGE')
            const audioAsset = scene.assets.find((a) => a.type === 'AUDIO')
            const videoAsset = scene.assets.find((a) => a.type === 'SCENE_VIDEO')

            return (
              <div
                key={scene.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6"
              >
                <h3 className="text-xl font-semibold mb-4">Scene {scene.order}</h3>

                {scene.narration && (
                  <div className="mb-4">
                    <h4 className="font-medium mb-1">Narration</h4>
                    <p className="text-gray-700 dark:text-gray-300">{scene.narration}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {imageAsset && imageAsset.publicUrl && (
                    <div>
                      <h4 className="font-medium mb-2">Image</h4>
                      <img
                        src={imageAsset.publicUrl}
                        alt={`Scene ${scene.order}`}
                        className="w-full rounded-lg"
                      />
                    </div>
                  )}

                  {audioAsset && audioAsset.publicUrl && (
                    <div>
                      <h4 className="font-medium mb-2">Audio</h4>
                      <audio src={audioAsset.publicUrl} controls className="w-full" />
                    </div>
                  )}

                  {videoAsset && videoAsset.publicUrl && (
                    <div>
                      <h4 className="font-medium mb-2">Video</h4>
                      <video
                        src={videoAsset.publicUrl}
                        controls
                        className="w-full rounded-lg"
                      >
                        Your browser does not support the video tag.
                      </video>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
