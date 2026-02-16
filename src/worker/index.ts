import { prisma } from '@/lib/prisma'
import { StoryGenerationWorkflow } from '@/workflow/StoryGenerationWorkflow'
import { getQueue } from '@/services/queue'
import { getEnv } from '@/lib/env'

// Worker heartbeat tracking
async function updateHeartbeat(workerId: string) {
  try {
    // Store heartbeat in metadata or separate table
    // For now, we'll use a simple approach
    await prisma.$executeRaw`
      INSERT INTO "WorkerHeartbeat" (id, "workerId", "lastSeen", "status")
      VALUES (gen_random_uuid(), ${workerId}, NOW(), 'active')
      ON CONFLICT ("workerId") 
      DO UPDATE SET "lastSeen" = NOW(), "status" = 'active'
    `.catch(() => {
      // Table might not exist yet - that's okay
    })
  } catch (error) {
    // Ignore heartbeat errors
  }
}

async function main() {
  const env = getEnv()
  
  if (env.WORKER_ENABLED !== 'true') {
    console.log('Worker is disabled. Set WORKER_ENABLED=true to enable.')
    process.exit(0)
  }

  const workerId = `worker-${process.pid}-${Date.now()}`
  console.log(`Starting StoryVerse worker [${workerId}]...`)

  // Resume any jobs that were in progress
  const inProgressJobs = await prisma.workflowJob.findMany({
    where: {
      status: {
        in: ['PENDING', 'RUNNING'],
      },
    },
  })

  console.log(`Found ${inProgressJobs.length} jobs to resume`)

  const queue = getQueue()

  // Enqueue all in-progress jobs
  for (const job of inProgressJobs) {
    await queue.enqueue(job.id)
  }

  // Start the worker
  await queue.startWorker()

  // Update heartbeat every 30 seconds
  const heartbeatInterval = setInterval(() => {
    updateHeartbeat(workerId)
  }, 30000)

  // Initial heartbeat
  updateHeartbeat(workerId)

  // Handle graceful shutdown
  const shutdown = async () => {
    console.log('\nShutting down worker...')
    clearInterval(heartbeatInterval)
    await queue.stopWorker()
    await prisma.$disconnect()
    process.exit(0)
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((error) => {
  console.error('Worker startup error:', error)
  process.exit(1)
})
