# StoryVerse Architecture

## System Design

StoryVerse is built as a **stateful workflow engine** that processes story generation as a series of idempotent, resumable steps.

## Core Principles

### 1. Stateful Workflow (Not API Chains)

Unlike simple API call chains, StoryVerse:
- Persists workflow state in the database
- Makes decisions based on current state
- Can resume from any point
- Never loses progress

### 2. Idempotency

Every step checks if its output already exists:
- **GENERATE_STORY**: Checks if story text exists
- **GENERATE_IMAGE**: Checks if image asset exists
- **GENERATE_AUDIO**: Checks if audio asset exists
- **GENERATE_SCENE_VIDEO**: Checks if scene video exists
- **MERGE_FINAL_VIDEO**: Checks if final video exists

If asset exists → skip step → mark as DONE

### 3. Contract-Driven LLM Output

All LLM outputs are validated with Zod schemas:
- Strict type checking
- Automatic repair attempt on failure
- Fail fast if repair fails

### 4. Retry Logic

- Each step retries up to 2 times
- Retry count stored in `WorkflowStep.attempts`
- Only failed steps are retried
- Previous successful steps are never rerun

### 5. Resume on Restart

On worker startup:
- Scans for jobs with status `PENDING` or `RUNNING`
- Automatically enqueues them
- Workflow engine resumes from current state

## Data Flow

```
User Input (Topic)
    ↓
POST /api/stories
    ↓
Create Story (QUEUED)
Create WorkflowJob (PENDING)
    ↓
Enqueue Job
    ↓
Worker Picks Up Job
    ↓
WorkflowEngine.execute()
    ↓
┌─────────────────────────────────────┐
│ Step 1: GENERATE_STORY              │
│ - Call LLM                          │
│ - Validate with Zod                 │
│ - Create Story record               │
│ - Create Scene records              │
└─────────────────────────────────────┘
    ↓
For each Scene:
    ↓
┌─────────────────────────────────────┐
│ Step 2: GENERATE_IMAGE              │
│ - Check if image exists (idempotent)│
│ - Generate image                    │
│ - Upload to storage                 │
│ - Create Asset record               │
│ - Update Scene status               │
└─────────────────────────────────────┘
    ↓
┌─────────────────────────────────────┐
│ Step 3: GENERATE_AUDIO              │
│ - Check if audio exists             │
│ - Generate audio                    │
│ - Upload to storage                 │
│ - Create Asset record               │
│ - Update Scene status               │
└─────────────────────────────────────┘
    ↓
┌─────────────────────────────────────┐
│ Step 4: GENERATE_SCENE_VIDEO        │
│ - Check if video exists             │
│ - Download image & audio            │
│ - Process with ffmpeg               │
│ - Upload video                      │
│ - Create Asset record               │
│ - Update Scene status               │
└─────────────────────────────────────┘
    ↓
┌─────────────────────────────────────┐
│ Step 5: MERGE_FINAL_VIDEO           │
│ - Check if final video exists       │
│ - Download all scene videos         │
│ - Merge with ffmpeg                 │
│ - Upload final video                │
│ - Update Story.finalVideoUrl        │
└─────────────────────────────────────┘
    ↓
Mark WorkflowJob as COMPLETED
Mark Story as COMPLETED
```

## Database Schema

### Story
- Represents a user's story request
- Contains topic, generated title, full text
- Tracks overall status

### Scene
- Represents one scene in the story
- Contains narration, visual prompt, duration
- Tracks scene-level status (IMAGE_DONE, AUDIO_DONE, VIDEO_DONE)

### Asset
- Represents generated files (images, audio, videos)
- Links to Story and optionally Scene
- Stores storage path and public URL

### WorkflowJob
- Represents one execution of the workflow
- Tracks overall job status
- One-to-one with Story

### WorkflowStep
- Represents one step in the workflow
- Tracks step status, attempts, errors
- Links to WorkflowJob and optionally Scene
- Unique constraint: (workflowJobId, sceneId, stepType)

## Service Adapters

All external services are abstracted behind adapters:

### LLMAdapter
- `generateStory(topic: string): Promise<StoryGeneration>`
- Implementations: OpenAI, Mock

### ImageAdapter
- `generateImage(prompt: string): Promise<Buffer>`
- Implementations: OpenAI DALL-E, Mock

### TTSAdapter
- `generateAudio(text: string): Promise<Buffer>`
- Implementations: ElevenLabs, OpenAI TTS, Mock

### StorageAdapter
- `uploadFile(bucket, path, file, contentType): Promise<string>`
- `getPublicUrl(bucket, path): string`
- Implementations: Supabase Storage, Mock

### VideoAdapter
- `createSceneVideo(image, audio, duration, output): Promise<void>`
- `mergeVideos(videoPaths, output): Promise<void>`
- Implementations: FFmpeg, Mock

## Workflow Engine

The `StoryGenerationWorkflow` class is the core of the system:

```typescript
class StoryGenerationWorkflow {
  async execute(workflowJobId: string): Promise<void>
  private async executeStep(jobId, stepType, sceneId): Promise<void>
  private async generateStory(jobId): Promise<void>
  private async generateImage(jobId, sceneId): Promise<void>
  private async generateAudio(jobId, sceneId): Promise<void>
  private async generateSceneVideo(jobId, sceneId): Promise<void>
  private async mergeFinalVideo(jobId): Promise<void>
  private async checkAssetExists(...): Promise<boolean>
}
```

### Step Execution Flow

1. Check if step already exists and is DONE
2. If DONE, verify asset exists (idempotency check)
3. If asset exists, skip step
4. If not, get or create WorkflowStep
5. Check retry limit (max 2 attempts)
6. Mark step as RUNNING
7. Execute step logic
8. On success: Mark as DONE
9. On failure: Mark as FAILED, store error, throw

## Job Queue

### InMemoryQueue (Development)
- Simple in-memory array
- Polls every 5 seconds
- Auto-starts when job is enqueued

### Production Queue (Future)
- Redis + BullMQ
- Persistent queue
- Better scaling
- Job prioritization

## Error Handling

### Step Failures
- Caught in `executeStep`
- Stored in `WorkflowStep.lastError`
- Increments `attempts`
- Retries up to 2 times
- If all retries fail → mark step FAILED → throw

### Workflow Failures
- Caught in `execute`
- Mark WorkflowJob as FAILED
- Mark Story as FAILED
- Preserve all generated assets

### LLM Validation Failures
- Automatic repair attempt
- If repair fails → mark step FAILED
- Never proceed with invalid data

## Resume Logic

On worker startup:
1. Query all WorkflowJobs with status `PENDING` or `RUNNING`
2. Enqueue each job
3. Worker processes jobs
4. Workflow engine checks current state
5. Skips completed steps (idempotency)
6. Continues from first incomplete step

## Frontend

### Pages
- `/` - Create new story
- `/stories` - List all stories
- `/stories/[id]` - View story details with progress

### Progress Tracking
- Polls `/api/stories/:id` every 5 seconds
- Shows progress bar based on completed scenes
- Displays per-scene status
- Shows assets as they're generated

## Security Considerations

1. **API Keys**: Stored in environment variables
2. **Storage**: Service role key only in worker
3. **Database**: Connection string secured
4. **Public URLs**: Generated for assets, not sensitive data
5. **User Auth**: Currently demo user (add real auth for production)

## Performance Optimizations

1. **Idempotency**: Prevents redundant work
2. **Sequential Processing**: Prevents resource exhaustion
3. **Temp File Cleanup**: Automatic cleanup after use
4. **Connection Pooling**: Prisma handles DB connections
5. **Asset Caching**: Assets never regenerated

## Future Enhancements

1. **Parallel Scene Processing**: Process multiple scenes concurrently
2. **Redis Queue**: Replace in-memory queue
3. **Webhooks**: Notify frontend on completion
4. **Authentication**: Real user auth
5. **Rate Limiting**: Prevent abuse
6. **Video Optimization**: Multiple quality levels
7. **CDN Integration**: Faster asset delivery
8. **Analytics**: Track usage and performance
