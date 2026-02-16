import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'

// GET /api/workspaces/:id/optimizations
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'VIEWER')

    const suggestions = await prisma.costOptimizationSuggestion.findMany({
      where: {
        workspaceId,
        isApplied: false,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    return NextResponse.json({
      suggestions: suggestions.map((s) => ({
        id: s.id,
        type: s.type,
        title: s.title,
        description: s.description,
        estimatedSavings: s.estimatedSavings,
        metadata: s.metadata,
        createdAt: s.createdAt,
      })),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching optimizations:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
