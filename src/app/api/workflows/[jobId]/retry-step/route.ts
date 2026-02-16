import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { getQueue } from '@/services/queue'
import { z } from 'zod'

const RetryStepSchema = z.object({
  stepId: z.string(),
})

// POST /api/workflows/:jobId/retry-step
export async function POST(
  request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  try {
    const user = await requireAuth()
    const jobId = params.jobId

    const job = await prisma.workflowJob.findUnique({
      where: { id: jobId },
      include: {
        story: {
          include: {
            workspace: true,
          },
        },
      },
    })

    if (!job) {
      return NextResponse.json({ error: 'Workflow job not found' }, { status: 404 })
    }

    await requireWorkspaceAccess(user.id, job.story.workspaceId, 'EDITOR')

    const body = await request.json()
    const { stepId } = RetryStepSchema.parse(body)

    const step = await prisma.workflowStep.findUnique({
      where: { id: stepId },
    })

    if (!step || step.workflowJobId !== jobId) {
      return NextResponse.json({ error: 'Step not found' }, { status: 404 })
    }

    // Reset step to PENDING for retry
    await prisma.workflowStep.update({
      where: { id: stepId },
      data: {
        status: 'PENDING',
        attempts: 0,
        lastError: null,
      },
    })

    // Re-enqueue job
    const queue = getQueue()
    await queue.enqueue(jobId)

    return NextResponse.json({
      message: 'Step queued for retry',
      stepId,
      jobId,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error retrying step:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
