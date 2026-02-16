// TEMPORARY TEST ROUTE - Remove in production!
// This allows viewing test stories without authentication

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/stories/:id/test (TEMPORARY - FOR TESTING ONLY)
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 })
  }

  try {
    const story = await prisma.story.findUnique({
      where: { id: params.id },
      include: {
        scenes: {
          orderBy: { order: 'asc' },
          include: {
            assets: {
              orderBy: { createdAt: 'asc' },
            },
            workflowSteps: {
              orderBy: { createdAt: 'asc' },
            },
          },
        },
        assets: {
          where: { type: 'FINAL_VIDEO' },
        },
        workflowJobs: {
          include: {
            steps: {
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
    })

    if (!story) {
      return NextResponse.json({ 
        error: 'Story not found',
        storyId: params.id,
        debug: 'Story does not exist in database'
      }, { status: 404 })
    }

    // Only allow viewing test user stories in development
    const testUser = await prisma.user.findUnique({
      where: { email: 'test@storyverse.local' },
    })

    if (!testUser) {
      return NextResponse.json({ 
        error: 'Test user not found',
        debug: 'Test user does not exist. Story was created by user: ' + story.userId
      }, { status: 500 })
    }

    if (story.userId !== testUser.id) {
      return NextResponse.json({ 
        error: 'Forbidden - only test stories can be viewed via test route',
        debug: `Story belongs to user ${story.userId}, but test user is ${testUser.id}`
      }, { status: 403 })
    }

    const totalScenes = story.scenes.length
    const completedScenes = story.scenes.filter(
      (s) => s.status === 'VIDEO_DONE'
    ).length

    const workflowJob = story.workflowJobs[0]
    const totalSteps = workflowJob?.steps.length || 0
    const completedSteps = workflowJob?.steps.filter(
      (s) => s.status === 'DONE'
    ).length || 0

    return NextResponse.json({
      id: story.id,
      topic: story.topic,
      workspaceId: story.workspaceId,
      title: story.title,
      fullStoryText: story.fullStoryText,
      status: story.status,
      finalVideoUrl: story.finalVideoUrl,
      createdAt: story.createdAt,
      updatedAt: story.updatedAt,
      progress: {
        totalScenes,
        completedScenes,
        totalSteps,
        completedSteps,
        percentage: totalScenes > 0 ? (completedScenes / totalScenes) * 100 : 0,
      },
      scenes: story.scenes.map((scene) => ({
        id: scene.id,
        order: scene.order,
        narration: scene.narration,
        visualPrompt: scene.visualPrompt,
        durationSeconds: scene.durationSeconds,
        status: scene.status,
        assets: scene.assets.map((asset) => ({
          id: asset.id,
          type: asset.type,
          publicUrl: asset.publicUrl,
          createdAt: asset.createdAt,
        })),
        workflowSteps: scene.workflowSteps.map((step) => ({
          id: step.id,
          stepType: step.stepType,
          status: step.status,
          attempts: step.attempts,
          lastError: step.lastError,
        })),
      })),
      workflowJob: workflowJob ? {
        id: workflowJob.id,
        status: workflowJob.status,
        currentStep: workflowJob.currentStep,
        steps: workflowJob.steps.map((step) => ({
          id: step.id,
          stepType: step.stepType,
          status: step.status,
          attempts: step.attempts,
          lastError: step.lastError,
        })),
      } : null,
    })
  } catch (error) {
    console.error('Test route error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
