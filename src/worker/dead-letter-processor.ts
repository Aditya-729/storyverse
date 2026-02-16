import { prisma } from '@/lib/prisma'
import { getQueue } from '@/services/queue'

export class DeadLetterProcessor {
  private processing = false
  private interval: NodeJS.Timeout | null = null

  async start(): Promise<void> {
    if (this.processing) {
      console.log('Dead letter processor already running')
      return
    }

    this.processing = true
    console.log('Starting dead letter processor...')

    this.interval = setInterval(async () => {
      await this.processDeadLetters()
    }, 60000) // Check every minute

    await this.processDeadLetters()
  }

  async stop(): Promise<void> {
    this.processing = false
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
    console.log('Dead letter processor stopped')
  }

  private async processDeadLetters(): Promise<void> {
    try {
      // Find retryable dead letters that haven't been resolved
      const deadLetters = await prisma.deadLetterJob.findMany({
        where: {
          errorType: 'retryable',
          resolvedAt: null,
          retryCount: {
            lt: 3, // Max 3 retries
          },
        },
        take: 10,
        orderBy: { createdAt: 'asc' },
      })

      for (const dl of deadLetters) {
        if (dl.workflowJobId) {
          // Re-enqueue the workflow job
          const queue = getQueue()
          await queue.enqueue(dl.workflowJobId)

          // Mark as resolved
          await prisma.deadLetterJob.update({
            where: { id: dl.id },
            data: {
              resolvedAt: new Date(),
              retryCount: dl.retryCount + 1,
            },
          })

          console.log(`Re-enqueued dead letter job: ${dl.workflowJobId}`)
        }
      }
    } catch (error) {
      console.error('Error processing dead letters:', error)
    }
  }
}
