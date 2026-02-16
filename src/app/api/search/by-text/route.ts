import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createMultimodalAdapter } from '@/services/multimodal'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const SearchSchema = z.object({
  query: z.string().min(1).max(500),
  limit: z.number().int().positive().max(50).optional().default(20),
})

// POST /api/search/by-text
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()

    const body = await request.json()
    const { query, limit } = SearchSchema.parse(body)

    const adapter = createMultimodalAdapter()
    const results = await adapter.searchByText(query, limit)

    // Get story details for results
    const storyIds = [...new Set(results.map((r) => r.storyId))]
    const stories = await prisma.story.findMany({
      where: {
        id: { in: storyIds },
        userId: user.id,
      },
      select: {
        id: true,
        title: true,
        topic: true,
      },
    })

    const storyMap = new Map(stories.map((s) => [s.id, s]))

    const enrichedResults = results
      .filter((r) => storyMap.has(r.storyId))
      .map((r) => ({
        ...r,
        story: storyMap.get(r.storyId),
      }))

    return NextResponse.json({ results: enrichedResults })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error searching by text:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
