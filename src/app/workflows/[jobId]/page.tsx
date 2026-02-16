'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface WorkflowStep {
  id: string
  stepType: string
  status: string
  attempts: number
  lastError: string | null
  createdAt: string
  updatedAt: string
  sceneId: string | null
}

interface WorkflowJob {
  id: string
  status: string
  currentStep: string | null
  workflowVersion: string
  traceId: string
  createdAt: string
  updatedAt: string
  steps: WorkflowStep[]
  story: {
    id: string
    topic: string
    title: string | null
  }
}

export default function WorkflowDetailPage() {
  const params = useParams()
  const jobId = params.jobId as string
  const [job, setJob] = useState<WorkflowJob | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWorkflow()
    const interval = setInterval(fetchWorkflow, 5000) // Poll every 5 seconds
    return () => clearInterval(interval)
  }, [jobId])

  const fetchWorkflow = async () => {
    try {
      const response = await fetch(`/api/workflows/${jobId}`)
      if (response.ok) {
        const data = await response.json()
        setJob(data)
      }
    } catch (error) {
      console.error('Error fetching workflow:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    if (!confirm('Approve this workflow step?')) return

    try {
      const response = await fetch(`/api/workflows/${jobId}/approve`, {
        method: 'POST',
      })

      if (response.ok) {
        fetchWorkflow()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to approve')
      }
    } catch (error) {
      console.error('Error approving:', error)
      alert('Failed to approve')
    }
  }

  const handleReject = async () => {
    const reason = prompt('Enter rejection reason:')
    if (!reason) return

    try {
      const response = await fetch(`/api/workflows/${jobId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      })

      if (response.ok) {
        fetchWorkflow()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to reject')
      }
    } catch (error) {
      console.error('Error rejecting:', error)
      alert('Failed to reject')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading workflow...</div>
      </div>
    )
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Workflow not found</div>
      </div>
    )
  }

  const pendingApproval = job.steps.find((s) => s.status === 'WAITING_APPROVAL')

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold">Workflow Job</h1>
            <p className="text-gray-600 dark:text-gray-400">
              {job.story.title || job.story.topic}
            </p>
          </div>
          <Link
            href={`/stories/${job.story.id}`}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            View Story
          </Link>
        </div>

        {/* Status */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Status</div>
              <div className="text-xl font-semibold">{job.status}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Version</div>
              <div className="text-xl font-semibold">{job.workflowVersion}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Trace ID</div>
              <div className="text-sm font-mono">{job.traceId}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Steps</div>
              <div className="text-xl font-semibold">
                {job.steps.filter((s) => s.status === 'DONE').length} / {job.steps.length}
              </div>
            </div>
          </div>
        </div>

        {/* Approval Actions */}
        {pendingApproval && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-bold mb-4">Pending Approval</h2>
            <p className="mb-4">
              Step <strong>{pendingApproval.stepType}</strong> is waiting for approval.
            </p>
            <div className="flex gap-4">
              <button
                onClick={handleApprove}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Approve
              </button>
              <button
                onClick={handleReject}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Reject
              </button>
            </div>
          </div>
        )}

        {/* Steps Timeline */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Workflow Steps</h2>
          <div className="space-y-4">
            {job.steps.map((step, idx) => (
              <div
                key={step.id}
                className="flex items-start gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center">
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-semibold">{step.stepType}</h3>
                      {step.sceneId && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Scene: {step.sceneId}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        step.status === 'DONE'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : step.status === 'FAILED' || step.status === 'REJECTED'
                          ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          : step.status === 'WAITING_APPROVAL'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                      }`}
                    >
                      {step.status}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                    <div>Attempts: {step.attempts}</div>
                    {step.lastError && (
                      <div className="text-red-600 dark:text-red-400">
                        Error: {step.lastError}
                      </div>
                    )}
                    <div>
                      Created: {new Date(step.createdAt).toLocaleString()}
                    </div>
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
