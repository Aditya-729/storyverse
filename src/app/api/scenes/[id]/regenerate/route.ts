import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { getQueue } from '@/services/queue'
import { z } from 'zod'

const RegenerateSchema = z.object({
  steps: z.array(z.enum(['IMAGE', 'AUDIO', 'VIDEO'])).min(1),
})

// POST /api/scenes/:id/regenerate
export async function POST(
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
    const { steps } = RegenerateSchema.parse(body)

    // Archive existing assets
    const assetTypes: string[] = []
    if (steps.includes('IMAGE')) assetTypes.push('IMAGE')
    if (steps.includes('AUDIO')) assetTypes.push('AUDIO')
    if (steps.includes('VIDEO')) assetTypes.push('SCENE_VIDEO')

    await prisma.asset.updateMany({
      where: {
        sceneId: sceneId,
        type: { in: assetTypes },
        isArchived: false,
      },
      data: {
        isArchived: true,
      },
    })

    // Get or create workflow job
    let workflowJob = await prisma.workflowJob.findUnique({
      where: { storyId: scene.storyId },
    })

    if (!workflowJob) {
      workflowJob = await prisma.workflowJob.create({
        data: {
          storyId: scene.storyId,
          status: 'PENDING',
        },
      })
    }

    // Mark steps as DIRTY or create new steps
    const stepTypeMap: Record<string, string> = {
      IMAGE: 'GENERATE_IMAGE',
      AUDIO: 'GENERATE_AUDIO',
      VIDEO: 'GENERATE_SCENE_VIDEO',
    }

    for (const step of steps) {
      const stepType = stepTypeMap[step]
      await prisma.workflowStep.upsert({
        where: {
          workflowJobId_sceneId_stepType: {
            workflowJobId: workflowJob.id,
            sceneId: sceneId,
            stepType: stepType as any,
          },
        },
        update: {
          status: 'DIRTY',
          attempts: 0,
          lastError: null,
        },
        create: {
          workflowJobId: workflowJob.id,
          sceneId: sceneId,
          stepType: stepType as any,
          status: 'PENDING',
          attempts: 0,
        },
      })
    }

    // If VIDEO is being regenerated, mark merge step as dirty
    if (steps.includes('VIDEO')) {
      await prisma.workflowStep.updateMany({
        where: {
          workflowJobId: workflowJob.id,
          stepType: 'MERGE_FINAL_VIDEO',
        },
        data: {
          status: 'DIRTY',
        },
      })
    }

    // Enqueue job for processing
    const queue = getQueue()
    await queue.enqueue(workflowJob.id)

    return NextResponse.json({
      message: 'Regeneration queued',
      sceneId: sceneId,
      steps: steps,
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

    console.error('Error regenerating scene:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
