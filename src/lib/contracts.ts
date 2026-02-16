import { z } from 'zod'

// LLM output contract - must be strictly validated
export const StoryGenerationSchema = z.object({
  title: z.string().min(1).max(200),
  story: z.string().min(100).max(10000),
  scenes: z.array(
    z.object({
      scene_number: z.number().int().positive(),
      narration: z.string().min(10).max(500),
      visual_prompt: z.string().min(10).max(500),
      duration_seconds: z.number().int().positive().max(30).default(5),
    })
  ).min(1).max(20),
})

export type StoryGeneration = z.infer<typeof StoryGenerationSchema>

// Validation with repair attempt
export async function validateStoryGeneration(
  rawResponse: string,
  repairPrompt?: (error: string) => Promise<string>
): Promise<{ success: true; data: StoryGeneration } | { success: false; error: string }> {
  try {
    // Try to parse JSON
    let parsed: unknown
    try {
      parsed = JSON.parse(rawResponse)
    } catch (parseError) {
      // If repair is available, try once
      if (repairPrompt) {
        try {
          const repaired = await repairPrompt(`Invalid JSON: ${parseError}`)
          parsed = JSON.parse(repaired)
        } catch {
          return { success: false, error: `JSON parse error: ${parseError}` }
        }
      } else {
        return { success: false, error: `JSON parse error: ${parseError}` }
      }
    }

    // Validate with Zod
    const result = StoryGenerationSchema.safeParse(parsed)
    if (result.success) {
      return { success: true, data: result.data }
    }

    // Try repair if available
    if (repairPrompt) {
      try {
        const repaired = await repairPrompt(`Schema validation error: ${result.error.message}`)
        const repairedParsed = JSON.parse(repaired)
        const repairedResult = StoryGenerationSchema.safeParse(repairedParsed)
        if (repairedResult.success) {
          return { success: true, data: repairedResult.data }
        }
      } catch {
        // Repair failed
      }
    }

    return { success: false, error: `Schema validation error: ${result.error.message}` }
  } catch (error) {
    return { success: false, error: `Unexpected error: ${error}` }
  }
}
