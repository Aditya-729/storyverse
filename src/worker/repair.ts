import { prisma } from '@/lib/prisma'
import { StoryGenerationWorkflow } from '@/workflow/StoryGenerationWorkflow'
import { getQueue } from '@/services/queue'

const STUCK_THRESHOLD_MS = 30 * 60 * 1000 // 30 minutes
const REPAIR_POLL_INTERVAL_MS = 60000 // 1 minute

export class RepairWorker {
  private workflow = new StoryGenerationWorkflow()
  private processing = false
  private interval: NodeJS.Timeout | null = null

  async start(): Promise<void> {
    if (this.processing) {
      console.log('Repair worker already running')
      return
    }

    this.processing = true
    console.log('Starting repair worker...')

    this.interval = setInterval(async () => {
      await this.scanAndRepair()
    }, REPAIR_POLL_INTERVAL_MS)

    // Run immediately
    await this.scanAndRepair()
  }

  async stop(): Promise<void> {
    this.processing = false
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
    console.log('Repair worker stopped')
  }

  private async scanAndRepair(): Promise<void> {
    try {
      // Find stuck RUNNING steps
      const stuckThreshold = new Date(Date.now() - STUCK_THRESHOLD_MS)
      const stuckSteps = await prisma.workflowStep.findMany({
        where: {
          status: 'RUNNING',
          updatedAt: {
            lt: stuckThreshold,
          },
        },
        include: {
          workflowJob: {
            include: {
              story: true,
            },
          },
        },
      })

      for (const step of stuckSteps) {
        console.log(`Found stuck step: ${step.id} (${step.stepType})`)
        
        // Reset step to PENDING
        await prisma.workflowStep.update({
          where: { id: step.id },
          data: {
            status: 'PENDING',
            lastError: 'Step was stuck in RUNNING state, reset by repair worker',
          },
        })

        // Re-enqueue only this job (workflow engine will skip completed steps)
        const queue = getQueue()
        await queue.enqueue(step.workflowJobId)
      }

      // Find FAILED steps that are retryable
      const failedSteps = await prisma.workflowStep.findMany({
        where: {
          status: 'FAILED',
          attempts: {
            lt: 2, // Can still retry
          },
        },
        include: {
          workflowJob: {
            include: {
              story: true,
            },
          },
        },
      })

      for (const step of failedSteps) {
        console.log(`Found retryable failed step: ${step.id} (${step.stepType})`)
        
        // Reset to PENDING for retry
        await prisma.workflowStep.update({
          where: { id: step.id },
          data: {
            status: 'PENDING',
          },
        })

        const queue = getQueue()
        await queue.enqueue(step.workflowJobId)
      }

      // Find DONE steps with missing assets
      const doneSteps = await prisma.workflowStep.findMany({
        where: {
          status: 'DONE',
        },
        include: {
          workflowJob: {
            include: {
              story: true,
            },
          },
          scene: true,
        },
      })

      for (const step of doneSteps) {
        // Check if asset exists
        let assetType: 'IMAGE' | 'AUDIO' | 'SCENE_VIDEO' | 'FINAL_VIDEO' | null = null
        switch (step.stepType) {
          case 'GENERATE_IMAGE':
            assetType = 'IMAGE'
            break
          case 'GENERATE_AUDIO':
            assetType = 'AUDIO'
            break
          case 'GENERATE_SCENE_VIDEO':
            assetType = 'SCENE_VIDEO'
            break
          case 'MERGE_FINAL_VIDEO':
            assetType = 'FINAL_VIDEO'
            break
        }

        if (assetType) {
          const asset = await prisma.asset.findFirst({
            where: {
              storyId: step.workflowJob.storyId,
              sceneId: step.sceneId || null,
              type: assetType,
              isArchived: false,
            },
          })

          if (!asset) {
            console.log(`Found DONE step with missing asset: ${step.id} (${step.stepType})`)
            
            // Mark step as DIRTY to regenerate
            await prisma.workflowStep.update({
              where: { id: step.id },
              data: {
                status: 'DIRTY',
                lastError: 'Asset missing, marked for regeneration by repair worker',
              },
            })

            const queue = getQueue()
            await queue.enqueue(step.workflowJobId)
          }
        }
      }
    } catch (error) {
      console.error('Error in repair scan:', error)
    }
  }
}
