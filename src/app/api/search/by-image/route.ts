import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createMultimodalAdapter } from '@/services/multimodal'
import { prisma } from '@/lib/prisma'

// POST /api/search/by-image
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()

    const formData = await request.formData()
    const file = formData.get('image') as File

    if (!file) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const imageBuffer = Buffer.from(arrayBuffer)

    const adapter = createMultimodalAdapter()
    const results = await adapter.searchByImage(imageBuffer, 20)

    // Get story details for results
    const storyIds = [...new Set(results.map((r) => r.storyId))]
    const stories = await prisma.story.findMany({
      where: {
        id: { in: storyIds },
        userId: user.id, // Only user's own stories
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
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error searching by image:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
