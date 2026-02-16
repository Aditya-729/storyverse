import { prisma } from './prisma'

export interface QuotaLimits {
  stories: number
  scenes: number
  audioSeconds: number
}

const DEFAULT_QUOTA: QuotaLimits = {
  stories: 10,
  scenes: 50,
  audioSeconds: 300, // 5 minutes
}

export async function getOrCreateQuota(userId: string): Promise<{
  quota: QuotaLimits
  current: {
    stories: number
    scenes: number
    audioSeconds: number
  }
}> {
  let usageQuota = await prisma.usageQuota.findUnique({
    where: { userId },
  })

  if (!usageQuota) {
    usageQuota = await prisma.usageQuota.create({
      data: {
        userId,
        quotaLimit: DEFAULT_QUOTA,
      },
    })
  }

  // Check if quota should reset (monthly reset)
  const now = new Date()
  const lastReset = new Date(usageQuota.lastResetAt)
  const shouldReset = 
    now.getMonth() !== lastReset.getMonth() ||
    now.getFullYear() !== lastReset.getFullYear()

  if (shouldReset) {
    usageQuota = await prisma.usageQuota.update({
      where: { id: usageQuota.id },
      data: {
        storiesCreated: 0,
        scenesGenerated: 0,
        audioSecondsGenerated: 0,
        lastResetAt: now,
      },
    })
  }

  const quota = usageQuota.quotaLimit as QuotaLimits

  return {
    quota,
    current: {
      stories: usageQuota.storiesCreated,
      scenes: usageQuota.scenesGenerated,
      audioSeconds: usageQuota.audioSecondsGenerated,
    },
  }
}

export async function checkQuota(
  userId: string,
  type: 'story' | 'scene' | 'audio'
): Promise<{ allowed: boolean; reason?: string }> {
  const { quota, current } = await getOrCreateQuota(userId)

  switch (type) {
    case 'story':
      if (current.stories >= quota.stories) {
        return {
          allowed: false,
          reason: `Quota exceeded: ${current.stories}/${quota.stories} stories`,
        }
      }
      break
    case 'scene':
      if (current.scenes >= quota.scenes) {
        return {
          allowed: false,
          reason: `Quota exceeded: ${current.scenes}/${quota.scenes} scenes`,
        }
      }
      break
    case 'audio':
      // Audio quota is checked per second, not per generation
      // This is a simplified check
      break
  }

  return { allowed: true }
}

export async function incrementQuota(
  userId: string,
  type: 'story' | 'scene' | 'audio',
  amount: number = 1
): Promise<void> {
  const updateData: {
    storiesCreated?: { increment: number }
    scenesGenerated?: { increment: number }
    audioSecondsGenerated?: { increment: number }
  } = {}

  switch (type) {
    case 'story':
      updateData.storiesCreated = { increment: amount }
      break
    case 'scene':
      updateData.scenesGenerated = { increment: amount }
      break
    case 'audio':
      updateData.audioSecondsGenerated = { increment: amount }
      break
  }

  await prisma.usageQuota.upsert({
    where: { userId },
    update: updateData,
    create: {
      userId,
      ...updateData,
      quotaLimit: DEFAULT_QUOTA,
    },
  })
}
