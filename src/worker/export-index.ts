import { ExportWorker } from './export-worker'

async function main() {
  console.log('Starting StoryVerse export worker...')

  const worker = new ExportWorker()

  await worker.start()

  process.on('SIGINT', async () => {
    console.log('\nShutting down export worker...')
    await worker.stop()
    process.exit(0)
  })

  process.on('SIGTERM', async () => {
    console.log('\nShutting down export worker...')
    await worker.stop()
    process.exit(0)
  })
}

main().catch((error) => {
  console.error('Export worker startup error:', error)
  process.exit(1)
})
