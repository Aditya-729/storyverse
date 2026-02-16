import { StoryGenerationWorkflow } from '@/workflow/StoryGenerationWorkflow'

export interface JobQueue {
  enqueue(jobId: string): Promise<void>
  startWorker(): Promise<void>
  stopWorker(): Promise<void>
}

// In-memory queue implementation (for development)
export class InMemoryQueue implements JobQueue {
  private queue: string[] = []
  private processing = false
  private workerInterval: NodeJS.Timeout | null = null
  private workflow = new StoryGenerationWorkflow()
  private started = false

  async enqueue(jobId: string): Promise<void> {
    this.queue.push(jobId)
    console.log(`✅ Job ${jobId} enqueued. Queue length: ${this.queue.length}`)
    
    // Auto-start worker if not already started (for Next.js API routes)
    if (!this.started && !this.processing) {
      console.log('🚀 Auto-starting worker...')
      await this.startWorker().catch(console.error)
    }
    
    // Process immediately if worker is running and queue has items
    // This ensures jobs start processing right away instead of waiting for poll interval
    if (this.processing && this.queue.length > 0) {
      console.log('⚡ Triggering immediate job processing...')
      // Trigger immediate processing (don't await - let it run in background)
      this.processNextJob().catch(console.error)
    }
  }
  
  private async processNextJob(): Promise<void> {
    if (this.queue.length === 0 || !this.processing) {
      return
    }

    const jobId = this.queue.shift()
    if (!jobId) return

    console.log(`🔄 Processing job: ${jobId}`)
    console.log(`   Queue remaining: ${this.queue.length} jobs`)
    
    try {
      await this.workflow.execute(jobId)
      console.log(`✅ Job ${jobId} completed successfully!`)
    } catch (error) {
      console.error(`❌ Job ${jobId} failed:`, error)
      // Job is already marked as failed in the workflow
    }
  }

  async startWorker(): Promise<void> {
    if (this.processing) {
      console.log('Worker already running')
      return
    }

    this.processing = true
    this.started = true
    const pollInterval = parseInt(process.env.WORKER_POLL_INTERVAL_MS || '5000', 10)

    console.log(`Starting worker with poll interval: ${pollInterval}ms`)

    this.workerInterval = setInterval(async () => {
      await this.processNextJob()
    }, pollInterval)
    
    // Process any jobs that are already in the queue
    await this.processNextJob()
  }

  async stopWorker(): Promise<void> {
    this.processing = false
    if (this.workerInterval) {
      clearInterval(this.workerInterval)
      this.workerInterval = null
    }
    console.log('Worker stopped')
  }
}

// Factory function
let queueInstance: JobQueue | null = null

export function getQueue(): JobQueue {
  if (!queueInstance) {
    queueInstance = new InMemoryQueue()
  }
  return queueInstance
}
