import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/public/stories/:token
export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const token = params.token

    // Find share link
    const share = await prisma.storyShare.findUnique({
      where: { token },
      include: {
        story: {
          include: {
            scenes: {
              orderBy: { order: 'asc' },
              include: {
                assets: {
                  where: { isArchived: false },
                },
              },
            },
          },
        },
      },
    })

    if (!share) {
      return NextResponse.json({ error: 'Share link not found' }, { status: 404 })
    }

    // Check expiration
    if (share.expiresAt && new Date() > share.expiresAt) {
      return NextResponse.json({ error: 'Share link has expired' }, { status: 410 })
    }

    // Return story (read-only, no workflow state, no internal IDs, no prompts)
    const story = share.story

    return NextResponse.json({
      // Public-safe data only
      topic: story.topic,
      title: story.title,
      fullStoryText: story.fullStoryText,
      finalVideoUrl: story.finalVideoUrl,
      scenes: story.scenes.map((scene) => ({
        order: scene.order,
        narration: scene.narration,
        // DO NOT expose visualPrompt (internal)
        durationSeconds: scene.durationSeconds,
        assets: scene.assets.map((asset) => ({
          type: asset.type,
          publicUrl: asset.publicUrl,
          // DO NOT expose internal IDs or storage paths
        })),
      })),
    })
  } catch (error) {
    console.error('Error fetching public story:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
