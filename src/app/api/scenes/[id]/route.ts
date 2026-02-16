import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { z } from 'zod'

const UpdateSceneSchema = z.object({
  narration: z.string().min(10).max(500).optional(),
  visualPrompt: z.string().min(10).max(500).optional(),
  durationSeconds: z.number().int().positive().max(30).optional(),
})

// PATCH /api/scenes/:id
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const sceneId = params.id

    // Get scene and verify ownership
    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
      include: { story: true },
    })

    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 })
    }

    if (scene.story.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const updates = UpdateSceneSchema.parse(body)

    // Update scene
    const updatedScene = await prisma.scene.update({
      where: { id: sceneId },
      data: {
        ...updates,
        updatedAt: new Date(),
      },
    })

    // Mark affected workflow steps as DIRTY
    const stepTypes: string[] = []
    if (updates.narration !== undefined) {
      stepTypes.push('GENERATE_AUDIO', 'GENERATE_SCENE_VIDEO')
    }
    if (updates.visualPrompt !== undefined) {
      stepTypes.push('GENERATE_IMAGE', 'GENERATE_SCENE_VIDEO')
    }
    if (updates.durationSeconds !== undefined) {
      stepTypes.push('GENERATE_SCENE_VIDEO')
    }

    // Get workflow job
    const workflowJob = await prisma.workflowJob.findUnique({
      where: { storyId: scene.storyId },
    })

    if (workflowJob) {
      // Mark steps as DIRTY
      await prisma.workflowStep.updateMany({
        where: {
          workflowJobId: workflowJob.id,
          sceneId: sceneId,
          stepType: { in: stepTypes },
        },
        data: {
          status: 'DIRTY',
        },
      })
    }

    // If final video exists, mark merge step as dirty
    if (scene.story.finalVideoUrl) {
      await prisma.workflowStep.updateMany({
        where: {
          workflowJobId: workflowJob?.id || '',
          stepType: 'MERGE_FINAL_VIDEO',
        },
        data: {
          status: 'DIRTY',
        },
      })
    }

    return NextResponse.json({
      id: updatedScene.id,
      narration: updatedScene.narration,
      visualPrompt: updatedScene.visualPrompt,
      durationSeconds: updatedScene.durationSeconds,
      status: updatedScene.status,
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

    console.error('Error updating scene:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
