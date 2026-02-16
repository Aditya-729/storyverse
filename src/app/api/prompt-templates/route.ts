import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { z } from 'zod'

const CreateTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  basePrompt: z.string().min(1),
  variables: z.record(z.any()).optional(),
  tags: z.array(z.string()).optional(),
})

// GET /api/prompt-templates
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth()
    const searchParams = request.nextUrl.searchParams
    const workspaceId = searchParams.get('workspaceId')
    const tag = searchParams.get('tag')

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId required' }, { status: 400 })
    }

    await requireWorkspaceAccess(user.id, workspaceId, 'VIEWER')

    const templates = await prisma.promptTemplate.findMany({
      where: {
        workspaceId,
        isActive: true,
        ...(tag && { tags: { has: tag } }),
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(templates)
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching templates:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/prompt-templates
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await request.json()
    const { name, description, basePrompt, variables, tags, workspaceId } = CreateTemplateSchema.extend({
      workspaceId: z.string(),
    }).parse(body)

    await requireWorkspaceAccess(user.id, workspaceId, 'EDITOR')

    const template = await prisma.promptTemplate.create({
      data: {
        workspaceId,
        name,
        description: description || null,
        basePrompt,
        variables: variables || {},
        tags: tags || [],
        createdBy: user.id,
      },
    })

    return NextResponse.json(template, { status: 201 })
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

    console.error('Error creating template:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
