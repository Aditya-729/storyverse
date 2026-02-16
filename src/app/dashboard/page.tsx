'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/client-auth'

interface UsageStats {
  totalEvents: number
  totalCost: number
  byStepType: Record<string, number>
}

interface Quota {
  quota: {
    stories: number
    scenes: number
    audioSeconds: number
  }
  current: {
    stories: number
    scenes: number
    audioSeconds: number
  }
}

export default function DashboardPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [usage, setUsage] = useState<UsageStats | null>(null)
  const [quota, setQuota] = useState<Quota | null>(null)
  const [recentStories, setRecentStories] = useState<any[]>([])

  useEffect(() => {
    checkAuth()
    fetchData()
  }, [])

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/')
      return
    }
    setUser(user)
  }

  const fetchData = async () => {
    try {
      // Fetch usage stats
      const usageRes = await fetch('/api/dashboard/usage')
      if (usageRes.ok) {
        const usageData = await usageRes.json()
        setUsage(usageData)
      }

      // Fetch quota
      const quotaRes = await fetch('/api/dashboard/quota')
      if (quotaRes.ok) {
        const quotaData = await quotaRes.json()
        setQuota(quotaData)
      }

      // Fetch recent stories
      const storiesRes = await fetch('/api/stories')
      if (storiesRes.ok) {
        const storiesData = await storiesRes.json()
        setRecentStories(storiesData.slice(0, 5))
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Dashboard</h1>
          <div className="flex gap-4">
            <Link
              href="/stories"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              All Stories
            </Link>
            <Link
              href="/settings"
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Settings
            </Link>
            <button
              onClick={async () => {
                await supabase.auth.signOut()
                router.push('/')
              }}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Quota Section */}
        {quota && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold mb-4">Usage Quota</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <h3 className="font-semibold mb-2">Stories</h3>
                <div className="text-2xl mb-2">
                  {quota.current.stories} / {quota.quota.stories}
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{
                      width: `${Math.min((quota.current.stories / quota.quota.stories) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Scenes</h3>
                <div className="text-2xl mb-2">
                  {quota.current.scenes} / {quota.quota.scenes}
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full"
                    style={{
                      width: `${Math.min((quota.current.scenes / quota.quota.scenes) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Audio (seconds)</h3>
                <div className="text-2xl mb-2">
                  {quota.current.audioSeconds} / {quota.quota.audioSeconds}
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-purple-600 h-2 rounded-full"
                    style={{
                      width: `${Math.min((quota.current.audioSeconds / quota.quota.audioSeconds) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Usage Stats */}
        {usage && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold mb-4">Usage Statistics (Last 30 Days)</h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Events</div>
                <div className="text-3xl font-bold">{usage.totalEvents}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Estimated Cost</div>
                <div className="text-3xl font-bold">${usage.totalCost.toFixed(2)}</div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">By Step Type</h3>
              <div className="space-y-2">
                {Object.entries(usage.byStepType).map(([stepType, count]) => (
                  <div key={stepType} className="flex justify-between">
                    <span>{stepType}</span>
                    <span className="font-semibold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Recent Stories */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Recent Stories</h2>
          {recentStories.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No stories yet. Create your first story!</p>
          ) : (
            <div className="space-y-4">
              {recentStories.map((story) => (
                <Link
                  key={story.id}
                  href={`/stories/${story.id}`}
                  className="block p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900"
                >
                  <h3 className="font-semibold">{story.title || story.topic}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{story.status}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
