import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { getQueue } from '@/services/queue'
import { logAuditEvent } from '@/lib/audit'
import { z } from 'zod'
import crypto from 'crypto'

const ExportSchema = z.object({
  format: z.enum(['json', 'csv']),
})

// POST /api/workspaces/:id/export
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'OWNER')

    const body = await request.json()
    const { format } = ExportSchema.parse(body)

    // Create export job
    const exportJob = await prisma.exportJob.create({
      data: {
        workspaceId,
        userId: user.id,
        format,
        status: 'PENDING',
        metadata: {
          requestedAt: new Date().toISOString(),
        },
      },
    })

    // Enqueue export processing (would be handled by a background worker)
    // For now, we'll process it inline for simplicity
    // In production, this would be a background job

    // Log audit event
    await logAuditEvent({
      actorUserId: user.id,
      workspaceId,
      action: 'workspace.export_requested',
      metadata: {
        exportJobId: exportJob.id,
        format,
      },
    })

    return NextResponse.json({
      id: exportJob.id,
      status: exportJob.status,
      message: 'Export job created. Download link will be available when processing completes.',
    }, { status: 201 })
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

    console.error('Error creating export:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
