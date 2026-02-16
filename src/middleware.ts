import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { generateRequestId } from '@/lib/request-id'

// Public routes that don't require auth
const PUBLIC_ROUTES = [
  '/api/public',
  '/s/', // Share links
  '/api/health',
  // Development-only test routes
  ...(process.env.NODE_ENV === 'development' ? ['/api/stories/test'] : []),
]

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Add request ID to headers
  const requestId = request.headers.get('x-request-id') || generateRequestId()
  const response = NextResponse.next()
  response.headers.set('x-request-id', requestId)

  // Check if route is public
  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route))

  if (isPublicRoute) {
    return response
  }

  // Protect workspace APIs
  const res = NextResponse.next()
  const supabase = createMiddlewareClient({ req: request, res })

  // Refresh session if expired
  const { data: { session } } = await supabase.auth.getSession()

  // If no session and trying to access protected route, redirect to login
  if (!session && pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return res
}

export const config = {
  matcher: [
    '/api/:path*',
    '/dashboard/:path*',
    '/settings/:path*',
    '/stories/:path*',
    '/workspaces/:path*',
    '/workflows/:path*',
  ],
}
