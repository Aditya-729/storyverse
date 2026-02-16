import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { StoryQualityAgent } from '@/services/quality-agent'

// GET /api/workflows/:jobId/review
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
            review: true,
          },
        },
      },
    })

    if (!job) {
      return NextResponse.json({ error: 'Workflow job not found' }, { status: 404 })
    }

    await requireWorkspaceAccess(user.id, job.story.workspaceId, 'VIEWER')

    // Return existing review or trigger new one
    if (job.story.review) {
      return NextResponse.json({
        id: job.story.review.id,
        scores: {
          coherence: job.story.review.coherenceScore,
          pacing: job.story.review.pacingScore,
          character: job.story.review.characterScore,
          continuity: job.story.review.continuityScore,
          narration: job.story.review.narrationScore,
          overall: job.story.review.overallScore,
        },
        feedback: job.story.review.feedback,
        suggestedEdits: job.story.review.suggestedEdits,
        createdAt: job.story.review.createdAt,
      })
    }

    // Trigger review if story is completed
    if (job.story.status === 'COMPLETED') {
      const agent = new StoryQualityAgent()
      const review = await agent.reviewStory(job.storyId)

      const savedReview = await prisma.storyReview.findUnique({
        where: { storyId: job.storyId },
      })

      return NextResponse.json({
        id: savedReview?.id,
        scores: review.scores,
        feedback: review.feedback,
        suggestedEdits: review.suggestedEdits,
        createdAt: savedReview?.createdAt || new Date(),
      })
    }

    return NextResponse.json(
      { error: 'Story not completed yet' },
      { status: 400 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching review:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
