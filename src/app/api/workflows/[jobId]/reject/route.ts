import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { logAuditEvent } from '@/lib/audit'
import { z } from 'zod'

const RejectSchema = z.object({
  reason: z.string().min(1).max(500),
})

// POST /api/workflows/:jobId/reject
export async function POST(
  request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  try {
    const user = await requireAuth()
    const jobId = params.jobId

    const body = await request.json()
    const { reason } = RejectSchema.parse(body)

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
      'EDITOR'
    )

    if (role !== 'OWNER' && role !== 'EDITOR') {
      return NextResponse.json({ error: 'Insufficient permissions to reject' }, { status: 403 })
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

    // Mark step as rejected and fail the job
    await prisma.workflowStep.update({
      where: { id: approvalStep.id },
      data: {
        status: 'REJECTED',
        lastError: reason,
      },
    })

    await prisma.workflowJob.update({
      where: { id: jobId },
      data: {
        status: 'FAILED',
        currentStep: `Rejected: ${reason}`,
      },
    })

    await prisma.story.update({
      where: { id: job.storyId },
      data: { status: 'FAILED' },
    })

    // Log audit event
    await logAuditEvent({
      actorUserId: user.id,
      workspaceId: job.story.workspaceId,
      storyId: job.storyId,
      action: 'workflow.rejected',
      metadata: {
        jobId,
        stepType: approvalStep.stepType,
        stepId: approvalStep.id,
        reason,
      },
    })

    return NextResponse.json({
      message: 'Workflow rejected and marked as failed',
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

    console.error('Error rejecting workflow:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
