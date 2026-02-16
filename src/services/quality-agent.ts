import { prisma } from '@/lib/prisma'
import { getEnv } from '@/lib/env'

export interface QualityScores {
  coherence: number
  pacing: number
  character: number
  continuity: number
  narration: number
  overall: number
}

export interface QualityReview {
  scores: QualityScores
  feedback: string
  suggestedEdits: Array<{
    sceneId: string
    suggestion: string
    reason: string
  }>
}

export class StoryQualityAgent {
  private perplexityApiKey: string
  private baseUrl: string

  constructor() {
    const env = getEnv()
    this.perplexityApiKey = env.PERPLEXITY_API_KEY
    this.baseUrl = process.env.PERPLEXITY_BASE_URL || 'https://api.perplexity.ai'
    
    if (!this.perplexityApiKey) {
      throw new Error('PERPLEXITY_API_KEY is required for quality reviews')
    }
  }

  async reviewStory(storyId: string): Promise<QualityReview> {
    const story = await prisma.story.findUnique({
      where: { id: storyId },
      include: {
        scenes: {
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!story || !story.fullStoryText) {
      throw new Error('Story not found or not generated yet')
    }

    const prompt = `You are a story quality reviewer. Analyze the following story and provide detailed feedback.

Story Title: ${story.title || 'Untitled'}
Full Story: ${story.fullStoryText}

Scenes:
${story.scenes.map((s, i) => `${i + 1}. ${s.narration || 'No narration'}`).join('\n')}

Evaluate the story on these dimensions (0-10 scale):
1. Coherence - Does the story flow logically?
2. Pacing - Is the pacing appropriate?
3. Character Consistency - Are characters consistent?
4. Scene Continuity - Do scenes connect well?
5. Narration Quality - Is the narration clear and engaging?

Return ONLY a valid JSON object with this structure:
{
  "scores": {
    "coherence": 8.5,
    "pacing": 7.0,
    "character": 9.0,
    "continuity": 8.0,
    "narration": 8.5,
    "overall": 8.2
  },
  "feedback": "Overall feedback text...",
  "suggestedEdits": [
    {
      "sceneId": "scene-id-1",
      "suggestion": "Consider adding more detail about...",
      "reason": "Improves coherence"
    }
  ]
}

Calculate overall as the average of the 5 scores.
Provide specific scene-level suggestions where improvements are needed.`

    try {
      // Use Perplexity for quality review (not generation)
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.perplexityApiKey}`,
        },
        body: JSON.stringify({
          model: process.env.PERPLEXITY_MODEL || 'llama-3.1-sonar-large-128k-online',
          messages: [
            {
              role: 'system',
              content: 'You are a story quality reviewer. Always return valid JSON only.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.3,
          max_tokens: 2000,
        }),
        signal: AbortSignal.timeout(60000),
      })

      if (!response.ok) {
        const error = await response.text()
        throw new Error(`Perplexity API error: ${response.status} ${error}`)
      }

      const data = await response.json()
      const reviewText = data.choices[0]?.message?.content || ''
      
      // Parse JSON from the review text
      let review: QualityReview
      try {
        const jsonMatch = reviewText.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          review = JSON.parse(jsonMatch[0])
        } else {
          throw new Error('No JSON found in response')
        }
      } catch {
        // Fallback: create a structured review from the text
        review = this.parseReviewFromText(reviewText, story.scenes)
      }

      // Save review
      await prisma.storyReview.upsert({
        where: { storyId },
        update: {
          coherenceScore: review.scores.coherence,
          pacingScore: review.scores.pacing,
          characterScore: review.scores.character,
          continuityScore: review.scores.continuity,
          narrationScore: review.scores.narration,
          overallScore: review.scores.overall,
          feedback: review.feedback,
          suggestedEdits: review.suggestedEdits,
        },
        create: {
          storyId,
          coherenceScore: review.scores.coherence,
          pacingScore: review.scores.pacing,
          characterScore: review.scores.character,
          continuityScore: review.scores.continuity,
          narrationScore: review.scores.narration,
          overallScore: review.scores.overall,
          feedback: review.feedback,
          suggestedEdits: review.suggestedEdits,
        },
      })

      return review
    } catch (error) {
      console.error('Quality review error:', error)
      throw error
    }
  }

  private parseReviewFromText(text: string, scenes: any[]): QualityReview {
    // Fallback parser - extract scores and feedback from text
    const scores: QualityScores = {
      coherence: 7.0,
      pacing: 7.0,
      character: 7.0,
      continuity: 7.0,
      narration: 7.0,
      overall: 7.0,
    }

    // Try to extract scores from text
    const scoreMatches = text.match(/(\w+):\s*(\d+\.?\d*)/gi)
    if (scoreMatches) {
      scoreMatches.forEach((match) => {
        const [key, value] = match.split(':').map((s) => s.trim())
        const numValue = parseFloat(value)
        if (!isNaN(numValue)) {
          const lowerKey = key.toLowerCase()
          if (lowerKey.includes('coherence')) scores.coherence = numValue
          else if (lowerKey.includes('pacing')) scores.pacing = numValue
          else if (lowerKey.includes('character')) scores.character = numValue
          else if (lowerKey.includes('continuity')) scores.continuity = numValue
          else if (lowerKey.includes('narration')) scores.narration = numValue
        }
      })
      scores.overall = (scores.coherence + scores.pacing + scores.character + scores.continuity + scores.narration) / 5
    }

    return {
      scores,
      feedback: text.substring(0, 500),
      suggestedEdits: scenes.slice(0, 2).map((s) => ({
        sceneId: s.id,
        suggestion: 'Consider reviewing this scene for improvements',
        reason: 'General quality improvement',
      })),
    }
  }
}
