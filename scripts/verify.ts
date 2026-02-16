import { PrismaClient } from '@prisma/client'
import { createClient } from '@supabase/supabase-js'
import { getEnv } from '../src/lib/env'

const prisma = new PrismaClient()

interface CheckResult {
  name: string
  status: 'pass' | 'fail'
  message: string
}

async function verify(): Promise<CheckResult[]> {
  const results: CheckResult[] = []

  // 1. Environment validation
  try {
    getEnv()
    results.push({ name: 'Environment Variables', status: 'pass', message: 'All required variables present' })
  } catch (error) {
    results.push({
      name: 'Environment Variables',
      status: 'fail',
      message: error instanceof Error ? error.message : 'Validation failed',
    })
    return results // Can't continue without env
  }

  // 2. Database connectivity
  try {
    await prisma.$queryRaw`SELECT 1`
    results.push({ name: 'Database Connection', status: 'pass', message: 'Connected successfully' })
  } catch (error) {
    results.push({
      name: 'Database Connection',
      status: 'fail',
      message: error instanceof Error ? error.message : 'Connection failed',
    })
  }

  // 3. Supabase connectivity
  try {
    const env = getEnv()
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)
    const { error } = await supabase.auth.getSession()
    if (error) throw error
    results.push({ name: 'Supabase Connection', status: 'pass', message: 'Connected successfully' })
  } catch (error) {
    results.push({
      name: 'Supabase Connection',
      status: 'fail',
      message: error instanceof Error ? error.message : 'Connection failed',
    })
  }

  // 4. Provider health check (Mino)
  try {
    const env = getEnv()
    const response = await fetch(`${process.env.MINO_BASE_URL || 'https://api.mino.ai/v1'}/health`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${env.MINO_API_KEY}`,
      },
      signal: AbortSignal.timeout(5000),
    }).catch(() => {
      // If health endpoint doesn't exist, try a simple API call
      return fetch(`${process.env.MINO_BASE_URL || 'https://api.mino.ai/v1'}/models`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${env.MINO_API_KEY}`,
        },
        signal: AbortSignal.timeout(5000),
      })
    })

    if (response.ok) {
      results.push({ name: 'Mino Provider', status: 'pass', message: 'API accessible' })
    } else {
      results.push({ name: 'Mino Provider', status: 'fail', message: `API returned ${response.status}` })
    }
  } catch (error) {
    results.push({
      name: 'Mino Provider',
      status: 'fail',
      message: error instanceof Error ? error.message : 'Health check failed',
    })
  }

  // 5. Perplexity health check
  try {
    const env = getEnv()
    const response = await fetch('https://api.perplexity.ai/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${env.PERPLEXITY_API_KEY}`,
      },
      signal: AbortSignal.timeout(5000),
    })

    if (response.ok) {
      results.push({ name: 'Perplexity Provider', status: 'pass', message: 'API accessible' })
    } else {
      results.push({ name: 'Perplexity Provider', status: 'fail', message: `API returned ${response.status}` })
    }
  } catch (error) {
    results.push({
      name: 'Perplexity Provider',
      status: 'fail',
      message: error instanceof Error ? error.message : 'Health check failed',
    })
  }

  // 6. Storage write test
  try {
    const env = getEnv()
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
    const testContent = Buffer.from('test')
    const testPath = `test/${Date.now()}.txt`

    const { error } = await supabase.storage
      .from(env.STORAGE_BUCKET)
      .upload(testPath, testContent, {
        contentType: 'text/plain',
      })

    if (error) throw error

    // Cleanup
    await supabase.storage.from(env.STORAGE_BUCKET).remove([testPath])

    results.push({ name: 'Storage Write', status: 'pass', message: 'Write test successful' })
  } catch (error) {
    results.push({
      name: 'Storage Write',
      status: 'fail',
      message: error instanceof Error ? error.message : 'Write test failed',
    })
  }

  // 7. Realtime broadcast test
  try {
    const env = getEnv()
    if (env.ENABLE_REALTIME === 'true') {
      const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)
      const channel = supabase.channel('test-channel')
      
      await new Promise((resolve, reject) => {
        channel
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              channel.send({
                type: 'broadcast',
                event: 'test',
                payload: { test: true },
              })
              setTimeout(() => {
                channel.unsubscribe()
                resolve(true)
              }, 1000)
            }
          })
          .on('error', reject)
      })

      results.push({ name: 'Realtime Broadcast', status: 'pass', message: 'Broadcast test successful' })
    } else {
      results.push({ name: 'Realtime Broadcast', status: 'pass', message: 'Realtime disabled (skipped)' })
    }
  } catch (error) {
    results.push({
      name: 'Realtime Broadcast',
      status: 'fail',
      message: error instanceof Error ? error.message : 'Broadcast test failed',
    })
  }

  return results
}

async function main() {
  console.log('Running StoryVerse verification...\n')

  const results = await verify()

  console.log('\nResults:')
  console.log('='.repeat(50))

  let allPassed = true
  for (const result of results) {
    const icon = result.status === 'pass' ? '✅' : '❌'
    const color = result.status === 'pass' ? '\x1b[32m' : '\x1b[31m'
    console.log(`${icon} ${color}${result.name}\x1b[0m: ${result.message}`)
    if (result.status === 'fail') allPassed = false
  }

  console.log('='.repeat(50))
  console.log(allPassed ? '\n✅ All checks passed!' : '\n❌ Some checks failed')
  console.log('')

  await prisma.$disconnect()
  process.exit(allPassed ? 0 : 1)
}

main().catch((error) => {
  console.error('Verification error:', error)
  process.exit(1)
})
