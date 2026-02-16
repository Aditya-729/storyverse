import { prisma } from './prisma'

export type WorkspaceRole = 'OWNER' | 'EDITOR' | 'VIEWER'

export interface WorkspacePermission {
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  canApprove: boolean
  canRegenerate: boolean
  canView: boolean
}

export function getWorkspacePermissions(role: WorkspaceRole): WorkspacePermission {
  switch (role) {
    case 'OWNER':
      return {
        canCreate: true,
        canEdit: true,
        canDelete: true,
        canApprove: true,
        canRegenerate: true,
        canView: true,
      }
    case 'EDITOR':
      return {
        canCreate: true,
        canEdit: true,
        canDelete: false,
        canApprove: false,
        canRegenerate: true,
        canView: true,
      }
    case 'VIEWER':
      return {
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canApprove: false,
        canRegenerate: false,
        canView: true,
      }
  }
}

export async function getUserWorkspaceRole(
  userId: string,
  workspaceId: string
): Promise<WorkspaceRole | null> {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
  })

  if (!workspace) return null

  // Owner has all permissions
  if (workspace.ownerId === userId) {
    return 'OWNER'
  }

  const member = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId,
      },
    },
  })

  return member?.role || null
}

export async function requireWorkspaceAccess(
  userId: string,
  workspaceId: string,
  requiredRole?: WorkspaceRole
): Promise<WorkspaceRole> {
  const role = await getUserWorkspaceRole(userId, workspaceId)

  if (!role) {
    throw new Error('User is not a member of this workspace')
  }

  if (requiredRole) {
    const roleHierarchy: Record<WorkspaceRole, number> = {
      VIEWER: 1,
      EDITOR: 2,
      OWNER: 3,
    }

    if (roleHierarchy[role] < roleHierarchy[requiredRole]) {
      throw new Error(`Insufficient permissions. Required: ${requiredRole}, Current: ${role}`)
    }
  }

  return role
}

export async function createDefaultWorkspace(userId: string, name?: string): Promise<string> {
  const workspace = await prisma.workspace.create({
    data: {
      name: name || 'My Workspace',
      ownerId: userId,
    },
  })

  return workspace.id
}
