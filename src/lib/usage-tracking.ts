import { prisma } from './prisma'

export interface UsageEventData {
  userId: string
  storyId: string
  sceneId?: string
  stepType: string
  inputSize?: number
  outputSize?: number
  cost?: number
  metadata?: Record<string, any>
}

export async function trackUsageEvent(data: UsageEventData): Promise<void> {
  try {
    await prisma.usageEvent.create({
      data: {
        userId: data.userId,
        storyId: data.storyId,
        sceneId: data.sceneId || null,
        stepType: data.stepType,
        inputSize: data.inputSize || null,
        outputSize: data.outputSize || null,
        cost: data.cost || null,
        metadata: data.metadata || null,
      },
    })
  } catch (error) {
    // Don't fail the workflow if tracking fails
    console.error('Failed to track usage event:', error)
  }
}

export async function getUsageStats(userId: string, days: number = 30) {
  const since = new Date()
  since.setDate(since.getDate() - days)

  const events = await prisma.usageEvent.findMany({
    where: {
      userId,
      createdAt: { gte: since },
    },
  })

  const totalCost = events.reduce((sum, e) => sum + (e.cost || 0), 0)
  const byStepType = events.reduce((acc, e) => {
    acc[e.stepType] = (acc[e.stepType] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return {
    totalEvents: events.length,
    totalCost,
    byStepType,
    events: events.slice(0, 100), // Latest 100
  }
}
