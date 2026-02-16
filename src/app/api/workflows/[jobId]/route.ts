import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'

// GET /api/workflows/:jobId
export async function GET(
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
        steps: {
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!job) {
      return NextResponse.json({ error: 'Workflow job not found' }, { status: 404 })
    }

    // Check workspace access
    await requireWorkspaceAccess(user.id, job.story.workspaceId, 'VIEWER')

    return NextResponse.json({
      id: job.id,
      status: job.status,
      currentStep: job.currentStep,
      workflowVersion: job.workflowVersion,
      traceId: job.traceId,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      story: {
        id: job.story.id,
        topic: job.story.topic,
        title: job.story.title,
      },
      steps: job.steps.map((step) => ({
        id: step.id,
        stepType: step.stepType,
        status: step.status,
        attempts: step.attempts,
        lastError: step.lastError,
        createdAt: step.createdAt,
        updatedAt: step.updatedAt,
        sceneId: step.sceneId,
      })),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching workflow:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
