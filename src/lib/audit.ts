import { prisma } from './prisma'

export interface AuditLogData {
  actorUserId: string
  workspaceId?: string
  storyId?: string
  action: string
  metadata?: Record<string, any>
}

export async function logAuditEvent(data: AuditLogData): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: data.actorUserId,
        workspaceId: data.workspaceId || null,
        storyId: data.storyId || null,
        action: data.action,
        metadata: data.metadata || null,
      },
    })
  } catch (error) {
    // Don't fail the operation if audit logging fails
    console.error('Failed to log audit event:', error)
  }
}

export async function getAuditLogs(
  workspaceId?: string,
  storyId?: string,
  limit: number = 100
) {
  return prisma.auditLog.findMany({
    where: {
      workspaceId: workspaceId || undefined,
      storyId: storyId || undefined,
    },
    include: {
      actor: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
}
