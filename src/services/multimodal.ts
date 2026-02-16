export interface MultimodalIndexResult {
  indexId: string
  success: boolean
  error?: string
}

export interface MultimodalSearchResult {
  storyId: string
  sceneId?: string
  assetId: string
  similarity: number
  metadata?: Record<string, any>
}

export interface MultimodalAdapter {
  indexImage(imageBuffer: Buffer, metadata: Record<string, any>): Promise<MultimodalIndexResult>
  indexAudio(audioBuffer: Buffer, metadata: Record<string, any>): Promise<MultimodalIndexResult>
  indexVideo(videoBuffer: Buffer, metadata: Record<string, any>): Promise<MultimodalIndexResult>
  searchByImage(imageBuffer: Buffer, limit?: number): Promise<MultimodalSearchResult[]>
  searchByText(query: string, limit?: number): Promise<MultimodalSearchResult[]>
  searchByAudio(audioBuffer: Buffer, limit?: number): Promise<MultimodalSearchResult[]>
}

// Mock implementation (replace with actual Mino stack or other provider)
export class MockMultimodalAdapter implements MultimodalAdapter {
  private indexes: Map<string, { type: string; metadata: any }> = new Map()

  async indexImage(imageBuffer: Buffer, metadata: Record<string, any>): Promise<MultimodalIndexResult> {
    const indexId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.indexes.set(indexId, { type: 'image', metadata })
    return { indexId, success: true }
  }

  async indexAudio(audioBuffer: Buffer, metadata: Record<string, any>): Promise<MultimodalIndexResult> {
    const indexId = `audio_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.indexes.set(indexId, { type: 'audio', metadata })
    return { indexId, success: true }
  }

  async indexVideo(videoBuffer: Buffer, metadata: Record<string, any>): Promise<MultimodalIndexResult> {
    const indexId = `video_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.indexes.set(indexId, { type: 'video', metadata })
    return { indexId, success: true }
  }

  async searchByImage(imageBuffer: Buffer, limit: number = 10): Promise<MultimodalSearchResult[]> {
    // Mock search - return random results
    return Array.from({ length: Math.min(limit, 5) }, (_, i) => ({
      storyId: `story_${i}`,
      sceneId: `scene_${i}`,
      assetId: `asset_${i}`,
      similarity: 0.8 - i * 0.1,
    }))
  }

  async searchByText(query: string, limit: number = 10): Promise<MultimodalSearchResult[]> {
    // Mock search
    return Array.from({ length: Math.min(limit, 5) }, (_, i) => ({
      storyId: `story_${i}`,
      sceneId: `scene_${i}`,
      assetId: `asset_${i}`,
      similarity: 0.9 - i * 0.1,
    }))
  }

  async searchByAudio(audioBuffer: Buffer, limit: number = 10): Promise<MultimodalSearchResult[]> {
    // Mock search
    return Array.from({ length: Math.min(limit, 5) }, (_, i) => ({
      storyId: `story_${i}`,
      sceneId: `scene_${i}`,
      assetId: `asset_${i}`,
      similarity: 0.85 - i * 0.1,
    }))
  }
}

// Factory function
export function createMultimodalAdapter(): MultimodalAdapter {
  const provider = process.env.MULTIMODAL_PROVIDER || 'mock'
  
  if (provider === 'mock' || process.env.NODE_ENV === 'test') {
    return new MockMultimodalAdapter()
  }

  // Add other providers here (Mino stack, etc.)
  throw new Error(`Unsupported multimodal provider: ${provider}`)
}
