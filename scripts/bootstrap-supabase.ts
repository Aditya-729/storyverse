import { PrismaClient } from '@prisma/client'
import { createClient } from '@supabase/supabase-js'
import { getEnv } from '../src/lib/env'

const prisma = new PrismaClient()

async function bootstrap() {
  console.log('Starting Supabase bootstrap...')

  try {
    const env = getEnv()
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)

    // 1. Create default workspace for each user without one
    console.log('Creating default workspaces...')
    const users = await prisma.user.findMany({
      include: {
        ownedWorkspaces: true,
        workspaceMembers: true,
      },
    })
    
    // Filter users who don't have any workspace
    const usersWithoutWorkspace = users.filter(user => 
      user.ownedWorkspaces.length === 0 && user.workspaceMembers.length === 0
    )

    for (const user of usersWithoutWorkspace) {
      const workspace = await prisma.workspace.create({
        data: {
          name: `${user.name || user.email}'s Workspace`,
          ownerId: user.id,
        },
      })

      console.log(`Created workspace ${workspace.id} for user ${user.id}`)
    }

    // 2. Migrate stories without workspace to default workspace
    // Note: workspaceId is required, so this step is mainly for existing data migration
    console.log('Checking stories...')
    const allStories = await prisma.story.findMany({
      take: 1, // Just check if any stories exist
    })
    console.log(`Found ${allStories.length} stories. All stories should have workspaceId (required field).`)

    // 3. Create storage bucket if missing
    console.log('Checking storage bucket...')
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets()
    
    if (bucketsError) {
      console.error('Error listing buckets:', bucketsError)
    } else {
      const bucketExists = buckets?.some((b) => b.name === env.STORAGE_BUCKET)
      
      if (!bucketExists) {
        const { error: createError } = await supabase.storage.createBucket(env.STORAGE_BUCKET, {
          public: false, // Use signed URLs
        })

        if (createError) {
          console.error('Error creating bucket:', createError)
        } else {
          console.log(`Created storage bucket: ${env.STORAGE_BUCKET}`)
        }
      } else {
        console.log(`Storage bucket ${env.STORAGE_BUCKET} already exists`)
      }
    }

    // 4. Create default quota plans
    console.log('Setting up default quotas...')
    const workspaces = await prisma.workspace.findMany({
      where: {
        usageQuota: null,
      },
    })

    for (const workspace of workspaces) {
      await prisma.workspaceQuota.create({
        data: {
          workspaceId: workspace.id,
          quotaLimit: {
            stories: 100,
            scenes: 500,
            audioSeconds: 3000,
          },
        },
      })
      console.log(`Created quota for workspace ${workspace.id}`)
    }

    // 5. Create default security settings
    console.log('Setting up default security settings...')
    const workspacesWithoutSecurity = await prisma.workspace.findMany({
      where: {
        securitySettings: null,
      },
    })

    for (const workspace of workspacesWithoutSecurity) {
      await prisma.workspaceSecuritySettings.create({
        data: {
          workspaceId: workspace.id,
          ipAllowlist: [],
          requireMFA: false,
        },
      })
      console.log(`Created security settings for workspace ${workspace.id}`)
    }

    console.log('Bootstrap completed successfully!')
  } catch (error) {
    console.error('Bootstrap error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

bootstrap()
  .then(() => {
    console.log('Done')
    process.exit(0)
  })
  .catch((error) => {
    console.error('Bootstrap failed:', error)
    process.exit(1)
  })
