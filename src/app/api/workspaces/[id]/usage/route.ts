import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'

// GET /api/workspaces/:id/usage
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'VIEWER')

    const searchParams = request.nextUrl.searchParams
    const days = parseInt(searchParams.get('days') || '30', 10)
    const since = new Date()
    since.setDate(since.getDate() - days)

    const events = await prisma.workspaceUsageEvent.findMany({
      where: {
        workspaceId,
        createdAt: { gte: since },
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    })

    const totalCost = events.reduce((sum, e) => sum + (e.cost || 0), 0)
    const byStepType = events.reduce((acc, e) => {
      acc[e.stepType] = (acc[e.stepType] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return NextResponse.json({
      totalEvents: events.length,
      totalCost,
      byStepType,
      events: events.slice(0, 100),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching usage:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
