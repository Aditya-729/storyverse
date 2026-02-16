// TEMPORARY TEST ROUTE - Remove in production!
// This allows testing without authentication

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getQueue } from '@/services/queue'
import { z } from 'zod'

const CreateStorySchema = z.object({
  topic: z.string().min(1).max(500),
})

// GET /api/stories/test - Get all test stories
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 })
  }

  try {
    // Get test user
    const testUser = await prisma.user.findUnique({
      where: { email: 'test@storyverse.local' },
    })

    if (!testUser) {
      return NextResponse.json({ error: 'Test user not found' }, { status: 404 })
    }

    // Get all stories for test user
    const stories = await prisma.story.findMany({
      where: {
        userId: testUser.id,
      },
      include: {
        scenes: {
          orderBy: { order: 'asc' },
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

    return NextResponse.json(stories.map((story) => ({
      id: story.id,
      topic: story.topic,
      title: story.title,
      status: story.status,
      createdAt: story.createdAt,
      updatedAt: story.updatedAt,
      scenesCount: story.scenes.length,
      workflowJobStatus: story.workflowJobs[0]?.status || 'NONE',
    })))
  } catch (error) {
    console.error('Test route GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// POST /api/stories/test (TEMPORARY - FOR TESTING ONLY)
export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { topic } = CreateStorySchema.parse(body)

    // Create or get a test user
    const testUser = await prisma.user.upsert({
      where: { email: 'test@storyverse.local' },
      update: {},
      create: {
        email: 'test@storyverse.local',
        name: 'Test User',
      },
    })

    // Get or create test workspace
    let workspace = await prisma.workspace.findFirst({
      where: { ownerId: testUser.id },
    })

    if (!workspace) {
      workspace = await prisma.workspace.create({
        data: {
          name: 'Test Workspace',
          ownerId: testUser.id,
        },
      })
    }

    // Create story
    const story = await prisma.story.create({
      data: {
        userId: testUser.id,
        workspaceId: workspace.id,
        topic,
        status: 'QUEUED',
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

    return NextResponse.json({
      id: story.id,
      topic: story.topic,
      status: story.status,
      createdAt: story.createdAt,
      message: 'Story created (test mode - no auth required)',
    }, { status: 201 })
  } catch (error) {
    console.error('Test route error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const errorStack = error instanceof Error ? error.stack : undefined
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: errorMessage,
        // Include stack trace in development for debugging
        ...(process.env.NODE_ENV === 'development' && errorStack ? { stack: errorStack.split('\n').slice(0, 5) } : {})
      },
      { status: 500 }
    )
  }
}
