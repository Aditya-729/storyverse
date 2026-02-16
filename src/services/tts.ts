export interface TTSAdapter {
  generateAudio(text: string): Promise<Buffer>
}

// ElevenLabs implementation
export class ElevenLabsTTSAdapter implements TTSAdapter {
  private apiKey: string
  private baseUrl: string
  private voiceId: string

  constructor() {
    this.apiKey = process.env.TTS_API_KEY || ''
    this.baseUrl = process.env.TTS_BASE_URL || 'https://api.elevenlabs.io/v1'
    this.voiceId = process.env.TTS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM' // Default voice
    
    if (!this.apiKey) {
      throw new Error('TTS_API_KEY is required')
    }
  }

  async generateAudio(text: string): Promise<Buffer> {
    const response = await fetch(
      `${this.baseUrl}/text-to-speech/${this.voiceId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey,
        },
        body: JSON.stringify({
          text: text,
          model_id: process.env.TTS_MODEL || 'eleven_monolingual_v1',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        }),
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`TTS API error: ${response.status} ${error}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }
}

// OpenAI TTS implementation
export class OpenAITTSAdapter implements TTSAdapter {
  private apiKey: string
  private baseUrl: string

  constructor() {
    this.apiKey = process.env.TTS_API_KEY || process.env.LLM_API_KEY || ''
    this.baseUrl = process.env.TTS_BASE_URL || 'https://api.openai.com/v1'
    
    if (!this.apiKey) {
      throw new Error('TTS_API_KEY or LLM_API_KEY is required')
    }
  }

  async generateAudio(text: string): Promise<Buffer> {
    const response = await fetch(`${this.baseUrl}/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.TTS_MODEL || 'tts-1',
        input: text,
        voice: process.env.TTS_VOICE || 'alloy',
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`TTS API error: ${response.status} ${error}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }
}

// Mock implementation for testing
export class MockTTSAdapter implements TTSAdapter {
  async generateAudio(text: string): Promise<Buffer> {
    // Return minimal WAV file header (silence)
    const wavHeader = Buffer.alloc(44)
    wavHeader.write('RIFF', 0)
    wavHeader.writeUInt32LE(36, 4)
    wavHeader.write('WAVE', 8)
    wavHeader.write('fmt ', 12)
    wavHeader.writeUInt32LE(16, 16)
    wavHeader.writeUInt16LE(1, 20)
    wavHeader.writeUInt16LE(1, 22)
    wavHeader.writeUInt32LE(22050, 24)
    wavHeader.writeUInt32LE(22050, 28)
    wavHeader.writeUInt16LE(1, 32)
    wavHeader.writeUInt16LE(8, 34)
    wavHeader.write('data', 36)
    wavHeader.writeUInt32LE(0, 40)
    return wavHeader
  }
}

// Factory function
export function createTTSAdapter(): TTSAdapter {
  const provider = process.env.TTS_PROVIDER || 'elevenlabs'
  
  if (process.env.NODE_ENV === 'test' || provider === 'mock') {
    return new MockTTSAdapter()
  }

  // In development, fall back to mock if API key is missing
  if (process.env.NODE_ENV === 'development') {
    const hasApiKey = process.env.TTS_API_KEY || process.env.LLM_API_KEY
    if (!hasApiKey) {
      console.warn('TTS_API_KEY not set, using MockTTSAdapter in development')
      return new MockTTSAdapter()
    }
  }

  if (provider === 'elevenlabs') {
    try {
      return new ElevenLabsTTSAdapter()
    } catch (error) {
      // In development, fall back to mock if adapter creation fails
      if (process.env.NODE_ENV === 'development') {
        console.warn('Failed to create ElevenLabsTTSAdapter, using MockTTSAdapter:', error)
        return new MockTTSAdapter()
      }
      throw error
    }
  }

  if (provider === 'openai') {
    try {
      return new OpenAITTSAdapter()
    } catch (error) {
      // In development, fall back to mock if adapter creation fails
      if (process.env.NODE_ENV === 'development') {
        console.warn('Failed to create OpenAITTSAdapter, using MockTTSAdapter:', error)
        return new MockTTSAdapter()
      }
      throw error
    }
  }

  throw new Error(`Unsupported TTS provider: ${provider}`)
}
