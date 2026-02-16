import { prisma } from '@/lib/prisma'
import { createLLMAdapter } from '@/services/llm'
import { createImageAdapter } from '@/services/image'
import { createTTSAdapter } from '@/services/tts'
import { createStorageAdapter } from '@/services/storage'
import { createVideoAdapter } from '@/services/video'
import { createMultimodalAdapter } from '@/services/multimodal'
import { trackUsageEvent } from '@/lib/usage-tracking'
import { fireWebhook } from '@/lib/webhooks'
import {
  logJobStart,
  logJobComplete,
  logJobFailure,
  logJobResume,
  logStepStart,
  logStepComplete,
  logStepRetry,
  logStepFailure,
} from '@/lib/observability'
import { classifyError, isRetryableError } from '@/lib/errors'
import { incrementQuota } from '@/lib/quota'
import { ProgressEmitter } from '@/lib/realtime-progress'
import { promises as fs } from 'fs'
import path from 'path'
import os from 'os'

const WORKFLOW_VERSION = '1.0.0'

export type WorkflowStepType =
  | 'GENERATE_STORY'
  | 'GENERATE_IMAGE'
  | 'GENERATE_AUDIO'
  | 'GENERATE_SCENE_VIDEO'
  | 'MERGE_FINAL_VIDEO'

export class StoryGenerationWorkflow {
  private llm = createLLMAdapter()
  private image = createImageAdapter()
  private tts = createTTSAdapter()
  private storage = createStorageAdapter()
  private video = createVideoAdapter()
  private multimodal = createMultimodalAdapter()

  async execute(workflowJobId: string): Promise<void> {
    const job = await prisma.workflowJob.findUnique({
      where: { id: workflowJobId },
      include: {
        story: {
          include: {
            scenes: {
              orderBy: { order: 'asc' },
              include: {
                assets: {
                  where: { isArchived: false },
                },
                workflowSteps: true,
              },
            },
            assets: {
              where: { isArchived: false },
            },
          },
        },
        steps: {
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!job) {
      throw new Error(`Workflow job ${workflowJobId} not found`)
    }

    const traceId = job.traceId
    const isResume = job.status === 'RUNNING' || job.status === 'PENDING'

    if (isResume) {
      logJobResume(traceId, job.storyId)
      await ProgressEmitter.jobStarted(job.storyId, workflowJobId, {
        workspaceId: job.story.workspaceId,
        traceId,
        resumed: true,
      })
    } else {
      logJobStart(traceId, job.storyId, job.story.userId)
      await ProgressEmitter.jobStarted(job.storyId, workflowJobId, {
        workspaceId: job.story.workspaceId,
        traceId,
        resumed: false,
      })
    }

    // Update job status to RUNNING and ensure version
    await prisma.workflowJob.update({
      where: { id: workflowJobId },
      data: {
        status: 'RUNNING',
        workflowVersion: WORKFLOW_VERSION,
      },
    })

    // Ensure story has workflow version
    await prisma.story.update({
      where: { id: job.storyId },
      data: { workflowVersion: WORKFLOW_VERSION },
    })

    try {
      // Step 1: Generate Story
      await this.executeStep(job.id, 'GENERATE_STORY', null)

      // Get updated story with scenes
      const updatedStory = await prisma.story.findUnique({
        where: { id: job.storyId },
        include: {
          scenes: {
            orderBy: { order: 'asc' },
            include: {
              assets: true,
              workflowSteps: true,
            },
          },
        },
      })

      if (!updatedStory) {
        throw new Error('Story not found after generation')
      }

      // Step 2-4: Process each scene (IMAGE, AUDIO, VIDEO)
      for (const scene of updatedStory.scenes) {
        await this.executeStep(job.id, 'GENERATE_IMAGE', scene.id)
        await this.executeStep(job.id, 'GENERATE_AUDIO', scene.id)
        await this.executeStep(job.id, 'GENERATE_SCENE_VIDEO', scene.id)
      }

      // Step 5: Merge final video
      await this.executeStep(job.id, 'MERGE_FINAL_VIDEO', null)

      // Mark job as completed
      await prisma.workflowJob.update({
        where: { id: workflowJobId },
        data: { status: 'COMPLETED' },
      })

      await prisma.story.update({
        where: { id: job.storyId },
        data: { status: 'COMPLETED' },
      })

      logJobComplete(traceId, job.storyId)
      
      await ProgressEmitter.jobCompleted(job.storyId, workflowJobId, {
        workspaceId: job.story.workspaceId,
        traceId,
        finalVideoUrl: job.story.finalVideoUrl,
      })

      // Fire webhook
      await fireWebhook(job.story.userId, 'story.completed', {
        storyId: job.storyId,
        title: job.story.title,
        finalVideoUrl: job.story.finalVideoUrl,
      })
    } catch (error) {
      // Mark job and story as failed
      await prisma.workflowJob.update({
        where: { id: workflowJobId },
        data: {
          status: 'FAILED',
          currentStep: error instanceof Error ? error.message : 'Unknown error',
        },
      })

      await prisma.story.update({
        where: { id: job.storyId },
        data: { status: 'FAILED' },
      })

      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      logJobFailure(traceId, job.storyId, errorMessage)
      
      await ProgressEmitter.jobFailed(job.storyId, workflowJobId, errorMessage, {
        workspaceId: job.story.workspaceId,
        traceId,
      })

      // Fire webhook
      await fireWebhook(job.story.userId, 'story.failed', {
        storyId: job.storyId,
        error: errorMessage,
      })

      throw error
    }
  }

  private async executeStep(
    workflowJobId: string,
    stepType: WorkflowStepType,
    sceneId: string | null
  ): Promise<void> {
    // Get job for traceId
    const job = await prisma.workflowJob.findUnique({
      where: { id: workflowJobId },
      include: { story: true },
    })
    if (!job) throw new Error('Job not found')

    const traceId = job.traceId

    // Check if step already exists and is done
    const existingStep = await prisma.workflowStep.findFirst({
      where: {
        workflowJobId,
        sceneId: sceneId || null,
        stepType,
      },
    })

    // Skip if DONE and not DIRTY
    if (existingStep?.status === 'DONE') {
      // Check idempotency: verify asset exists
      const assetExists = await this.checkAssetExists(workflowJobId, stepType, sceneId)
      if (assetExists) {
        return // Skip
      }
    }

    // Process DIRTY steps (regeneration)
    const isDirty = existingStep?.status === 'DIRTY'

    // Get or create workflow step
    const step = existingStep || await prisma.workflowStep.create({
      data: {
        workflowJobId,
        sceneId,
        stepType,
        status: isDirty ? 'PENDING' : 'PENDING',
        attempts: 0,
      },
    })

    // Check retry limit
    if (step.attempts >= 2 && !isDirty) {
      await prisma.workflowStep.update({
        where: { id: step.id },
        data: { status: 'FAILED' },
      })
      throw new Error(`Step ${stepType} failed after ${step.attempts} attempts: ${step.lastError || 'Unknown error'}`)
    }

    // Mark as running
    await prisma.workflowStep.update({
      where: { id: step.id },
      data: {
        status: 'RUNNING',
        attempts: isDirty ? 0 : step.attempts + 1, // Reset attempts for DIRTY steps
      },
    })

    logStepStart(traceId, stepType, sceneId || undefined)
    
    // Get story for progress emission
    const story = await prisma.story.findUnique({
      where: { id: job.storyId },
      select: { workspaceId: true },
    })
    
    await ProgressEmitter.stepStarted(
      job.storyId,
      workflowJobId,
      stepType,
      sceneId || undefined,
      { workspaceId: story?.workspaceId, traceId }
    )

    try {
      // Execute the step
      switch (stepType) {
        case 'GENERATE_STORY':
          await this.generateStory(workflowJobId, traceId)
          break
        case 'WAIT_FOR_STORY_REVIEW':
          await this.waitForStoryReview(workflowJobId, traceId)
          break
        case 'WAIT_FOR_ASSET_APPROVAL':
          await this.waitForAssetApproval(workflowJobId, sceneId!, traceId)
          break
        case 'GENERATE_IMAGE':
          await this.generateImage(workflowJobId, sceneId!, traceId)
          break
        case 'GENERATE_AUDIO':
          await this.generateAudio(workflowJobId, sceneId!, traceId)
          break
        case 'GENERATE_SCENE_VIDEO':
          await this.generateSceneVideo(workflowJobId, sceneId!, traceId)
          break
        case 'MERGE_FINAL_VIDEO':
          await this.mergeFinalVideo(workflowJobId, traceId)
          break
      }

      // Mark step as done
      await prisma.workflowStep.update({
        where: { id: step.id },
        data: { status: 'DONE' },
      })

      logStepComplete(traceId, stepType, sceneId || undefined)
      
      const story = await prisma.story.findUnique({
        where: { id: job.storyId },
        select: { workspaceId: true },
      })
      
      await ProgressEmitter.stepCompleted(
        job.storyId,
        workflowJobId,
        stepType,
        sceneId || undefined,
        { workspaceId: story?.workspaceId, traceId }
      )
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      // Special handling for approval waiting
      if (errorMessage === 'WAITING_FOR_APPROVAL') {
        // Don't throw - workflow is paused, not failed
        return
      }
      
      const story = await prisma.story.findUnique({
        where: { id: job.storyId },
        select: { workspaceId: true },
      })
      
      if (step.attempts < 2) {
        logStepRetry(traceId, stepType, step.attempts + 1, errorMessage)
        await ProgressEmitter.stepRetry(
          job.storyId,
          workflowJobId,
          stepType,
          step.attempts + 1,
          errorMessage,
          sceneId || undefined
        )
      } else {
        logStepFailure(traceId, stepType, errorMessage)
        await ProgressEmitter.stepFailed(
          job.storyId,
          workflowJobId,
          stepType,
          errorMessage,
          sceneId || undefined
        )
      }
      
      // Classify error and potentially send to dead letter queue
      const { type, retryable } = classifyError(error)
      
      if (!retryable && step.attempts >= 2) {
        // Send to dead letter queue for fatal errors
        await prisma.deadLetterJob.create({
          data: {
            workflowJobId: workflowJobId,
            stepId: step.id,
            error: errorMessage,
            errorType: 'fatal',
            retryCount: step.attempts,
            metadata: {
              stepType,
              sceneId,
              traceId,
            },
          },
        })
      }
      
      await prisma.workflowStep.update({
        where: { id: step.id },
        data: {
          status: step.attempts >= 2 ? 'FAILED' : 'PENDING',
          lastError: errorMessage,
        },
      })

      throw error
    }
  }

  private async checkAssetExists(
    workflowJobId: string,
    stepType: WorkflowStepType,
    sceneId: string | null
  ): Promise<boolean> {
    const job = await prisma.workflowJob.findUnique({
      where: { id: workflowJobId },
      include: { story: true },
    })

    if (!job) return false

    let assetType: 'IMAGE' | 'AUDIO' | 'SCENE_VIDEO' | 'FINAL_VIDEO'
    switch (stepType) {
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
      default:
        return false
    }

    const asset = await prisma.asset.findFirst({
      where: {
        storyId: job.storyId,
        sceneId: sceneId || null,
        type: assetType,
        isArchived: false,
      },
    })

    return !!asset
  }

  private async generateStory(workflowJobId: string, traceId: string): Promise<void> {
    const job = await prisma.workflowJob.findUnique({
      where: { id: workflowJobId },
      include: { story: true },
    })

    if (!job) throw new Error('Job not found')

    // Check if story already generated
    if (job.story.fullStoryText && job.story.title) {
      console.log('Story already generated, skipping')
      return
    }

    // Track provider info for reproducibility
    const llmProvider = process.env.LLM_PROVIDER || 'openai'
    const llmModel = process.env.LLM_MODEL || 'gpt-4-turbo-preview'
    const imageProvider = process.env.IMAGE_PROVIDER || 'openai'
    const ttsProvider = process.env.TTS_PROVIDER || 'elevenlabs'

    await ProgressEmitter.stepProgress(
      job.storyId,
      workflowJobId,
      'GENERATE_STORY',
      'Calling Mino API to generate story...',
      0.1
    )
    
    let storyData
    try {
      storyData = await this.llm.generateStory(job.story.topic)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      // Emit progress event for the error
      await ProgressEmitter.stepProgress(
        job.storyId,
        workflowJobId,
        'GENERATE_STORY',
        `Mino API error: ${errorMessage}`,
        0.1
      )
      
      // If it's a 503 (service unavailable), provide helpful message
      if (errorMessage.includes('503')) {
        await ProgressEmitter.log(
          job.storyId,
          'warn',
          'Mino API is temporarily unavailable. Please try again later or use FORCE_MOCK_ADAPTERS=true for testing.',
          { workspaceId: job.story.workspaceId }
        )
      }
      
      throw error // Re-throw to let workflow handle it
    }
    
    await ProgressEmitter.stepProgress(
      job.storyId,
      workflowJobId,
      'GENERATE_STORY',
      'Story generated, creating scenes...',
      0.5
    )

    // Generate prompt hash for reproducibility
    const { generatePromptHash } = await import('@/lib/providers')
    const promptHash = generatePromptHash(job.story.topic, llmProvider, llmModel)

    // Update story with provider info
    await prisma.story.update({
      where: { id: job.storyId },
      data: {
        promptHash,
        llmProvider,
        llmModel,
        imageProvider,
        ttsProvider,
        adapterVersions: {
          llm: '1.0.0',
          image: '1.0.0',
          tts: '1.0.0',
          video: '1.0.0',
        },
      },
    })

    // Track usage
    await trackUsageEvent({
      userId: job.story.userId,
      storyId: job.storyId,
      stepType: 'GENERATE_STORY',
      inputSize: job.story.topic.length,
      outputSize: JSON.stringify(storyData).length,
      cost: 0.01, // Estimated cost
    })

    // Update story
    await prisma.story.update({
      where: { id: job.storyId },
      data: {
        title: storyData.title,
        fullStoryText: storyData.story,
        status: 'PROCESSING',
      },
    })

    // Create scenes
    for (const sceneData of storyData.scenes) {
      await prisma.scene.create({
        data: {
          storyId: job.storyId,
          order: sceneData.scene_number,
          narration: sceneData.narration,
          visualPrompt: sceneData.visual_prompt,
          durationSeconds: sceneData.duration_seconds,
          status: 'PENDING',
        },
      })
    }

    // Increment quota
    await incrementQuota(job.story.userId, 'scene', storyData.scenes.length)

    // Create story review step if enabled
    const enableStoryReview = process.env.ENABLE_STORY_REVIEW === 'true'
    if (enableStoryReview) {
      await prisma.workflowStep.create({
        data: {
          workflowJobId,
          stepType: 'WAIT_FOR_STORY_REVIEW',
          status: 'PENDING',
          attempts: 0,
        },
      })
    }
  }

  private async waitForStoryReview(workflowJobId: string, traceId: string): Promise<void> {
    const step = await prisma.workflowStep.findFirst({
      where: {
        workflowJobId,
        stepType: 'WAIT_FOR_STORY_REVIEW',
      },
    })

    if (!step) {
      throw new Error('Story review step not found')
    }

    await prisma.workflowStep.update({
      where: { id: step.id },
      data: { status: 'WAITING_APPROVAL' },
    })

    throw new Error('WAITING_FOR_APPROVAL')
  }

  private async waitForAssetApproval(workflowJobId: string, sceneId: string, traceId: string): Promise<void> {
    const step = await prisma.workflowStep.findFirst({
      where: {
        workflowJobId,
        sceneId,
        stepType: 'WAIT_FOR_ASSET_APPROVAL',
      },
    })

    if (!step) {
      throw new Error('Asset approval step not found')
    }

    await prisma.workflowStep.update({
      where: { id: step.id },
      data: { status: 'WAITING_APPROVAL' },
    })

    throw new Error('WAITING_FOR_APPROVAL')
  }

  private async generateImage(workflowJobId: string, sceneId: string, traceId: string): Promise<void> {
    // Check idempotency
    const existingAsset = await prisma.asset.findFirst({
      where: {
        sceneId,
        type: 'IMAGE',
      },
    })

    if (existingAsset) {
      console.log(`Image already exists for scene ${sceneId}, skipping`)
      return
    }

    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
      include: { story: true },
    })

    if (!scene || !scene.visualPrompt) {
      throw new Error(`Scene ${sceneId} not found or missing visual prompt`)
    }

    // Generate image
    const imageBuffer = await this.image.generateImage(scene.visualPrompt)

    // Upload to storage with workspace-scoped path
    const env = await import('@/lib/env').then(m => m.getEnv())
    const fileName = `scene-${sceneId}-${Date.now()}.png`
    const storagePath = `workspaces/${scene.story.workspaceId}/stories/${scene.storyId}/scenes/${sceneId}/images/${fileName}`
    const uploadedPath = await this.storage.uploadFile(env.STORAGE_BUCKET, storagePath, imageBuffer, 'image/png')
    const publicUrl = this.storage.getPublicUrl(env.STORAGE_BUCKET, uploadedPath)

    // Index image for multimodal search
    let indexId: string | null = null
    try {
      const indexResult = await this.multimodal.indexImage(imageBuffer, {
        storyId: scene.storyId,
        sceneId: sceneId,
        visualPrompt: scene.visualPrompt,
      })
      indexId = indexResult.indexId
    } catch (error) {
      console.error('Failed to index image:', error)
      // Don't fail the workflow if indexing fails
    }

    // Save asset
    const asset = await prisma.asset.create({
      data: {
        sceneId,
        storyId: scene.storyId,
        type: 'IMAGE',
        storagePath,
        publicUrl,
        indexId,
      },
    })

    // Track usage
    await trackUsageEvent({
      userId: scene.story.userId,
      storyId: scene.storyId,
      sceneId: sceneId,
      stepType: 'GENERATE_IMAGE',
      inputSize: scene.visualPrompt?.length || 0,
      outputSize: imageBuffer.length,
      cost: 0.02, // Estimated cost
    })

    // Update scene status
    await prisma.scene.update({
      where: { id: sceneId },
      data: { status: 'IMAGE_DONE' },
    })
  }

  private async generateAudio(workflowJobId: string, sceneId: string, traceId: string): Promise<void> {
    // Check idempotency
    const existingAsset = await prisma.asset.findFirst({
      where: {
        sceneId,
        type: 'AUDIO',
      },
    })

    if (existingAsset) {
      console.log(`Audio already exists for scene ${sceneId}, skipping`)
      return
    }

    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
      include: { story: true },
    })

    if (!scene || !scene.narration) {
      throw new Error(`Scene ${sceneId} not found or missing narration`)
    }

    // Generate audio
    const audioBuffer = await this.tts.generateAudio(scene.narration)

    // Upload to storage with workspace-scoped path
    const env = await import('@/lib/env').then(m => m.getEnv())
    const fileName = `scene-${sceneId}-${Date.now()}.mp3`
    const storagePath = `workspaces/${scene.story.workspaceId}/stories/${scene.storyId}/scenes/${sceneId}/audio/${fileName}`
    const uploadedPath = await this.storage.uploadFile(env.STORAGE_BUCKET, storagePath, audioBuffer, 'audio/mpeg')
    const publicUrl = this.storage.getPublicUrl(env.STORAGE_BUCKET, uploadedPath)

    // Index audio for multimodal search
    let indexId: string | null = null
    try {
      const indexResult = await this.multimodal.indexAudio(audioBuffer, {
        storyId: scene.storyId,
        sceneId: sceneId,
        narration: scene.narration,
      })
      indexId = indexResult.indexId
    } catch (error) {
      console.error('Failed to index audio:', error)
    }

      // Save asset
      const asset = await prisma.asset.create({
        data: {
          sceneId,
          storyId: scene.storyId,
          type: 'AUDIO',
          storagePath,
          publicUrl,
          indexId,
        },
      })

      // Create lineage if regeneration
      const oldAsset = await prisma.asset.findFirst({
        where: {
          sceneId,
          storyId: scene.storyId,
          type: 'AUDIO',
          isArchived: true,
        },
        orderBy: { createdAt: 'desc' },
      })

      if (oldAsset) {
        const { createAssetLineage } = await import('@/lib/lineage')
        await createAssetLineage(oldAsset.id, asset.id, 'REGENERATED')
      }

    // Track usage
    await trackUsageEvent({
      userId: scene.story.userId,
      storyId: scene.storyId,
      sceneId: sceneId,
      stepType: 'GENERATE_AUDIO',
      inputSize: scene.narration?.length || 0,
      outputSize: audioBuffer.length,
      cost: 0.015, // Estimated cost
    })

    // Increment audio quota
    await incrementQuota(scene.story.userId, 'audio', scene.durationSeconds)

    // Update scene status
    await prisma.scene.update({
      where: { id: sceneId },
      data: { status: 'AUDIO_DONE' },
    })
  }

  private async generateSceneVideo(workflowJobId: string, sceneId: string, traceId: string): Promise<void> {
    // Check idempotency
    const existingAsset = await prisma.asset.findFirst({
      where: {
        sceneId,
        type: 'SCENE_VIDEO',
      },
    })

    if (existingAsset) {
      console.log(`Scene video already exists for scene ${sceneId}, skipping`)
      return
    }

    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
      include: {
        story: true,
        assets: true,
      },
    })

    if (!scene) {
      throw new Error(`Scene ${sceneId} not found`)
    }

    // Get image and audio assets
    const imageAsset = scene.assets.find((a) => a.type === 'IMAGE')
    const audioAsset = scene.assets.find((a) => a.type === 'AUDIO')

    if (!imageAsset || !audioAsset) {
      throw new Error(`Scene ${sceneId} missing image or audio asset`)
    }

    // Download assets to temp files
    const tempDir = path.join(os.tmpdir(), `storyverse-${Date.now()}`)
    await fs.mkdir(tempDir, { recursive: true })

    const imagePath = path.join(tempDir, 'image.png')
    const audioPath = path.join(tempDir, 'audio.mp3')
    const videoPath = path.join(tempDir, 'video.mp4')

    try {
      // Download image
      const imageResponse = await fetch(imageAsset.publicUrl!)
      if (!imageResponse.ok) throw new Error('Failed to download image')
      const imageBuffer = Buffer.from(await imageResponse.arrayBuffer())
      await fs.writeFile(imagePath, imageBuffer)

      // Download audio
      const audioResponse = await fetch(audioAsset.publicUrl!)
      if (!audioResponse.ok) throw new Error('Failed to download audio')
      const audioBuffer = Buffer.from(await audioResponse.arrayBuffer())
      await fs.writeFile(audioPath, audioBuffer)

      // Generate video
      await this.video.createSceneVideo(imagePath, audioPath, scene.durationSeconds, videoPath)

      // Upload video with workspace-scoped path
      const env = await import('@/lib/env').then(m => m.getEnv())
      const videoBuffer = await fs.readFile(videoPath)
      const fileName = `scene-${sceneId}-${Date.now()}.mp4`
      const storagePath = `workspaces/${scene.story.workspaceId}/stories/${scene.storyId}/scenes/${sceneId}/videos/${fileName}`
      const uploadedPath = await this.storage.uploadFile(env.STORAGE_BUCKET, storagePath, videoBuffer, 'video/mp4')
      const publicUrl = this.storage.getPublicUrl(env.STORAGE_BUCKET, uploadedPath)

      // Index video for multimodal search
      let indexId: string | null = null
      try {
        const indexResult = await this.multimodal.indexVideo(videoBuffer, {
          storyId: scene.storyId,
          sceneId: sceneId,
          duration: scene.durationSeconds,
        })
        indexId = indexResult.indexId
      } catch (error) {
        console.error('Failed to index video:', error)
      }

      // Save asset
      const videoAsset = await prisma.asset.create({
        data: {
          sceneId,
          storyId: scene.storyId,
          type: 'SCENE_VIDEO',
          storagePath,
          publicUrl,
          indexId,
        },
      })

      // Create lineage - video is derived from image and audio
      const imageAsset = scene.assets.find((a) => a.type === 'IMAGE' && !a.isArchived)
      const audioAsset = scene.assets.find((a) => a.type === 'AUDIO' && !a.isArchived)

      if (imageAsset && audioAsset) {
        const { createAssetLineage } = await import('@/lib/lineage')
        // Video is merged from image and audio
        await createAssetLineage(imageAsset.id, videoAsset.id, 'MERGED')
        await createAssetLineage(audioAsset.id, videoAsset.id, 'MERGED')
      }

      // Also check for old video asset
      const oldVideoAsset = await prisma.asset.findFirst({
        where: {
          sceneId,
          storyId: scene.storyId,
          type: 'SCENE_VIDEO',
          isArchived: true,
        },
        orderBy: { createdAt: 'desc' },
      })

      if (oldVideoAsset) {
        const { createAssetLineage } = await import('@/lib/lineage')
        await createAssetLineage(oldVideoAsset.id, videoAsset.id, 'REGENERATED')
      }

      // Track usage
      await trackUsageEvent({
        userId: scene.story.userId,
        storyId: scene.storyId,
        sceneId: sceneId,
        stepType: 'GENERATE_SCENE_VIDEO',
        inputSize: videoBuffer.length,
        outputSize: videoBuffer.length,
        cost: 0.001, // Estimated cost (processing)
      })

      // Update scene status
      await prisma.scene.update({
        where: { id: sceneId },
        data: { status: 'VIDEO_DONE' },
      })
    } finally {
      // Cleanup temp files
      try {
        await fs.rm(tempDir, { recursive: true, force: true })
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  private async mergeFinalVideo(workflowJobId: string, traceId: string): Promise<void> {
    // Check idempotency
    const job = await prisma.workflowJob.findUnique({
      where: { id: workflowJobId },
      include: { story: true },
    })

    if (!job) throw new Error('Job not found')

    const existingAsset = await prisma.asset.findFirst({
      where: {
        storyId: job.storyId,
        type: 'FINAL_VIDEO',
      },
    })

    if (existingAsset) {
      console.log(`Final video already exists for story ${job.storyId}, skipping`)
      // Update story with final video URL
      await prisma.story.update({
        where: { id: job.storyId },
        data: { finalVideoUrl: existingAsset.publicUrl || undefined },
      })
      return
    }

    // Get all scene videos in order
    const scenes = await prisma.scene.findMany({
      where: { storyId: job.storyId },
      orderBy: { order: 'asc' },
      include: {
        assets: {
          where: { type: 'SCENE_VIDEO' },
        },
      },
    })

    const videoAssets = scenes
      .map((s) => s.assets[0])
      .filter((a) => a && a.publicUrl)

    if (videoAssets.length === 0) {
      throw new Error('No scene videos found to merge')
    }

    // Download videos to temp files
    const tempDir = path.join(os.tmpdir(), `storyverse-merge-${Date.now()}`)
    await fs.mkdir(tempDir, { recursive: true })

    const videoPaths: string[] = []

    try {
      for (let i = 0; i < videoAssets.length; i++) {
        const asset = videoAssets[i]!
        const videoPath = path.join(tempDir, `scene-${i}.mp4`)
        const response = await fetch(asset.publicUrl!)
        if (!response.ok) throw new Error(`Failed to download scene video ${i}`)
        const buffer = Buffer.from(await response.arrayBuffer())
        await fs.writeFile(videoPath, buffer)
        videoPaths.push(videoPath)
      }

      // Merge videos
      const mergedPath = path.join(tempDir, 'merged.mp4')
      await this.video.mergeVideos(videoPaths, mergedPath)

      // Upload merged video with workspace-scoped path
      const env = await import('@/lib/env').then(m => m.getEnv())
      const mergedBuffer = await fs.readFile(mergedPath)
      const fileName = `story-${job.storyId}-${Date.now()}.mp4`
      const storagePath = `workspaces/${job.story.workspaceId}/stories/${job.storyId}/final/${fileName}`
      const uploadedPath = await this.storage.uploadFile(env.STORAGE_BUCKET, storagePath, mergedBuffer, 'video/mp4')
      const publicUrl = this.storage.getPublicUrl(env.STORAGE_BUCKET, uploadedPath)

      // Save asset
      const finalAsset = await prisma.asset.create({
        data: {
          storyId: job.storyId,
          type: 'FINAL_VIDEO',
          storagePath,
          publicUrl,
        },
      })

      // Create lineage - final video is merged from scene videos
      const { createAssetLineage } = await import('@/lib/lineage')
      for (const videoAsset of videoAssets) {
        await createAssetLineage(videoAsset.id, finalAsset.id, 'MERGED')
      }

      // Track usage
      await trackUsageEvent({
        userId: job.story.userId,
        storyId: job.storyId,
        stepType: 'MERGE_FINAL_VIDEO',
        inputSize: videoAssets.length,
        outputSize: mergedBuffer.length,
        cost: 0.001, // Estimated cost
      })

      // Update story
      await prisma.story.update({
        where: { id: job.storyId },
        data: { finalVideoUrl: publicUrl },
      })
    } finally {
      // Cleanup temp files
      try {
        await fs.rm(tempDir, { recursive: true, force: true })
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}
