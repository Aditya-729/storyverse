import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getOrCreateQuota } from '@/lib/quota'

// GET /api/dashboard/quota
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth()
    const quota = await getOrCreateQuota(user.id)
    return NextResponse.json(quota)
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.error('Error fetching quota:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
