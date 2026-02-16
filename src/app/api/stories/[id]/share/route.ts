import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import crypto from 'crypto'

// POST /api/stories/:id/share
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const storyId = params.id

    // Verify story ownership
    const story = await prisma.story.findUnique({
      where: { id: storyId },
    })

    if (!story) {
      return NextResponse.json({ error: 'Story not found' }, { status: 404 })
    }

    if (story.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Generate unique token
    const token = crypto.randomBytes(32).toString('base64url')

    // Parse expiration from request (optional)
    const body = await request.json().catch(() => ({}))
    const expiresAt = body.expiresAt
      ? new Date(body.expiresAt)
      : null

    // Create share link
    const share = await prisma.storyShare.create({
      data: {
        storyId,
        userId: user.id,
        token,
        expiresAt,
      },
    })

    return NextResponse.json({
      token: share.token,
      url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/s/${share.token}`,
      expiresAt: share.expiresAt,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error creating share link:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
