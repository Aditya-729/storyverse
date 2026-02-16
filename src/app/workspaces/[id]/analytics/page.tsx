'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface Analytics {
  period: {
    days: number
    since: string
    until: string
  }
  stories: {
    total: number
    perDay: Record<string, number>
  }
  video: {
    totalMinutes: number
    averageMinutesPerStory: number
  }
  quality: {
    averageScore: number
    reviewedStories: number
    totalStories: number
  }
  approvals: {
    averageDelayMinutes: number
    totalApprovals: number
  }
  regenerations: {
    total: number
    averagePerStory: number
  }
}

export default function AnalyticsPage() {
  const params = useParams()
  const workspaceId = params.id as string
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(30)

  useEffect(() => {
    fetchAnalytics()
  }, [workspaceId, days])

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/analytics?days=${days}`)
      if (response.ok) {
        const data = await response.json()
        setAnalytics(data)
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading analytics...</div>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">No analytics data</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Analytics</h1>
          <div className="flex gap-4">
            <select
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <Link
              href={`/workspaces/${workspaceId}`}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Back to Workspace
            </Link>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h3 className="text-sm text-gray-600 dark:text-gray-400 mb-2">Stories Generated</h3>
            <div className="text-3xl font-bold">{analytics.stories.total}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {Object.keys(analytics.stories.perDay).length} days active
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h3 className="text-sm text-gray-600 dark:text-gray-400 mb-2">Video Minutes</h3>
            <div className="text-3xl font-bold">{analytics.video.totalMinutes.toFixed(1)}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Avg: {analytics.video.averageMinutesPerStory.toFixed(1)} min/story
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h3 className="text-sm text-gray-600 dark:text-gray-400 mb-2">Average Quality Score</h3>
            <div className="text-3xl font-bold">{analytics.quality.averageScore.toFixed(1)}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {analytics.quality.reviewedStories} / {analytics.quality.totalStories} reviewed
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h3 className="text-sm text-gray-600 dark:text-gray-400 mb-2">Avg Approval Delay</h3>
            <div className="text-3xl font-bold">{analytics.approvals.averageDelayMinutes.toFixed(1)}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">minutes</div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h3 className="text-sm text-gray-600 dark:text-gray-400 mb-2">Total Regenerations</h3>
            <div className="text-3xl font-bold">{analytics.regenerations.total}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Avg: {analytics.regenerations.averagePerStory.toFixed(1)} per story
            </div>
          </div>
        </div>

        {/* Stories per Day Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold mb-4">Stories Generated Per Day</h2>
          <div className="space-y-2">
            {Object.entries(analytics.stories.perDay)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([day, count]) => (
                <div key={day} className="flex items-center gap-4">
                  <div className="w-24 text-sm text-gray-600 dark:text-gray-400">
                    {new Date(day).toLocaleDateString()}
                  </div>
                  <div className="flex-1">
                    <div className="bg-blue-600 h-6 rounded" style={{ width: `${(count / Math.max(...Object.values(analytics.stories.perDay))) * 100}%` }}>
                      <span className="text-white text-xs px-2">{count}</span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
