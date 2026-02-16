# API Guide - Where to Add APIs

Complete guide on where to add and configure APIs in StoryVerse.

## 📁 API Structure

All APIs are in the `src/app/api/` directory using Next.js App Router convention:

```
src/app/api/
├── stories/              # Story management
│   ├── route.ts         # GET, POST /api/stories
│   └── [id]/            # Story-specific routes
│       ├── route.ts     # GET, PATCH, DELETE /api/stories/:id
│       ├── rerun/       # POST /api/stories/:id/rerun
│       └── share/       # POST /api/stories/:id/share
├── workspaces/          # Workspace management
│   ├── route.ts         # GET, POST /api/workspaces
│   └── [id]/            # Workspace-specific routes
│       ├── route.ts     # GET, PATCH, DELETE /api/workspaces/:id
│       ├── usage/       # GET /api/workspaces/:id/usage
│       ├── limits/      # GET /api/workspaces/:id/limits
│       └── api-keys/    # GET, POST /api/workspaces/:id/api-keys
├── workflows/           # Workflow management
│   └── [jobId]/         # Job-specific routes
│       ├── route.ts     # GET /api/workflows/:jobId
│       ├── approve/     # POST /api/workflows/:jobId/approve
│       ├── reject/      # POST /api/workflows/:jobId/reject
│       └── logs/        # GET /api/workflows/:jobId/logs
└── health/              # Health check
    └── route.ts         # GET /api/health
```

## 🔑 Where to Configure API Keys

### 1. Environment Variables (`.env` file)

**Location:** `.env` (copy from `env.template`)

```env
# Mino API (for generation)
MINO_API_KEY="your-mino-api-key"
MINO_BASE_URL="https://api.mino.ai/v1"

# Perplexity API (for review/analytics)
PERPLEXITY_API_KEY="your-perplexity-api-key"
PERPLEXITY_BASE_URL="https://api.perplexity.ai"

# Supabase
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

### 2. Provider Services

**Location:** `src/services/`

- `src/services/mino.ts` - Mino provider implementation
- `src/services/llm.ts` - LLM adapter (uses Mino)
- `src/services/image.ts` - Image adapter (uses Mino)
- `src/services/quality-agent.ts` - Quality reviews (uses Perplexity)
- `src/services/cost-optimizer.ts` - Cost optimization (uses Perplexity)

### 3. Environment Validation

**Location:** `src/lib/env.ts`

Validates all environment variables on startup.

## ➕ How to Add a New API Endpoint

### Example: Adding `/api/custom/endpoint`

**Step 1:** Create the route file

```bash
# Create directory structure
mkdir -p src/app/api/custom/endpoint
```

**Step 2:** Create `src/app/api/custom/endpoint/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createRequestContext, auditApiCall } from '@/lib/middleware-helpers'
import { z } from 'zod'

const CustomSchema = z.object({
  name: z.string().min(1),
  value: z.number(),
})

// GET /api/custom/endpoint
export async function GET(request: NextRequest) {
  const context = await createRequestContext(request)
  
  try {
    const user = await requireAuth()
    
    // Your logic here
    const data = { message: 'Hello from custom endpoint' }
    
    const response = NextResponse.json(data)
    response.headers.set('x-request-id', context.requestId)
    return response
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    console.error('Error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/custom/endpoint
export async function POST(request: NextRequest) {
  const context = await createRequestContext(request)
  
  try {
    const user = await requireAuth()
    const body = await request.json()
    const { name, value } = CustomSchema.parse(body)
    
    // Your logic here
    const result = { success: true, name, value }
    
    // Audit log
    await auditApiCall(request, 'custom.action', { name, value })
    
    const response = NextResponse.json(result, { status: 201 })
    response.headers.set('x-request-id', context.requestId)
    return response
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
    
    console.error('Error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

**Step 3:** Test your endpoint

```bash
# Start dev server
npm run dev

# Test GET
curl http://localhost:3000/api/custom/endpoint

# Test POST
curl -X POST http://localhost:3000/api/custom/endpoint \
  -H "Content-Type: application/json" \
  -d '{"name": "test", "value": 123}'
```

## 📝 API Route Template

Use this template for new API routes:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { requireWorkspaceAccess } from '@/lib/workspaces'
import { createRequestContext, auditApiCall } from '@/lib/middleware-helpers'
import { z } from 'zod'

// Define your schema
const YourSchema = z.object({
  // Your fields here
})

// GET /api/your-endpoint
export async function GET(request: NextRequest) {
  const context = await createRequestContext(request)
  
  try {
    const user = await requireAuth()
    
    // Your GET logic here
    
    const response = NextResponse.json({ data: 'your data' })
    response.headers.set('x-request-id', context.requestId)
    return response
  } catch (error) {
    // Error handling
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/your-endpoint
export async function POST(request: NextRequest) {
  const context = await createRequestContext(request)
  
  try {
    const user = await requireAuth()
    const body = await request.json()
    const validated = YourSchema.parse(body)
    
    // Your POST logic here
    
    // Audit log
    await auditApiCall(request, 'your.action', validated)
    
    const response = NextResponse.json({ success: true }, { status: 201 })
    response.headers.set('x-request-id', context.requestId)
    return response
  } catch (error) {
    // Error handling
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

## 🔌 Adding External API Integration

### Example: Adding a New AI Provider

**Step 1:** Create provider service

`src/services/new-provider.ts`:

```typescript
import { getEnv } from '@/lib/env'

export class NewProvider {
  private apiKey: string
  private baseUrl: string

  constructor() {
    const env = getEnv()
    this.apiKey = env.NEW_PROVIDER_API_KEY // Add to env.ts
    this.baseUrl = process.env.NEW_PROVIDER_BASE_URL || 'https://api.newprovider.com'
  }

  async callAPI(prompt: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}/endpoint`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ prompt }),
      signal: AbortSignal.timeout(60000), // 60s timeout
    })

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }

    return response.json()
  }
}
```

**Step 2:** Add to environment variables

`src/lib/env.ts`:

```typescript
const envSchema = z.object({
  // ... existing fields
  NEW_PROVIDER_API_KEY: z.string().min(1),
  NEW_PROVIDER_BASE_URL: z.string().url().optional(),
})
```

**Step 3:** Add to `.env` template

`env.template`:

```env
NEW_PROVIDER_API_KEY="your-api-key"
NEW_PROVIDER_BASE_URL="https://api.newprovider.com"
```

**Step 4:** Use in API route

```typescript
import { NewProvider } from '@/services/new-provider'

export async function POST(request: NextRequest) {
  const provider = new NewProvider()
  const result = await provider.callAPI('your prompt')
  return NextResponse.json(result)
}
```

## 📍 Key Locations Summary

| What | Where |
|------|-------|
| **API Routes** | `src/app/api/` |
| **API Keys Config** | `.env` file |
| **Environment Validation** | `src/lib/env.ts` |
| **Provider Services** | `src/services/` |
| **Auth Helpers** | `src/lib/auth.ts` |
| **Workspace Helpers** | `src/lib/workspaces.ts` |
| **Middleware** | `src/middleware.ts` |
| **Request Context** | `src/lib/middleware-helpers.ts` |

## 🛠️ Common API Patterns

### 1. Workspace-Scoped Endpoint

```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await requireAuth()
  const workspaceId = params.id
  
  // Check workspace access
  await requireWorkspaceAccess(user.id, workspaceId, 'VIEWER')
  
  // Your logic
}
```

### 2. Authenticated Endpoint

```typescript
export async function POST(request: NextRequest) {
  const user = await requireAuth()
  
  // Your logic
}
```

### 3. Public Endpoint (No Auth)

```typescript
export async function GET(request: NextRequest) {
  // No requireAuth() call
  // Your public logic
}
```

### 4. With Request Validation

```typescript
const Schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
})

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { name, email } = Schema.parse(body) // Throws if invalid
  
  // Your logic
}
```

### 5. With Audit Logging

```typescript
export async function POST(request: NextRequest) {
  const user = await requireAuth()
  
  // Your logic
  
  // Log the action
  await auditApiCall(request, 'action.name', { metadata: 'value' })
  
  return NextResponse.json({ success: true })
}
```

## 🧪 Testing APIs

### Using curl

```bash
# GET request
curl http://localhost:3000/api/stories

# POST request with auth
curl -X POST http://localhost:3000/api/stories \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"topic": "A story"}'
```

### Using Postman/Insomnia

1. Set base URL: `http://localhost:3000`
2. Add headers:
   - `Content-Type: application/json`
   - `Authorization: Bearer YOUR_TOKEN` (if needed)
3. Test endpoints

## 📚 Existing API Examples

Study these files for patterns:

- **Simple GET**: `src/app/api/health/route.ts`
- **POST with validation**: `src/app/api/stories/route.ts`
- **Workspace-scoped**: `src/app/api/workspaces/[id]/route.ts`
- **With params**: `src/app/api/stories/[id]/route.ts`
- **Public endpoint**: `src/app/api/public/stories/[token]/route.ts`

## 🚀 Next Steps

1. **Add your API keys** to `.env` file
2. **Create new route** in `src/app/api/`
3. **Test locally** with `npm run dev`
4. **Deploy** to Vercel (APIs deploy automatically)

For more details, see:
- [ENV_SETUP_GUIDE.md](ENV_SETUP_GUIDE.md) - Environment setup
- [DEPLOYMENT.md](DEPLOYMENT.md) - Production deployment
- [FINAL_DEPLOYMENT_GUIDE.md](FINAL_DEPLOYMENT_GUIDE.md) - Complete deployment guide
