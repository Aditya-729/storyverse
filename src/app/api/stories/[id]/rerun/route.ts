import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { getQueue } from '@/services/queue'
import { generatePromptHash } from '@/lib/providers'
import { logAuditEvent } from '@/lib/audit'
import { z } from 'zod'

const RerunSchema = z.object({
  mode: z.enum(['exact', 'new']),
})

// POST /api/stories/:id/rerun
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const storyId = params.id

    const originalStory = await prisma.story.findUnique({
      where: { id: storyId },
      include: {
        workspace: true,
      },
    })

    if (!originalStory) {
      return NextResponse.json({ error: 'Story not found' }, { status: 404 })
    }

    // Check workspace permissions
    await requireWorkspaceAccess(user.id, originalStory.workspaceId, 'EDITOR')

    const body = await request.json()
    const { mode } = RerunSchema.parse(body)

    // Create new story
    const newStoryData: any = {
      userId: user.id,
      workspaceId: originalStory.workspaceId,
      topic: originalStory.topic,
      status: 'QUEUED',
      workflowVersion: mode === 'exact' ? originalStory.workflowVersion : '1.0.0',
    }

    if (mode === 'exact') {
      // Use exact same providers and models
      newStoryData.promptHash = originalStory.promptHash
      newStoryData.llmProvider = originalStory.llmProvider
      newStoryData.llmModel = originalStory.llmModel
      newStoryData.imageProvider = originalStory.imageProvider
      newStoryData.ttsProvider = originalStory.ttsProvider
      newStoryData.adapterVersions = originalStory.adapterVersions
    } else {
      // Generate new prompt hash with current defaults
      const defaultProvider = process.env.LLM_PROVIDER || 'openai'
      const defaultModel = process.env.LLM_MODEL || 'gpt-4-turbo-preview'
      newStoryData.promptHash = generatePromptHash(originalStory.topic, defaultProvider, defaultModel)
      newStoryData.llmProvider = defaultProvider
      newStoryData.llmModel = defaultModel
      newStoryData.imageProvider = process.env.IMAGE_PROVIDER || 'openai'
      newStoryData.ttsProvider = process.env.TTS_PROVIDER || 'elevenlabs'
    }

    const newStory = await prisma.story.create({
      data: newStoryData,
    })

    // Create workflow job
    const workflowJob = await prisma.workflowJob.create({
      data: {
        storyId: newStory.id,
        status: 'PENDING',
        workflowVersion: newStory.workflowVersion,
      },
    })

    // Enqueue job
    const queue = getQueue()
    await queue.enqueue(workflowJob.id)

    // Log audit event
    await logAuditEvent({
      actorUserId: user.id,
      workspaceId: originalStory.workspaceId,
      storyId: newStory.id,
      action: 'story.rerun',
      metadata: {
        originalStoryId: storyId,
        mode,
        newStoryId: newStory.id,
      },
    })

    return NextResponse.json({
      id: newStory.id,
      topic: newStory.topic,
      status: newStory.status,
      mode,
      createdAt: newStory.createdAt,
    }, { status: 201 })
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

    console.error('Error rerunning story:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
