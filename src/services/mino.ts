import { getEnv } from '@/lib/env'

export interface MinoAdapter {
  generateStory(topic: string, template?: string): Promise<any>
  generateImage(prompt: string): Promise<Buffer>
  generateAudio(text: string): Promise<Buffer>
  editText(text: string, instruction: string): Promise<string>
}

export class MinoProvider implements MinoAdapter {
  private apiKey: string
  private baseUrl: string

  constructor() {
    const env = getEnv()
    this.apiKey = env.MINO_API_KEY
    this.baseUrl = process.env.MINO_BASE_URL || 'https://api.mino.ai/v1'
    
    if (!this.apiKey) {
      throw new Error('MINO_API_KEY is required')
    }
  }

  async generateStory(topic: string, template?: string): Promise<any> {
    const prompt = template 
      ? template.replace('{topic}', topic)
      : `Generate a complete story based on the topic: "${topic}"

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
        model: process.env.MINO_MODEL || 'mino-story',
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
      signal: AbortSignal.timeout(60000), // 60s timeout
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Mino API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    return data.choices[0]?.message?.content || ''
  }

  async generateImage(prompt: string): Promise<Buffer> {
    const response = await fetch(`${this.baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        prompt: prompt,
        n: 1,
        size: '1024x1024',
      }),
      signal: AbortSignal.timeout(120000), // 2min timeout
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Mino image API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    const imageUrl = data.data[0]?.url || data.url

    if (!imageUrl) {
      throw new Error('No image URL in Mino response')
    }

    const imageResponse = await fetch(imageUrl, {
      signal: AbortSignal.timeout(30000),
    })
    if (!imageResponse.ok) {
      throw new Error(`Failed to download image: ${imageResponse.status}`)
    }

    const arrayBuffer = await imageResponse.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }

  async generateAudio(text: string): Promise<Buffer> {
    const response = await fetch(`${this.baseUrl}/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        input: text,
        voice: process.env.MINO_VOICE || 'default',
      }),
      signal: AbortSignal.timeout(120000),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Mino audio API error: ${response.status} ${error}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }

  async editText(text: string, instruction: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.MINO_MODEL || 'mino-story',
        messages: [
          {
            role: 'system',
            content: 'You are a text editor. Edit the given text according to the instruction. Return only the edited text, no explanations.',
          },
          {
            role: 'user',
            content: `Original text: ${text}\n\nInstruction: ${instruction}\n\nReturn the edited text:`,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
      signal: AbortSignal.timeout(60000),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Mino edit API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    return data.choices[0]?.message?.content || text
  }
}
