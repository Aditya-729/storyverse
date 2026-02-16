export interface ModerationResult {
  approved: boolean
  reason?: string
  categories?: string[]
}

export async function moderateContent(text: string): Promise<ModerationResult> {
  // Simple keyword-based moderation (replace with actual moderation service)
  const blockedTerms = [
    'violence',
    'hate',
    'harassment',
    // Add more terms as needed
  ]

  const lowerText = text.toLowerCase()
  const foundTerms = blockedTerms.filter((term) => lowerText.includes(term))

  if (foundTerms.length > 0) {
    return {
      approved: false,
      reason: `Content contains prohibited terms: ${foundTerms.join(', ')}`,
      categories: foundTerms,
    }
  }

  // OpenAI moderation API integration (optional)
  if (process.env.OPENAI_MODERATION_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_MODERATION_API_KEY}`,
        },
        body: JSON.stringify({ input: text }),
      })

      const data = await response.json()
      const result = data.results[0]

      if (result.flagged) {
        return {
          approved: false,
          reason: 'Content flagged by moderation service',
          categories: Object.keys(result.categories).filter(
            (key) => result.categories[key]
          ),
        }
      }
    } catch (error) {
      console.error('Moderation API error:', error)
      // Fail open - allow content if moderation service fails
    }
  }

  return { approved: true }
}
