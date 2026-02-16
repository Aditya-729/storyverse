import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { randomBytes, createHash } from 'crypto'
import { z } from 'zod'
import { logAuditEvent } from '@/lib/audit'

const CreateApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  scopes: z.array(z.enum(['read', 'write', 'admin'])).min(1),
  expiresAt: z.string().datetime().optional(),
})

// GET /api/workspaces/:id/api-keys
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'VIEWER')

    const apiKeys = await prisma.workspaceApiKey.findMany({
      where: {
        workspaceId,
        isActive: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    // Don't return keyHash, only metadata
    return NextResponse.json(
      apiKeys.map((key) => ({
        id: key.id,
        name: key.name,
        scopes: key.scopes,
        lastUsedAt: key.lastUsedAt,
        expiresAt: key.expiresAt,
        createdAt: key.createdAt,
      }))
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching API keys:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/workspaces/:id/api-keys
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth()
    const workspaceId = params.id

    await requireWorkspaceAccess(user.id, workspaceId, 'OWNER')

    const body = await request.json()
    const { name, scopes, expiresAt } = CreateApiKeySchema.parse(body)

    // Generate API key
    const apiKey = `sv_${randomBytes(32).toString('base64url')}`
    const keyHash = createHash('sha256').update(apiKey).digest('hex')

    const dbKey = await prisma.workspaceApiKey.create({
      data: {
        workspaceId,
        name,
        keyHash,
        scopes,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        createdBy: user.id,
      },
    })

    // Log audit event
    await logAuditEvent({
      actorUserId: user.id,
      workspaceId,
      action: 'workspace.api_key_created',
      metadata: {
        apiKeyId: dbKey.id,
        name,
      },
    })

    // Return key only once (never again)
    return NextResponse.json(
      {
        id: dbKey.id,
        name: dbKey.name,
        apiKey, // Only returned on creation
        scopes: dbKey.scopes,
        expiresAt: dbKey.expiresAt,
        createdAt: dbKey.createdAt,
        warning: 'Save this API key now. It will not be shown again.',
      },
      { status: 201 }
    )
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

    console.error('Error creating API key:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
