import { prisma } from '@/lib/prisma'
import { createStorageAdapter } from '@/services/storage'
import { getEnv } from '@/lib/env'

export class ExportWorker {
  private storage = createStorageAdapter()
  private processing = false
  private interval: NodeJS.Timeout | null = null

  async start(): Promise<void> {
    if (this.processing) {
      console.log('Export worker already running')
      return
    }

    this.processing = true
    console.log('Starting export worker...')

    this.interval = setInterval(async () => {
      await this.processExports()
    }, 30000) // Check every 30 seconds

    await this.processExports()
  }

  async stop(): Promise<void> {
    this.processing = false
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
    console.log('Export worker stopped')
  }

  private async processExports(): Promise<void> {
    try {
      const pendingExports = await prisma.exportJob.findMany({
        where: {
          status: 'PENDING',
        },
        take: 5,
        orderBy: { createdAt: 'asc' },
      })

      for (const exportJob of pendingExports) {
        await this.processExport(exportJob.id)
      }
    } catch (error) {
      console.error('Error processing exports:', error)
    }
  }

  private async processExport(exportJobId: string): Promise<void> {
    const exportJob = await prisma.exportJob.findUnique({
      where: { id: exportJobId },
      include: {
        workspace: {
          include: {
            stories: {
              include: {
                scenes: {
                  include: {
                    assets: true,
                  },
                },
                review: true,
              },
            },
          },
        },
      },
    })

    if (!exportJob) return

    await prisma.exportJob.update({
      where: { id: exportJobId },
      data: { status: 'PROCESSING' },
    })

    try {
      const env = getEnv()
      let exportData: any

      if (exportJob.format === 'json') {
        exportData = {
          workspace: {
            id: exportJob.workspace.id,
            name: exportJob.workspace.name,
          },
          stories: exportJob.workspace.stories.map((story) => ({
            id: story.id,
            topic: story.topic,
            title: story.title,
            status: story.status,
            scenes: story.scenes.map((scene) => ({
              order: scene.order,
              narration: scene.narration,
              visualPrompt: scene.visualPrompt,
              assets: scene.assets.map((asset) => ({
                type: asset.type,
                publicUrl: asset.publicUrl,
              })),
            })),
            review: story.review ? {
              scores: {
                coherence: story.review.coherenceScore,
                pacing: story.review.pacingScore,
                character: story.review.characterScore,
                continuity: story.review.continuityScore,
                narration: story.review.narrationScore,
                overall: story.review.overallScore,
              },
              feedback: story.review.feedback,
            } : null,
          })),
        }

        const jsonBuffer = Buffer.from(JSON.stringify(exportData, null, 2))
        const fileName = `export-${exportJobId}.json`
        const storagePath = `exports/${exportJob.workspaceId}/${fileName}`
        await this.storage.uploadFile(env.STORAGE_BUCKET, storagePath, jsonBuffer, 'application/json')
        const downloadUrl = await this.storage.getSignedUrl(env.STORAGE_BUCKET, storagePath, 24 * 60 * 60) // 24 hours

        await prisma.exportJob.update({
          where: { id: exportJobId },
          data: {
            status: 'COMPLETED',
            downloadUrl,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            completedAt: new Date(),
          },
        })
      } else if (exportJob.format === 'csv') {
        // CSV export implementation
        const csvRows: string[] = []
        csvRows.push('Story ID,Topic,Title,Status,Scene Order,Narration,Visual Prompt')
        
        for (const story of exportJob.workspace.stories) {
          for (const scene of story.scenes) {
            csvRows.push([
              story.id,
              `"${story.topic}"`,
              `"${story.title || ''}"`,
              story.status,
              scene.order,
              `"${scene.narration?.replace(/"/g, '""') || ''}"`,
              `"${scene.visualPrompt?.replace(/"/g, '""') || ''}"`,
            ].join(','))
          }
        }

        const csvBuffer = Buffer.from(csvRows.join('\n'))
        const fileName = `export-${exportJobId}.csv`
        const storagePath = `exports/${exportJob.workspaceId}/${fileName}`
        await this.storage.uploadFile(env.STORAGE_BUCKET, storagePath, csvBuffer, 'text/csv')
        const downloadUrl = await this.storage.getSignedUrl(env.STORAGE_BUCKET, storagePath, 24 * 60 * 60)

        await prisma.exportJob.update({
          where: { id: exportJobId },
          data: {
            status: 'COMPLETED',
            downloadUrl,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            completedAt: new Date(),
          },
        })
      }
    } catch (error) {
      console.error(`Error processing export ${exportJobId}:`, error)
      await prisma.exportJob.update({
        where: { id: exportJobId },
        data: {
          status: 'FAILED',
          metadata: {
            error: error instanceof Error ? error.message : 'Unknown error',
          },
        },
      })
    }
  }
}
