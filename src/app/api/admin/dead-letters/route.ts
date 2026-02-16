import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

// GET /api/admin/dead-letters
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth()

    // Check if admin (simplified - add proper admin check)
    const isAdmin = user.email?.endsWith('@admin.storyverse.com') || false
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const errorType = searchParams.get('errorType')
    const limit = parseInt(searchParams.get('limit') || '100', 10)

    const deadLetters = await prisma.deadLetterJob.findMany({
      where: {
        ...(errorType && { errorType: errorType as any }),
        resolvedAt: null,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    return NextResponse.json({ deadLetters })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching dead letters:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
