import { z } from 'zod'

const envSchema = z.object({
  // Supabase
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),

  // Database
  DATABASE_URL: z.string().min(1),

  // AI Providers
  MINO_API_KEY: z.string().min(1),
  PERPLEXITY_API_KEY: z.string().min(1),

  // Optional LLM (for fallback)
  LLM_API_KEY: z.string().optional(),
  LLM_PROVIDER: z.string().default('mino'),

  // App
  NEXT_PUBLIC_BASE_URL: z.string().url().default('http://localhost:3000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Workers
  WORKER_SECRET: z.string().min(1),
  WORKER_ENABLED: z.string().default('true'),
  WORKER_POLL_INTERVAL_MS: z.string().default('5000'),

  // Storage
  STORAGE_BUCKET: z.string().default('storyverse'),

  // Features
  ENABLE_STORY_REVIEW: z.string().default('false'),
  ENABLE_REALTIME: z.string().default('true'),

  // Optional
  OPENAI_MODERATION_API_KEY: z.string().optional(),
  TTS_API_KEY: z.string().optional(),
  TTS_PROVIDER: z.string().default('elevenlabs'),
  IMAGE_API_KEY: z.string().optional(),
  IMAGE_PROVIDER: z.string().default('mino'),
})

type Env = z.infer<typeof envSchema>

let validatedEnv: Env | null = null

export function getEnv(): Env {
  if (validatedEnv) {
    return validatedEnv
  }

  const rawEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY,
    DATABASE_URL: process.env.DATABASE_URL,
    MINO_API_KEY: process.env.MINO_API_KEY,
    PERPLEXITY_API_KEY: process.env.PERPLEXITY_API_KEY,
    LLM_API_KEY: process.env.LLM_API_KEY,
    LLM_PROVIDER: process.env.LLM_PROVIDER || 'mino',
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000',
    NODE_ENV: process.env.NODE_ENV || 'development',
    WORKER_SECRET: process.env.WORKER_SECRET || 'dev-secret-change-in-production',
    WORKER_ENABLED: process.env.WORKER_ENABLED || 'true',
    WORKER_POLL_INTERVAL_MS: process.env.WORKER_POLL_INTERVAL_MS || '5000',
    STORAGE_BUCKET: process.env.STORAGE_BUCKET || 'storyverse',
    ENABLE_STORY_REVIEW: process.env.ENABLE_STORY_REVIEW || 'false',
    ENABLE_REALTIME: process.env.ENABLE_REALTIME || 'true',
    OPENAI_MODERATION_API_KEY: process.env.OPENAI_MODERATION_API_KEY,
    TTS_API_KEY: process.env.TTS_API_KEY,
    TTS_PROVIDER: process.env.TTS_PROVIDER || 'elevenlabs',
    IMAGE_API_KEY: process.env.IMAGE_API_KEY,
    IMAGE_PROVIDER: process.env.IMAGE_PROVIDER || 'mino',
  }

  try {
    validatedEnv = envSchema.parse(rawEnv)
    return validatedEnv
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      const missing = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('\n')
      throw new Error(`Missing or invalid environment variables:\n${missing}`)
    }
    throw error
  }
}

// Validate on import in server contexts
if (typeof window === 'undefined' && process.env.NODE_ENV !== 'test') {
  try {
    getEnv()
  } catch (error) {
    console.error('Environment validation failed:', error)
    if (process.env.NODE_ENV === 'production') {
      process.exit(1)
    }
  }
}
