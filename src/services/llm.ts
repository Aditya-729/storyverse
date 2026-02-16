import { StoryGeneration, validateStoryGeneration } from '@/lib/contracts'
import { getEnv } from '@/lib/env'
import { MinoProvider } from './mino'

export interface LLMAdapter {
  generateStory(topic: string, template?: string): Promise<StoryGeneration>
}

// Provider guard to prevent Perplexity from being used for generation
const FORBIDDEN_FOR_GENERATION = ['perplexity']

export function validateProvider(provider: string, operation: string): void {
  if (FORBIDDEN_FOR_GENERATION.includes(provider.toLowerCase()) && operation === 'generation') {
    throw new Error(`Provider ${provider} is not allowed for generation operations. Use Mino instead.`)
  }
}

// OpenAI implementation
export class OpenAILLMAdapter implements LLMAdapter {
  private apiKey: string
  private baseUrl: string

  constructor(apiKey?: string, baseUrl?: string) {
    this.apiKey = apiKey || process.env.LLM_API_KEY || ''
    this.baseUrl = baseUrl || process.env.LLM_BASE_URL || 'https://api.openai.com/v1'
    
    if (!this.apiKey) {
      throw new Error('LLM_API_KEY is required')
    }
  }

  async generateStory(topic: string): Promise<StoryGeneration> {
    const prompt = `Generate a complete story based on the topic: "${topic}"

Return ONLY a valid JSON object with this exact structure:
{
  "title": "Story Title",
  "story": "Full story text (100-1000 words)",
  "scenes": [
    {
      "scene_number": 1,
      "narration": "Narration text for this scene (10-200 words)",
      "visual_prompt": "Detailed visual description for image generation (10-200 words)",
      "duration_seconds": 5
    }
  ]
}

Requirements:
- Return 3-10 scenes
- Each scene should have clear narration and visual description
- duration_seconds should be between 3-15
- Return ONLY the JSON, no markdown, no code blocks`

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.LLM_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a creative story generator. Always return valid JSON only, no markdown formatting.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.8,
        max_tokens: 4000,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`LLM API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    const rawResponse = data.choices[0]?.message?.content || ''

    // Repair function for validation
    const repairPrompt = async (error: string): Promise<string> => {
      const repairResponse = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.LLM_MODEL || 'gpt-4-turbo-preview',
          messages: [
            {
              role: 'system',
              content: 'Fix the JSON to match the required schema. Return ONLY valid JSON.',
            },
            {
              role: 'user',
              content: `Previous response had error: ${error}\n\nPrevious response: ${rawResponse}\n\nFix it to match the schema exactly.`,
            },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.3,
          max_tokens: 4000,
        }),
      })

      if (!repairResponse.ok) {
        throw new Error('Repair request failed')
      }

      const repairData = await repairResponse.json()
      return repairData.choices[0]?.message?.content || ''
    }

    const validation = await validateStoryGeneration(rawResponse, repairPrompt)

    if (!validation.success) {
      throw new Error(`Story generation validation failed: ${validation.error}`)
    }

    return validation.data
  }
}

// Mock implementation for testing
export class MockLLMAdapter implements LLMAdapter {
  async generateStory(topic: string): Promise<StoryGeneration> {
    return {
      title: `Story about ${topic}`,
      story: `This is a story about ${topic}. It has multiple scenes and tells an engaging narrative.`,
      scenes: [
        {
          scene_number: 1,
          narration: `In the beginning, we explore ${topic}.`,
          visual_prompt: `A beautiful scene showing ${topic} in a vibrant setting.`,
          duration_seconds: 5,
        },
        {
          scene_number: 2,
          narration: `As the story unfolds, ${topic} becomes more interesting.`,
          visual_prompt: `An evolving scene with ${topic} taking center stage.`,
          duration_seconds: 5,
        },
        {
          scene_number: 3,
          narration: `The conclusion brings ${topic} to a satisfying end.`,
          visual_prompt: `A final scene wrapping up ${topic} beautifully.`,
          duration_seconds: 5,
        },
      ],
    }
  }
}

// Perplexity AI implementation
export class PerplexityLLMAdapter implements LLMAdapter {
  private apiKey: string
  private baseUrl: string

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.PERPLEXITY_API_KEY || ''
    this.baseUrl = process.env.PERPLEXITY_BASE_URL || 'https://api.perplexity.ai'
    
    if (!this.apiKey) {
      throw new Error('PERPLEXITY_API_KEY is required')
    }
  }

  async generateStory(topic: string): Promise<StoryGeneration> {
    const prompt = `Generate a complete story based on the topic: "${topic}"

Return ONLY a valid JSON object with this exact structure:
{
  "title": "Story Title",
  "story": "Full story text (100-1000 words)",
  "scenes": [
    {
      "scene_number": 1,
      "narration": "Narration text for this scene (10-200 words)",
      "visual_prompt": "Detailed visual description for image generation (10-200 words)",
      "duration_seconds": 5
    }
  ]
}

Requirements:
- Return 3-10 scenes
- Each scene should have clear narration and visual description
- duration_seconds should be between 3-15
- Return ONLY the JSON, no markdown, no code blocks`

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.PERPLEXITY_MODEL || 'llama-3.1-sonar-large-128k-online',
        messages: [
          {
            role: 'system',
            content: 'You are a creative story generator. Always return valid JSON only, no markdown formatting.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 4000,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Perplexity API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    const rawResponse = data.choices[0]?.message?.content || ''

    // Repair function for validation
    const repairPrompt = async (error: string): Promise<string> => {
      const repairResponse = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.PERPLEXITY_MODEL || 'llama-3.1-sonar-large-128k-online',
          messages: [
            {
              role: 'system',
              content: 'Fix the JSON to match the required schema. Return ONLY valid JSON.',
            },
            {
              role: 'user',
              content: `Previous response had error: ${error}\n\nPrevious response: ${rawResponse}\n\nFix it to match the schema exactly.`,
            },
          ],
          temperature: 0.3,
          max_tokens: 4000,
        }),
      })

      if (!repairResponse.ok) {
        throw new Error('Repair request failed')
      }

      const repairData = await repairResponse.json()
      return repairData.choices[0]?.message?.content || ''
    }

    const validation = await validateStoryGeneration(rawResponse, repairPrompt)

    if (!validation.success) {
      throw new Error(`Story generation validation failed: ${validation.error}`)
    }

    return validation.data
  }
}

// LLM adapter with fallback
export class FallbackLLMAdapter implements LLMAdapter {
  private primary: LLMAdapter
  private fallback: LLMAdapter | null
  private maxRetries: number

  constructor(primary: LLMAdapter, fallback: LLMAdapter | null = null, maxRetries: number = 2) {
    this.primary = primary
    this.fallback = fallback
    this.maxRetries = maxRetries
  }

  async generateStory(topic: string): Promise<StoryGeneration> {
    let lastError: Error | null = null

    // Try primary with retries
    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        return await this.primary.generateStory(topic)
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error))
        // Exponential backoff
        if (attempt < this.maxRetries - 1) {
          await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000))
        }
      }
    }

    // Try fallback if available
    if (this.fallback) {
      try {
        return await this.fallback.generateStory(topic)
      } catch (error) {
        throw new Error(`Both primary and fallback LLM providers failed. Primary: ${lastError?.message}, Fallback: ${error}`)
      }
    }

    throw lastError || new Error('LLM generation failed')
  }
}

// Mino LLM Adapter (for generation only)
export class MinoLLMAdapter implements LLMAdapter {
  private mino: MinoProvider

  constructor() {
    this.mino = new MinoProvider()
  }

  async generateStory(topic: string, template?: string): Promise<StoryGeneration> {
    validateProvider('mino', 'generation') // Always allowed
    
    const rawResponse = await this.mino.generateStory(topic, template)
    
    // Repair function for validation
    const repairPrompt = async (error: string): Promise<string> => {
      const repaired = await this.mino.editText(
        rawResponse,
        `Fix the JSON to match the required schema. Error: ${error}`
      )
      return repaired
    }

    const validation = await validateStoryGeneration(rawResponse, repairPrompt)

    if (!validation.success) {
      throw new Error(`Story generation validation failed: ${validation.error}`)
    }

    return validation.data
  }
}

// Factory function
export function createLLMAdapter(): LLMAdapter {
  const env = getEnv()
  const provider = env.LLM_PROVIDER || 'mino'
  
  // Force mock mode if explicitly set or in test environment
  if (process.env.NODE_ENV === 'test' || provider === 'mock' || process.env.FORCE_MOCK_ADAPTERS === 'true') {
    return new MockLLMAdapter()
  }

  // In development, fall back to mock if API key is missing
  if (process.env.NODE_ENV === 'development' && !env.MINO_API_KEY) {
    console.warn('MINO_API_KEY not set, using MockLLMAdapter in development')
    return new MockLLMAdapter()
  }

  // Enforce Mino for generation
  validateProvider(provider, 'generation')

  if (provider === 'mino') {
    try {
      const minoAdapter = new MinoLLMAdapter()
      // Wrap in FallbackLLMAdapter with MockLLMAdapter as fallback (development only)
      if (process.env.NODE_ENV === 'development') {
        const mockAdapter = new MockLLMAdapter()
        return new FallbackLLMAdapter(minoAdapter, mockAdapter, 1)
      }
      return minoAdapter
    } catch (error) {
      // In development, fall back to mock if adapter creation fails
      if (process.env.NODE_ENV === 'development') {
        console.warn('Failed to create MinoLLMAdapter, using MockLLMAdapter:', error)
        return new MockLLMAdapter()
      }
      throw error
    }
  }

  // Fallback to OpenAI if Mino not available (for migration)
  if (provider === 'openai' && env.LLM_API_KEY) {
    try {
      return new OpenAILLMAdapter()
    } catch (error) {
      // In development, fall back to mock if adapter creation fails
      if (process.env.NODE_ENV === 'development') {
        console.warn('Failed to create OpenAILLMAdapter, using MockLLMAdapter:', error)
        return new MockLLMAdapter()
      }
      throw error
    }
  }

  throw new Error(`Unsupported LLM provider: ${provider}. Use 'mino' for generation.`)
}
