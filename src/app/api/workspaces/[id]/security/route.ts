import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { z } from 'zod'

const UpdateSecuritySchema = z.object({
  ipAllowlist: z.array(z.string()).optional(),
  requireMFA: z.boolean().optional(),
  sessionTimeout: z.number().int().positive().optional(),
})

// GET /api/workspaces/:id/security
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'OWNER')

    const settings = await prisma.workspaceSecuritySettings.findUnique({
      where: { workspaceId },
    })

    if (!settings) {
      // Create default settings
      const newSettings = await prisma.workspaceSecuritySettings.create({
        data: {
          workspaceId,
          ipAllowlist: [],
          requireMFA: false,
        },
      })
      return NextResponse.json(newSettings)
    }

    return NextResponse.json(settings)
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching security settings:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PATCH /api/workspaces/:id/security
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'OWNER')

    const body = await request.json()
    const updates = UpdateSecuritySchema.parse(body)

    const settings = await prisma.workspaceSecuritySettings.upsert({
      where: { workspaceId },
      update: updates,
      create: {
        workspaceId,
        ...updates,
        ipAllowlist: updates.ipAllowlist || [],
        requireMFA: updates.requireMFA || false,
      },
    })

    return NextResponse.json(settings)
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

    console.error('Error updating security settings:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
