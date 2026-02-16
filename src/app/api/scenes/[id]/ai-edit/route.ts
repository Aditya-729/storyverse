import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { MinoProvider } from '@/services/mino'
import { createAssetLineage } from '@/lib/lineage'
import { logAuditEvent } from '@/lib/audit'
import { z } from 'zod'

const AIEditSchema = z.object({
  action: z.enum(['rewrite_tone', 'shorten', 'expand', 'change_style', 'change_character']),
  parameters: z.record(z.any()).optional(),
})

// POST /api/scenes/:id/ai-edit
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const sceneId = params.id

    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
      include: {
        story: {
          include: {
            workspace: true,
          },
        },
      },
    })

    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 })
    }

    await requireWorkspaceAccess(user.id, scene.story.workspaceId, 'EDITOR')

    const body = await request.json()
    const { action, parameters } = AIEditSchema.parse(body)

    const mino = new MinoProvider()

    // Build edit instruction based on action
    let instruction = ''
    switch (action) {
      case 'rewrite_tone':
        instruction = `Rewrite with a ${parameters?.tone || 'different'} tone`
        break
      case 'shorten':
        instruction = 'Shorten while keeping the key points'
        break
      case 'expand':
        instruction = 'Expand with more detail'
        break
      case 'change_style':
        instruction = `Rewrite in a ${parameters?.style || 'different'} style`
        break
      case 'change_character':
        instruction = `Modify character behavior: ${parameters?.change || 'make them more dynamic'}`
        break
    }

    // Use Mino for AI editing (generation operation)
    const newNarration = await mino.editText(scene.narration || '', instruction)

    // Archive old assets
    await prisma.asset.updateMany({
      where: {
        sceneId: sceneId,
        isArchived: false,
      },
      data: {
        isArchived: true,
      },
    })

    // Update scene
    const updatedScene = await prisma.scene.update({
      where: { id: sceneId },
      data: {
        narration: newNarration,
        updatedAt: new Date(),
      },
    })

    // Mark workflow steps as DIRTY
    const workflowJob = await prisma.workflowJob.findUnique({
      where: { storyId: scene.storyId },
    })

    if (workflowJob) {
      await prisma.workflowStep.updateMany({
        where: {
          workflowJobId: workflowJob.id,
          sceneId: sceneId,
          stepType: { in: ['GENERATE_AUDIO', 'GENERATE_SCENE_VIDEO'] },
        },
        data: {
          status: 'DIRTY',
        },
      })
    }

    // Create lineage for edited assets
    const oldAssets = await prisma.asset.findMany({
      where: {
        sceneId: sceneId,
        isArchived: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 1,
    })

    // Log audit event
    await logAuditEvent({
      actorUserId: user.id,
      workspaceId: scene.story.workspaceId,
      storyId: scene.storyId,
      action: 'scene.ai_edited',
      metadata: {
        sceneId,
        action,
        parameters,
      },
    })

    return NextResponse.json({
      id: updatedScene.id,
      narration: updatedScene.narration,
      message: 'Scene edited successfully. Regenerate assets to apply changes.',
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

    console.error('Error performing AI edit:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
