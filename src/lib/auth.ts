import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { prisma } from './prisma'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

// Don't throw on import - check at runtime
function checkSupabaseConfig() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables. Please add SUPABASE_URL and SUPABASE_ANON_KEY to your .env file.')
  }
}

export function createServerClient() {
  checkSupabaseConfig()
  const cookieStore = cookies()
  
  return createClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
    },
  })
}

export async function getServerUser() {
  try {
    const supabase = createServerClient()
    const { data: { user }, error } = await supabase.auth.getUser()
    
    if (error) {
      console.error('Supabase auth error:', error)
      return null
    }
    
    if (!user) {
      return null
    }

    // Get or create user in our database
    const dbUser = await prisma.user.upsert({
      where: { supabaseId: user.id },
      update: {
        email: user.email || '',
        name: user.user_metadata?.name || user.email?.split('@')[0] || null,
      },
      create: {
        supabaseId: user.id,
        email: user.email || '',
        name: user.user_metadata?.name || user.email?.split('@')[0] || null,
      },
    })

    return dbUser
  } catch (error) {
    console.error('Error in getServerUser:', error)
    return null
  }
}

export async function requireAuth() {
  const user = await getServerUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}
