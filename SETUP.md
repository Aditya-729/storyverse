# StoryVerse Setup Guide

This guide walks you through setting up StoryVerse for local development.

## Prerequisites

1. **Node.js 18+** - [Download](https://nodejs.org/)
2. **PostgreSQL 14+** - [Download](https://www.postgresql.org/download/) or use [Supabase](https://supabase.com)
3. **Supabase Account** - [Sign up](https://supabase.com)
4. **API Keys**:
   - Mino API key
   - Perplexity API key

## Step 1: Clone and Install

```bash
git clone https://github.com/yourusername/storyverse.git
cd storyverse
npm install
```

## Step 2: Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to **Settings** → **API**
3. Copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key

## Step 3: Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
# Database (from Supabase Settings → Database → Connection String)
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"

# Supabase
SUPABASE_URL="https://[PROJECT-REF].supabase.co"
SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT-REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"

# AI Providers
MINO_API_KEY="your-mino-api-key"
PERPLEXITY_API_KEY="your-perplexity-api-key"

# App
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
NODE_ENV="development"

# Workers
WORKER_SECRET="dev-secret-change-in-production"
WORKER_ENABLED="true"

# Storage
STORAGE_BUCKET="storyverse"
```

## Step 4: Set Up Database

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push
```

## Step 5: Bootstrap Supabase

This script will:
- Create default workspaces for existing users
- Migrate stories to workspaces
- Create storage bucket
- Set up default quotas

```bash
npm run bootstrap
```

## Step 6: Verify Setup

Run the verification script to check all connections:

```bash
npm run verify
```

You should see:
```
✅ Environment Variables: All required variables present
✅ Database Connection: Connected successfully
✅ Supabase Connection: Connected successfully
✅ Mino Provider: API accessible
✅ Perplexity Provider: API accessible
✅ Storage Write: Write test successful
✅ Realtime Broadcast: Broadcast test successful
```

## Step 7: Start Development Servers

### Terminal 1: Frontend
```bash
npm run dev
```

### Terminal 2: Workflow Worker
```bash
npm run worker
```

### Terminal 3: Repair Worker (Optional)
```bash
npm run worker:repair
```

## Step 8: Access the Application

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Troubleshooting

### Database Connection Issues

- Verify `DATABASE_URL` is correct
- Check PostgreSQL is running
- Ensure connection string includes password

### Supabase Connection Issues

- Verify API keys are correct
- Check project is active in Supabase dashboard
- Ensure `NEXT_PUBLIC_*` variables are set

### Provider API Issues

- Verify API keys are valid
- Check API rate limits
- Review provider status pages

### Storage Issues

- Run `npm run bootstrap` to create bucket
- Check Supabase Storage settings
- Verify bucket permissions

## Next Steps

- Read [ARCHITECTURE.md](ARCHITECTURE.md) to understand the system
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for production setup
- Review [CONTRIBUTING.md](CONTRIBUTING.md) to contribute
