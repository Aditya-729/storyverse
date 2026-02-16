import { StoryGenerationWorkflow } from '@/workflow/StoryGenerationWorkflow'
import { prisma } from '@/lib/prisma'
import { getQueue } from '@/services/queue'

// Mock all adapters to use mock implementations
process.env.NODE_ENV = 'test'
process.env.LLM_PROVIDER = 'mock'
process.env.IMAGE_PROVIDER = 'mock'
process.env.TTS_PROVIDER = 'mock'
process.env.STORAGE_PROVIDER = 'mock'
process.env.VIDEO_PROVIDER = 'mock'

describe('StoryGenerationWorkflow Integration Test', () => {
  let userId: string
  let storyId: string
  let workflowJobId: string

  beforeAll(async () => {
    // Create a test user
    const user = await prisma.user.upsert({
      where: { email: 'test@storyverse.com' },
      update: {},
      create: {
        email: 'test@storyverse.com',
        name: 'Test User',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    // Cleanup
    if (workflowJobId) {
      await prisma.workflowJob.deleteMany({
        where: { id: workflowJobId },
      })
    }
    if (storyId) {
      await prisma.story.deleteMany({
        where: { id: storyId },
      })
    }
    if (userId) {
      await prisma.user.deleteMany({
        where: { id: userId },
      })
    }
    await prisma.$disconnect()
  })

  it('should execute the complete workflow end-to-end', async () => {
    // Create story
    const story = await prisma.story.create({
      data: {
        userId,
        topic: 'A test story about a magical adventure',
        status: 'QUEUED',
      },
    })
    storyId = story.id

    // Create workflow job
    const workflowJob = await prisma.workflowJob.create({
      data: {
        storyId: story.id,
        status: 'PENDING',
      },
    })
    workflowJobId = workflowJob.id

    // Execute workflow
    const workflow = new StoryGenerationWorkflow()
    await workflow.execute(workflowJobId)

    // Verify story was generated
    const updatedStory = await prisma.story.findUnique({
      where: { id: storyId },
      include: {
        scenes: {
          include: {
            assets: true,
          },
        },
        assets: true,
      },
    })

    expect(updatedStory).toBeTruthy()
    expect(updatedStory?.title).toBeTruthy()
    expect(updatedStory?.fullStoryText).toBeTruthy()
    expect(updatedStory?.status).toBe('COMPLETED')
    expect(updatedStory?.scenes.length).toBeGreaterThan(0)

    // Verify each scene has assets
    for (const scene of updatedStory!.scenes) {
      const imageAsset = scene.assets.find((a) => a.type === 'IMAGE')
      const audioAsset = scene.assets.find((a) => a.type === 'AUDIO')
      const videoAsset = scene.assets.find((a) => a.type === 'SCENE_VIDEO')

      expect(imageAsset).toBeTruthy()
      expect(audioAsset).toBeTruthy()
      expect(videoAsset).toBeTruthy()
      expect(scene.status).toBe('VIDEO_DONE')
    }

    // Verify final video exists
    const finalVideo = updatedStory!.assets.find((a) => a.type === 'FINAL_VIDEO')
    expect(finalVideo).toBeTruthy()
    expect(updatedStory?.finalVideoUrl).toBeTruthy()

    // Verify workflow job is completed
    const completedJob = await prisma.workflowJob.findUnique({
      where: { id: workflowJobId },
      include: { steps: true },
    })

    expect(completedJob?.status).toBe('COMPLETED')
    expect(completedJob?.steps.length).toBeGreaterThan(0)
    expect(completedJob?.steps.every((s) => s.status === 'DONE')).toBe(true)
  }, 60000) // 60 second timeout

  it('should be idempotent - skip existing assets', async () => {
    // Create a new story
    const story = await prisma.story.create({
      data: {
        userId,
        topic: 'Another test story',
        status: 'QUEUED',
      },
    })

    const workflowJob = await prisma.workflowJob.create({
      data: {
        storyId: story.id,
        status: 'PENDING',
      },
    })

    // Execute workflow first time
    const workflow = new StoryGenerationWorkflow()
    await workflow.execute(workflowJob.id)

    // Get asset counts
    const firstRun = await prisma.asset.findMany({
      where: { storyId: story.id },
    })

    // Execute again - should skip all steps
    await workflow.execute(workflowJob.id)

    // Asset counts should be the same
    const secondRun = await prisma.asset.findMany({
      where: { storyId: story.id },
    })

    expect(secondRun.length).toBe(firstRun.length)

    // Cleanup
    await prisma.workflowJob.delete({ where: { id: workflowJob.id } })
    await prisma.story.delete({ where: { id: story.id } })
  }, 60000)
})
