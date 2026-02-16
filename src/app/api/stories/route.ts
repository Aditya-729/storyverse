import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getQueue } from '@/services/queue'
import { requireAuth } from '@/lib/auth'
import { checkQuota, incrementQuota } from '@/lib/quota'
import { moderateContent } from '@/lib/moderation'
import { createRequestContext, auditApiCall } from '@/lib/middleware-helpers'
import { z } from 'zod'

const CreateStorySchema = z.object({
  topic: z.string().min(1).max(500),
  workspaceId: z.string().optional(), // If not provided, use user's default workspace
})

// POST /api/stories
export async function POST(request: NextRequest) {
  const context = await createRequestContext(request)
  
  try {
    let user
    try {
      user = await requireAuth()
    } catch (authError) {
      console.error('Auth error in stories route:', authError)
      // Return 401 instead of 500
      return NextResponse.json(
        { 
          error: 'Authentication required. Please sign in.',
          details: authError instanceof Error ? authError.message : 'Unknown auth error'
        },
        { status: 401 }
      )
    }
    
    const body = await request.json()
    const { topic, workspaceId } = CreateStorySchema.parse(body)

    // Get or create workspace
    let finalWorkspaceId = workspaceId
    if (!finalWorkspaceId) {
      // Get user's first workspace or create default
      const userWorkspace = await prisma.workspace.findFirst({
        where: {
          OR: [
            { ownerId: user.id },
            {
              members: {
                some: { userId: user.id },
              },
            },
          ],
        },
      })

      if (userWorkspace) {
        finalWorkspaceId = userWorkspace.id
      } else {
        const { createDefaultWorkspace } = await import('@/lib/workspaces')
        finalWorkspaceId = await createDefaultWorkspace(user.id)
      }
    }

    // Verify workspace access (with error handling)
    try {
      const { requireWorkspaceAccess } = await import('@/lib/workspaces')
      await requireWorkspaceAccess(user.id, finalWorkspaceId, 'EDITOR')
    } catch (workspaceError) {
      console.error('Workspace access error:', workspaceError)
      return NextResponse.json(
        { 
          error: 'Workspace access denied',
          details: workspaceError instanceof Error ? workspaceError.message : 'Unknown error'
        },
        { status: 403 }
      )
    }

    // Check quota (with error handling)
    let quotaCheck
    try {
      quotaCheck = await checkQuota(user.id, 'story')
      if (!quotaCheck.allowed) {
        return NextResponse.json(
          { error: quotaCheck.reason },
          { status: 403 }
        )
      }
    } catch (quotaError) {
      console.error('Quota check error:', quotaError)
      // Continue anyway - quota check failed but don't block story creation
      console.warn('Quota check failed, continuing without quota enforcement')
    }

    // Moderate content (with error handling)
    let moderation
    try {
      moderation = await moderateContent(topic)
      if (!moderation.approved) {
        return NextResponse.json(
          { error: 'Content rejected by moderation', reason: moderation.reason },
          { status: 400 }
        )
      }
    } catch (moderationError) {
      console.error('Moderation error:', moderationError)
      // Fail open - allow content if moderation fails
      moderation = { approved: true }
    }

    // Create story
    const story = await prisma.story.create({
      data: {
        userId: user.id,
        workspaceId: finalWorkspaceId,
        topic,
        status: 'QUEUED',
        moderationStatus: moderation.approved ? 'APPROVED' : 'REJECTED',
        moderationResult: moderation.reason || null,
      },
    })

    // Create workflow job
    const workflowJob = await prisma.workflowJob.create({
      data: {
        storyId: story.id,
        status: 'PENDING',
      },
    })

    // Process job IMMEDIATELY (don't rely on background worker in Next.js)
    try {
      console.log(`🚀 Starting workflow execution for job ${workflowJob.id}...`)
      const { StoryGenerationWorkflow } = await import('@/workflow/StoryGenerationWorkflow')
      const workflow = new StoryGenerationWorkflow()
      
      // Execute workflow in background (don't await - let it run async)
      workflow.execute(workflowJob.id).catch((error) => {
        console.error(`❌ Workflow execution failed for job ${workflowJob.id}:`, error)
      })
      
      console.log(`✅ Workflow started for job ${workflowJob.id} (running in background)`)
    } catch (workflowError) {
      console.error('Failed to start workflow:', workflowError)
      // Continue anyway - job is created, can be processed later
    }

    // Increment quota (with error handling)
    try {
      await incrementQuota(user.id, 'story')
    } catch (quotaError) {
      console.error('Quota increment error:', quotaError)
      // Non-critical - continue anyway
    }

    // Audit log (non-critical - don't fail if it errors)
    try {
      await auditApiCall(request, 'story.created', {
        storyId: story.id,
        workspaceId: finalWorkspaceId,
      })
    } catch (auditError) {
      console.error('Audit log error (non-critical):', auditError)
      // Continue anyway - audit logging failure shouldn't block story creation
    }

    const response = NextResponse.json({
      id: story.id,
      topic: story.topic,
      status: story.status,
      createdAt: story.createdAt,
    }, { status: 201 })
    
    response.headers.set('x-request-id', context.requestId)
    return response
  } catch (error) {
    // Always return JSON, never HTML
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    // Handle authentication errors
    if (error instanceof Error && (error.message.includes('Unauthorized') || error.message.includes('Missing Supabase'))) {
      console.error('Auth error details:', error)
      return NextResponse.json(
        { 
          error: 'Authentication required. Please sign in.',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        },
        { status: 401 }
      )
    }

    // Handle database errors
    if (error instanceof Error && (error.message.includes('Prisma') || error.message.includes('database'))) {
      console.error('Database error:', error)
      return NextResponse.json(
        { error: 'Database connection error. Please check your DATABASE_URL configuration.' },
        { status: 503 }
      )
    }

    console.error('Error creating story:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// GET /api/stories
export async function GET(request: NextRequest) {
  const context = await createRequestContext(request)
  
  try {
    const user = await requireAuth()

    // Get user's workspaces
    const userWorkspaces = await prisma.workspace.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          {
            members: {
              some: { userId: user.id },
            },
          },
        ],
      },
      select: { id: true },
    })

    const workspaceIds = userWorkspaces.map((w) => w.id)

    const stories = await prisma.story.findMany({
      where: {
        workspaceId: { in: workspaceIds },
      },
      include: {
        scenes: {
          orderBy: { order: 'asc' },
          include: {
            assets: true,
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
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    // Calculate progress for each story
    const storiesWithProgress = stories.map((story) => {
      const totalScenes = story.scenes.length
      const completedScenes = story.scenes.filter(
        (s) => s.status === 'VIDEO_DONE'
      ).length

      const workflowJob = story.workflowJobs[0]
      const totalSteps = workflowJob?.steps.length || 0
      const completedSteps = workflowJob?.steps.filter(
        (s) => s.status === 'DONE'
      ).length || 0

      return {
        id: story.id,
        topic: story.topic,
        title: story.title,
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
          status: scene.status,
          narration: scene.narration,
          visualPrompt: scene.visualPrompt,
          durationSeconds: scene.durationSeconds,
          assets: scene.assets.map((asset) => ({
            type: asset.type,
            publicUrl: asset.publicUrl,
          })),
        })),
      }
    })

    const response = NextResponse.json(storiesWithProgress)
    response.headers.set('x-request-id', context.requestId)
    return response
  } catch (error) {
    console.error('Error fetching stories:', error)
    const errorResponse = NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
    errorResponse.headers.set('x-request-id', context.requestId)
    return errorResponse
  }
}
