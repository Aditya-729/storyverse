'use client'

import { useEffect, useState } from 'react'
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
  _count: {
    stories: number
  }
}

export default function WorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [loading, setLoading] = useState(true)
  const [newWorkspaceName, setNewWorkspaceName] = useState('')

  useEffect(() => {
    fetchWorkspaces()
  }, [])

  const fetchWorkspaces = async () => {
    try {
      const response = await fetch('/api/workspaces')
      if (response.ok) {
        const data = await response.json()
        setWorkspaces(data)
      }
    } catch (error) {
      console.error('Error fetching workspaces:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newWorkspaceName || undefined }),
      })

      if (response.ok) {
        setNewWorkspaceName('')
        fetchWorkspaces()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create workspace')
      }
    } catch (error) {
      console.error('Error creating workspace:', error)
      alert('Failed to create workspace')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading workspaces...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Workspaces</h1>
          <Link
            href="/dashboard"
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Dashboard
          </Link>
        </div>

        {/* Create Workspace */}
        <form onSubmit={handleCreateWorkspace} className="mb-8 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold mb-4">Create New Workspace</h2>
          <div className="flex gap-4">
            <input
              type="text"
              value={newWorkspaceName}
              onChange={(e) => setNewWorkspaceName(e.target.value)}
              placeholder="Workspace name"
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg"
            />
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create
            </button>
          </div>
        </form>

        {/* Workspaces List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workspaces.map((workspace) => (
            <Link
              key={workspace.id}
              href={`/workspaces/${workspace.id}`}
              className="block p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
            >
              <h2 className="text-xl font-semibold mb-2">{workspace.name}</h2>
              <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <div>Owner: {workspace.owner.name || workspace.owner.email}</div>
                <div>Members: {workspace.members.length + 1}</div>
                <div>Stories: {workspace._count.stories}</div>
              </div>
            </Link>
          ))}
        </div>

        {workspaces.length === 0 && (
          <div className="text-center py-12 text-gray-600 dark:text-gray-400">
            No workspaces yet. Create your first workspace!
          </div>
        )}
      </div>
    </div>
  )
}
