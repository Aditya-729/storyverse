import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { logAuditEvent } from '@/lib/audit'

// POST /api/workflows/:jobId/approve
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
        steps: {
          where: {
            status: 'WAITING_APPROVAL',
          },
        },
      },
    })

    if (!job) {
      return NextResponse.json({ error: 'Workflow job not found' }, { status: 404 })
    }

    // Check workspace permissions
    const role = await requireWorkspaceAccess(
      user.id,
      job.story.workspaceId,
      'EDITOR' // EDITOR or OWNER can approve
    )

    if (role !== 'OWNER' && role !== 'EDITOR') {
      return NextResponse.json({ error: 'Insufficient permissions to approve' }, { status: 403 })
    }

    // Get approval step
    const approvalStep = job.steps.find(
      (s) => s.status === 'WAITING_APPROVAL'
    )

    if (!approvalStep) {
      return NextResponse.json(
        { error: 'No pending approval found' },
        { status: 400 }
      )
    }

    // Mark step as done and continue workflow
    await prisma.workflowStep.update({
      where: { id: approvalStep.id },
      data: {
        status: 'DONE',
      },
    })

    // Log audit event
    await logAuditEvent({
      actorUserId: user.id,
      workspaceId: job.story.workspaceId,
      storyId: job.storyId,
      action: 'workflow.approved',
      metadata: {
        jobId,
        stepType: approvalStep.stepType,
        stepId: approvalStep.id,
      },
    })

    // Re-enqueue job to continue workflow
    const { getQueue } = await import('@/services/queue')
    const queue = getQueue()
    await queue.enqueue(jobId)

    return NextResponse.json({
      message: 'Approval granted, workflow continuing',
      jobId,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error approving workflow:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
