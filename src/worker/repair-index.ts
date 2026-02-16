import { RepairWorker } from './repair'

async function main() {
  console.log('Starting StoryVerse repair worker...')

  const worker = new RepairWorker()

  await worker.start()

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\nShutting down repair worker...')
    await worker.stop()
    process.exit(0)
  })

  process.on('SIGTERM', async () => {
    console.log('\nShutting down repair worker...')
    await worker.stop()
    process.exit(0)
  })
}

main().catch((error) => {
  console.error('Repair worker startup error:', error)
  process.exit(1)
})
