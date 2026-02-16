'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import LiveLogs from '@/components/LiveLogs'
import ToastNotifications from '@/components/ToastNotifications'

interface Scene {
  id: string
  order: number
  narration: string | null
  visualPrompt: string | null
  durationSeconds: number
  status: string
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
  status: string
  finalVideoUrl: string | null
  workspaceId: string
  createdAt: string
  progress: {
    totalScenes: number
    completedScenes: number
    percentage: number
  }
  scenes: Scene[]
}

export default function StoryDetailPage() {
  const params = useParams()
  const storyId = params.id as string
  const [story, setStory] = useState<Story | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStory()
    // Poll for updates every 1 second if not completed (real-time updates)
    const interval = setInterval(() => {
      // Always poll if story exists and is not completed/failed
      // This ensures we see scenes, images, audio, videos as they're created
      if (story && story.status !== 'COMPLETED' && story.status !== 'FAILED') {
        fetchStory()
      } else if (!story) {
        // If story doesn't exist yet, keep polling (might be creating)
        fetchStory()
      }
    }, 1000) // Poll every 1 second for real-time feel

    return () => clearInterval(interval)
  }, [storyId]) // Remove story?.status dependency to keep polling active

  const fetchStory = async () => {
    try {
      // Try main API first
      let response = await fetch(`/api/stories/${storyId}`)
      
      // In development, if main API fails for any reason, try test route
      if (!response.ok && process.env.NODE_ENV === 'development') {
        console.log(`Main API returned ${response.status}, trying test route...`)
        const testResponse = await fetch(`/api/stories/${storyId}/test`)
        if (testResponse.ok) {
          const data = await testResponse.json()
          setStory(data)
          setLoading(false)
          return
        }
        // If test route also fails, log both errors
        const testError = await testResponse.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Both main API and test route failed:', {
          main: response.status,
          test: testResponse.status,
          testError
        })
      } else if (response.ok) {
        const data = await response.json()
        setStory(data)
        setLoading(false)
        return
      }
      
      // If we get here, both routes failed or we're in production
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      console.error('Failed to fetch story:', response.status, errorData)
      setStory(null)
    } catch (error) {
      console.error('Error fetching story:', error)
      // In development, try test route as last resort
      if (process.env.NODE_ENV === 'development') {
        try {
          console.log('Trying test route as fallback...')
          const testResponse = await fetch(`/api/stories/${storyId}/test`)
          const testData = await testResponse.json().catch(() => ({ error: 'Failed to parse test response' }))
          
          if (testResponse.ok) {
            console.log('✅ Test route succeeded!', testData)
            setStory(testData)
            setLoading(false)
            return
          } else {
            console.error('❌ Test route failed:', testResponse.status, testData)
            // Show debug info in console
            console.error('Debug info:', {
              storyId,
              testResponseStatus: testResponse.status,
              testResponseData: testData
            })
          }
        } catch (testError) {
          console.error('Test route exception:', testError)
        }
      }
      setStory(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading && !story) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl mb-4">Loading story...</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Story ID: {storyId}
          </div>
          <div className="mt-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!story) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-2xl">
          <div className="text-2xl font-bold mb-4 text-red-600 dark:text-red-400">Story not found</div>
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Story ID: {storyId}
          </div>
          <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg mb-4 text-left">
            <p className="text-sm mb-2"><strong>Debugging steps:</strong></p>
            <ol className="text-sm list-decimal list-inside space-y-1">
              <li>Check if story exists: <a href={`/api/stories/${storyId}/debug`} target="_blank" className="text-blue-600 dark:text-blue-400 underline">/api/stories/{storyId}/debug</a></li>
              <li>Check browser console (F12) for API errors</li>
              <li>Check terminal where `npm run dev` is running for backend errors</li>
              <li>Try creating a new story</li>
            </ol>
          </div>
          <div className="space-x-4">
            <Link
              href="/"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-block"
            >
              ← Create New Story
            </Link>
            <Link
              href="/stories"
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 inline-block"
            >
              View All Stories →
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <ToastNotifications storyId={storyId} workspaceId={story?.workspaceId} />
      <div className="max-w-6xl mx-auto">
        <Link
          href="/stories"
          className="text-blue-600 dark:text-blue-400 hover:underline mb-4 inline-block"
        >
          ← Back to Stories
        </Link>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 mb-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-4xl font-bold mb-2">
                {story.title || story.topic}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">{story.topic}</p>
            </div>
            <span
              className={`px-3 py-1 rounded text-sm font-medium ${
                story.status === 'COMPLETED'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                  : story.status === 'FAILED'
                  ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
              }`}
            >
              {story.status}
            </span>
          </div>

          <div className="mb-6">
            <div className="flex justify-between text-sm mb-2">
              <span>Progress</span>
              <span>
                {story.progress.completedScenes} / {story.progress.totalScenes} scenes
                ({Math.round(story.progress.percentage)}%)
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all"
                style={{ width: `${story.progress.percentage}%` }}
              />
            </div>
          </div>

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

        {/* Live Backend Logs */}
        {story.status !== 'COMPLETED' && story.status !== 'FAILED' && (
          <div className="mb-8">
            <LiveLogs storyId={storyId} workspaceId={story.workspaceId} />
          </div>
        )}

        <div className="space-y-6">
          <h2 className="text-2xl font-bold">Scenes</h2>
          {story.scenes.map((scene) => {
            const imageAsset = scene.assets.find((a) => a.type === 'IMAGE')
            const audioAsset = scene.assets.find((a) => a.type === 'AUDIO')
            const videoAsset = scene.assets.find((a) => a.type === 'SCENE_VIDEO')

            return (
                    <div
                      key={scene.id}
                      className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border-2 border-transparent hover:border-blue-200 dark:hover:border-blue-800 transition-all"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <h3 className="text-xl font-semibold">Scene {scene.order}</h3>
                          {scene.status !== 'VIDEO_DONE' && scene.status !== 'FAILED' && (
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <div className="animate-pulse w-2 h-2 bg-blue-500 rounded-full"></div>
                              <span>Generating...</span>
                            </div>
                          )}
                        </div>
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            scene.status === 'VIDEO_DONE'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : scene.status === 'FAILED'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : scene.status === 'PENDING'
                              ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                          }`}
                        >
                          {scene.status === 'PENDING' ? 'Queued' : 
                           scene.status === 'IMAGE_DONE' ? 'Image Ready' :
                           scene.status === 'AUDIO_DONE' ? 'Audio Ready' :
                           scene.status}
                        </span>
                      </div>

                {/* Show narration and visual prompt even if assets aren't ready */}
                {scene.narration && (
                  <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <h4 className="font-medium mb-1 text-sm text-gray-700 dark:text-gray-300">Narration:</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{scene.narration}</p>
                  </div>
                )}

                {scene.visualPrompt && (
                  <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <h4 className="font-medium mb-1 text-sm text-gray-700 dark:text-gray-300">Visual Description:</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 italic">{scene.visualPrompt}</p>
                  </div>
                )}

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {imageAsset && imageAsset.publicUrl ? (
                          <div>
                            <h4 className="font-medium mb-2">Image</h4>
                            <img
                              src={imageAsset.publicUrl}
                              alt={`Scene ${scene.order}`}
                              className="w-full rounded-lg"
                            />
                          </div>
                        ) : (
                          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 flex items-center justify-center">
                            <div className="text-center">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                              <p className="text-xs text-gray-500">Generating image...</p>
                            </div>
                          </div>
                        )}

                        {audioAsset && audioAsset.publicUrl ? (
                          <div>
                            <h4 className="font-medium mb-2">Audio</h4>
                            <audio src={audioAsset.publicUrl} controls className="w-full" />
                          </div>
                        ) : (
                          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 flex items-center justify-center">
                            <div className="text-center">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                              <p className="text-xs text-gray-500">Generating audio...</p>
                            </div>
                          </div>
                        )}

                        {videoAsset && videoAsset.publicUrl ? (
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
                        ) : (
                          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 flex items-center justify-center">
                            <div className="text-center">
                              {imageAsset && audioAsset ? (
                                <>
                                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                                  <p className="text-xs text-gray-500">Creating video...</p>
                                </>
                              ) : (
                                <p className="text-xs text-gray-500">Waiting for image & audio...</p>
                              )}
                            </div>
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
