import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'

// GET /api/workspaces/:id/analytics
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'VIEWER')

    const searchParams = request.nextUrl.searchParams
    const days = parseInt(searchParams.get('days') || '30', 10)
    const since = new Date()
    since.setDate(since.getDate() - days)

    // Stories generated per day
    const stories = await prisma.story.findMany({
      where: {
        workspaceId,
        createdAt: { gte: since },
      },
      include: {
        review: true,
        scenes: {
          include: {
            assets: {
              where: { type: 'FINAL_VIDEO' },
            },
          },
        },
      },
    })

    // Group by day
    const storiesByDay: Record<string, number> = {}
    stories.forEach((story) => {
      const day = story.createdAt.toISOString().split('T')[0]
      storiesByDay[day] = (storiesByDay[day] || 0) + 1
    })

    // Calculate metrics
    const totalStories = stories.length
    const totalVideoMinutes = stories.reduce((sum, story) => {
      const videoAsset = story.scenes
        .flatMap((s) => s.assets)
        .find((a) => a.type === 'FINAL_VIDEO')
      // Estimate duration (would need actual video duration in production)
      return sum + story.scenes.length * 5 // Assume 5 seconds per scene
    }, 0) / 60

    const reviews = stories.filter((s) => s.review).map((s) => s.review!)
    const avgScore = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.overallScore, 0) / reviews.length
      : 0

    // Approval delays (from workflow steps)
    const approvalSteps = await prisma.workflowStep.findMany({
      where: {
        workflowJob: {
          story: {
            workspaceId,
            createdAt: { gte: since },
          },
        },
        stepType: { in: ['WAIT_FOR_STORY_REVIEW', 'WAIT_FOR_ASSET_APPROVAL'] },
        status: 'DONE',
      },
      include: {
        workflowJob: {
          include: {
            story: true,
          },
        },
      },
    })

    const approvalDelays = approvalSteps.map((step) => {
      const createdAt = new Date(step.createdAt)
      const updatedAt = new Date(step.updatedAt)
      return (updatedAt.getTime() - createdAt.getTime()) / (1000 * 60) // minutes
    })

    const avgApprovalDelay = approvalDelays.length > 0
      ? approvalDelays.reduce((a, b) => a + b, 0) / approvalDelays.length
      : 0

    // Regeneration frequency
    const regenerations = await prisma.assetLineage.findMany({
      where: {
        parentAsset: {
          story: {
            workspaceId,
            createdAt: { gte: since },
          },
        },
        reason: 'REGENERATED',
        createdAt: { gte: since },
      },
    })

    return NextResponse.json({
      period: { days, since, until: new Date() },
      stories: {
        total: totalStories,
        perDay: storiesByDay,
      },
      video: {
        totalMinutes: totalVideoMinutes,
        averageMinutesPerStory: totalStories > 0 ? totalVideoMinutes / totalStories : 0,
      },
      quality: {
        averageScore: avgScore,
        reviewedStories: reviews.length,
        totalStories,
      },
      approvals: {
        averageDelayMinutes: avgApprovalDelay,
        totalApprovals: approvalSteps.length,
      },
      regenerations: {
        total: regenerations.length,
        averagePerStory: totalStories > 0 ? regenerations.length / totalStories : 0,
      },
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching analytics:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
