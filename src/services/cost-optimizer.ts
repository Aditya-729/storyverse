import { prisma } from '@/lib/prisma'
import { getEnv } from '@/lib/env'

export class CostOptimizationAgent {
  private perplexityApiKey: string
  private baseUrl: string

  constructor() {
    const env = getEnv()
    this.perplexityApiKey = env.PERPLEXITY_API_KEY
    this.baseUrl = process.env.PERPLEXITY_BASE_URL || 'https://api.perplexity.ai'
  }

  async analyzeWorkspace(workspaceId: string): Promise<void> {
    // Analyze expensive workflows
    const expensiveWorkflows = await prisma.usageEvent.findMany({
      where: {
        story: {
          workspaceId,
        },
        cost: {
          gt: 0.1, // More than $0.10
        },
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        },
      },
      include: {
        story: true,
      },
      orderBy: { cost: 'desc' },
      take: 10,
    })

    // Use Perplexity to generate intelligent suggestions
    for (const event of expensiveWorkflows) {
      try {
        const analysisPrompt = `Analyze this workflow cost and suggest optimizations:
Step: ${event.stepType}
Cost: $${event.cost?.toFixed(2)}
Story: ${event.story?.topic || 'Unknown'}

Provide a brief suggestion for cost reduction.`

        const response = await fetch(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.perplexityApiKey}`,
          },
          body: JSON.stringify({
            model: 'llama-3.1-sonar-large-128k-online',
            messages: [
              {
                role: 'system',
                content: 'You are a cost optimization advisor. Provide brief, actionable suggestions.',
              },
              {
                role: 'user',
                content: analysisPrompt,
              },
            ],
            max_tokens: 200,
          }),
          signal: AbortSignal.timeout(30000),
        })

        let suggestion = `This workflow cost $${event.cost?.toFixed(2)}. Consider switching to a cheaper provider.`
        if (response.ok) {
          const data = await response.json()
          suggestion = data.choices[0]?.message?.content || suggestion
        }

        await prisma.costOptimizationSuggestion.upsert({
          where: {
            id: `expensive-${event.id}`,
          },
          update: {},
          create: {
            workspaceId,
            storyId: event.storyId,
            type: 'provider_switch',
            title: `High cost detected for story: ${event.story?.topic || 'Unknown'}`,
            description: suggestion,
            estimatedSavings: (event.cost || 0) * 0.3,
            metadata: {
              eventId: event.id,
              stepType: event.stepType,
              cost: event.cost,
            },
          },
        })
      } catch (error) {
        console.error('Error generating cost suggestion:', error)
        // Fallback to simple suggestion
        await prisma.costOptimizationSuggestion.upsert({
          where: {
            id: `expensive-${event.id}`,
          },
          update: {},
          create: {
            workspaceId,
            storyId: event.storyId,
            type: 'provider_switch',
            title: `High cost detected for story: ${event.story?.topic || 'Unknown'}`,
            description: `This workflow cost $${event.cost?.toFixed(2)}. Consider switching to a cheaper provider.`,
            estimatedSavings: (event.cost || 0) * 0.3,
            metadata: {
              eventId: event.id,
              stepType: event.stepType,
              cost: event.cost,
            },
          },
        })
      }
    }

    // Detect repeated regenerations
    const regenerations = await prisma.assetLineage.findMany({
      where: {
        parentAsset: {
          story: {
            workspaceId,
          },
        },
        reason: 'REGENERATED',
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        },
      },
      include: {
        parentAsset: {
          include: {
            story: true,
          },
        },
      },
    })

    // Group by story
    const regenByStory = regenerations.reduce((acc, r) => {
      const storyId = r.parentAsset.storyId
      acc[storyId] = (acc[storyId] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    for (const [storyId, count] of Object.entries(regenByStory)) {
      if (count > 3) {
        await prisma.costOptimizationSuggestion.upsert({
          where: {
            id: `regen-${storyId}`,
          },
          update: {},
          create: {
            workspaceId,
            storyId,
            type: 'regeneration_reduction',
            title: `High regeneration frequency detected`,
            description: `This story has ${count} regenerations. Consider improving initial prompts to reduce regenerations.`,
            estimatedSavings: count * 0.05, // Estimate $0.05 per regeneration saved
            metadata: {
              regenerationCount: count,
            },
          },
        })
      }
    }
  }
}
