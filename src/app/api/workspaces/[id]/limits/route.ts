import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess, getWorkspacePermissions } from '@/lib/workspaces'

// GET /api/workspaces/:id/limits
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    const role = await requireWorkspaceAccess(user.id, workspaceId, 'VIEWER')
    const permissions = getWorkspacePermissions(role)

    const quota = await prisma.workspaceQuota.findUnique({
      where: { workspaceId },
    })

    if (!quota) {
      return NextResponse.json({
        limits: {
          stories: 100,
          scenes: 500,
          audioSeconds: 3000,
        },
        current: {
          stories: 0,
          scenes: 0,
          audioSeconds: 0,
        },
        permissions,
      })
    }

    const limits = quota.quotaLimit as any

    return NextResponse.json({
      limits: {
        stories: limits.stories || 100,
        scenes: limits.scenes || 500,
        audioSeconds: limits.audioSeconds || 3000,
      },
      current: {
        stories: quota.storiesCreated,
        scenes: quota.scenesGenerated,
        audioSeconds: quota.audioSecondsGenerated,
      },
      permissions,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching limits:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
