// DEBUG ROUTE - Check if story exists
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const story = await prisma.story.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        topic: true,
        userId: true,
        workspaceId: true,
        status: true,
        createdAt: true,
      },
    })

    const testUser = await prisma.user.findUnique({
      where: { email: 'test@storyverse.local' },
      select: { id: true, email: true },
    })

    return NextResponse.json({
      storyExists: !!story,
      story: story,
      testUserExists: !!testUser,
      testUser: testUser,
      isTestUserStory: story && testUser && story.userId === testUser.id,
      message: story
        ? testUser && story.userId === testUser.id
          ? 'Story exists and belongs to test user - should be accessible via test route'
          : 'Story exists but does not belong to test user'
        : 'Story does not exist in database',
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Database error',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
