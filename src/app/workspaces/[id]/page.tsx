'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface Workspace {
  id: string
  name: string
  owner: {
    id: string
    email: string
    name: string | null
  }
  members: Array<{
    id: string
    role: string
    user: {
      id: string
      email: string
      name: string | null
    }
  }>
  stories: Array<{
    id: string
    topic: string
    title: string | null
    status: string
    createdAt: string
  }>
  _count: {
    stories: number
    members: number
  }
}

export default function WorkspaceDetailPage() {
  const params = useParams()
  const workspaceId = params.id as string
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWorkspace()
  }, [workspaceId])

  const fetchWorkspace = async () => {
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}`)
      if (response.ok) {
        const data = await response.json()
        setWorkspace(data)
      }
    } catch (error) {
      console.error('Error fetching workspace:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading workspace...</div>
      </div>
    )
  }

  if (!workspace) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Workspace not found</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold">{workspace.name}</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Owned by {workspace.owner.name || workspace.owner.email}
            </p>
          </div>
          <Link
            href="/workspaces"
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Back to Workspaces
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="text-2xl font-bold">{workspace._count.stories}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Stories</div>
          </div>
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="text-2xl font-bold">{workspace._count.members + 1}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Members</div>
          </div>
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
            <Link
              href={`/api/workspaces/${workspaceId}/usage`}
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              View Usage →
            </Link>
          </div>
        </div>

        {/* Members */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold mb-4">Members</h2>
          <div className="space-y-2">
            <div className="flex justify-between items-center p-2 border-b">
              <div>
                <div className="font-semibold">{workspace.owner.name || workspace.owner.email}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Owner</div>
              </div>
              <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded text-sm">
                OWNER
              </span>
            </div>
            {workspace.members.map((member) => (
              <div key={member.id} className="flex justify-between items-center p-2 border-b">
                <div>
                  <div className="font-semibold">{member.user.name || member.user.email}</div>
                </div>
                <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-sm">
                  {member.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Stories */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Recent Stories</h2>
          {workspace.stories.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No stories yet</p>
          ) : (
            <div className="space-y-2">
              {workspace.stories.map((story) => (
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
