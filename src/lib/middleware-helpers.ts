import { NextRequest } from 'next/server'
import { requireAuth } from './auth'
import { generateRequestId } from './request-id'
import { logAuditEvent } from './audit'

export interface RequestContext {
  requestId: string
  userId?: string
  workspaceId?: string
}

export async function createRequestContext(request: NextRequest): Promise<RequestContext> {
  const requestId = request.headers.get('x-request-id') || generateRequestId()
  
  let userId: string | undefined
  let workspaceId: string | undefined

  try {
    const user = await requireAuth()
    userId = user.id
  } catch {
    // Not authenticated - public route
  }

  // Extract workspace ID from path if present
  const pathMatch = request.nextUrl.pathname.match(/\/workspaces\/([^/]+)/)
  if (pathMatch) {
    workspaceId = pathMatch[1]
  }

  return { requestId, userId, workspaceId }
}

export async function auditApiCall(
  request: NextRequest,
  action: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const context = await createRequestContext(request)
    if (context.userId) {
      await logAuditEvent({
        actorUserId: context.userId,
        workspaceId: context.workspaceId,
        action,
        metadata: {
          requestId: context.requestId,
          method: request.method,
          path: request.nextUrl.pathname,
          ...metadata,
        },
      })
    }
  } catch (error) {
    // Don't fail request if audit fails
    console.error('Audit logging failed:', error)
  }
}
