import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getUsageStats } from '@/lib/usage-tracking'
import { prisma } from '@/lib/prisma'

// GET /api/admin/usage
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth()

    // Check if user is admin (simplified - add proper admin check)
    const isAdmin = user.email?.endsWith('@admin.storyverse.com') || false

    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')
    const days = parseInt(searchParams.get('days') || '30', 10)

    if (userId) {
      const stats = await getUsageStats(userId, days)
      return NextResponse.json(stats)
    }

    // Get all users' usage
    const allEvents = await prisma.usageEvent.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    })

    const totalCost = allEvents.reduce((sum, e) => sum + (e.cost || 0), 0)
    const byUser = allEvents.reduce((acc, e) => {
      const userId = e.userId
      if (!acc[userId]) {
        acc[userId] = {
          user: e.user,
          events: 0,
          cost: 0,
        }
      }
      acc[userId].events++
      acc[userId].cost += e.cost || 0
      return acc
    }, {} as Record<string, any>)

    return NextResponse.json({
      totalEvents: allEvents.length,
      totalCost,
      byUser: Object.values(byUser),
      events: allEvents.slice(0, 100),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching usage stats:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
