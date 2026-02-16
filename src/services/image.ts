import { getEnv } from '@/lib/env'
import { MinoProvider } from './mino'

export interface ImageAdapter {
  generateImage(prompt: string): Promise<Buffer>
}

// OpenAI DALL-E implementation
export class OpenAIImageAdapter implements ImageAdapter {
  private apiKey: string
  private baseUrl: string

  constructor() {
    this.apiKey = process.env.IMAGE_API_KEY || process.env.LLM_API_KEY || ''
    this.baseUrl = process.env.IMAGE_BASE_URL || 'https://api.openai.com/v1'
    
    if (!this.apiKey) {
      throw new Error('IMAGE_API_KEY or LLM_API_KEY is required')
    }
  }

  async generateImage(prompt: string): Promise<Buffer> {
    const response = await fetch(`${this.baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.IMAGE_MODEL || 'dall-e-3',
        prompt: prompt,
        n: 1,
        size: '1024x1024',
        quality: 'standard',
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Image generation API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    const imageUrl = data.data[0]?.url

    if (!imageUrl) {
      throw new Error('No image URL in response')
    }

    // Download the image
    const imageResponse = await fetch(imageUrl)
    if (!imageResponse.ok) {
      throw new Error(`Failed to download image: ${imageResponse.status}`)
    }

    const arrayBuffer = await imageResponse.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }
}

// Mock implementation for testing
export class MockImageAdapter implements ImageAdapter {
  async generateImage(prompt: string): Promise<Buffer> {
    // Return a minimal 1x1 PNG
    const base64PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    return Buffer.from(base64PNG, 'base64')
  }
}

// Mino Image Adapter
export class MinoImageAdapter implements ImageAdapter {
  private mino: MinoProvider

  constructor() {
    this.mino = new MinoProvider()
  }

  async generateImage(prompt: string): Promise<Buffer> {
    return this.mino.generateImage(prompt)
  }
}

// Factory function
export function createImageAdapter(): ImageAdapter {
  const env = getEnv()
  const provider = env.IMAGE_PROVIDER || 'mino'
  
  if (process.env.NODE_ENV === 'test' || provider === 'mock') {
    return new MockImageAdapter()
  }

  // In development, fall back to mock if API key is missing
  if (process.env.NODE_ENV === 'development' && !env.MINO_API_KEY) {
    console.warn('MINO_API_KEY not set, using MockImageAdapter in development')
    return new MockImageAdapter()
  }

  if (provider === 'mino') {
    try {
      return new MinoImageAdapter()
    } catch (error) {
      // In development, fall back to mock if adapter creation fails
      if (process.env.NODE_ENV === 'development') {
        console.warn('Failed to create MinoImageAdapter, using MockImageAdapter:', error)
        return new MockImageAdapter()
      }
      throw error
    }
  }

  // Fallback for migration
  if (provider === 'openai' && env.IMAGE_API_KEY) {
    try {
      return new OpenAIImageAdapter()
    } catch (error) {
      // In development, fall back to mock if adapter creation fails
      if (process.env.NODE_ENV === 'development') {
        console.warn('Failed to create OpenAIImageAdapter, using MockImageAdapter:', error)
        return new MockImageAdapter()
      }
      throw error
    }
  }

  throw new Error(`Unsupported image provider: ${provider}. Use 'mino' for image generation.`)
}
