# Deployment Guide

This guide will help you deploy StoryVerse to **GitHub** and **Vercel**.

## Prerequisites

- GitHub account
- Vercel account (free tier works)
- Supabase project (already set up)
- All API keys configured

## Step 1: Push to GitHub

### 1.1 Initialize Git Repository

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: StoryVerse v4 production-ready"
```

### 1.2 Create GitHub Repository

1. Go to [GitHub](https://github.com) and create a new repository
2. Name it `storyverse` (or your preferred name)
3. **Don't** initialize with README, .gitignore, or license (we already have these)

### 1.3 Push to GitHub

```bash
# Add GitHub remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/storyverse.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## Step 2: Deploy to Vercel

### 2.1 Connect Repository

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New Project"**
3. Import your GitHub repository
4. Select the repository you just pushed

### 2.2 Configure Project

Vercel will auto-detect Next.js. Configure:

- **Framework Preset**: Next.js
- **Root Directory**: `./` (default)
- **Build Command**: `npm run build` (default)
- **Output Directory**: `.next` (default)
- **Install Command**: `npm install` (default)

### 2.3 Add Environment Variables

In Vercel project settings, add **ALL** these environment variables:

#### Required Variables:

```
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
MINO_API_KEY=your-mino-key
PERPLEXITY_API_KEY=your-perplexity-key
WORKER_SECRET=generate-a-secure-random-string
STORAGE_BUCKET=storyverse
NEXT_PUBLIC_BASE_URL=https://your-project.vercel.app
NODE_ENV=production
ENABLE_REALTIME=true
ENABLE_STORY_REVIEW=false
FORCE_MOCK_ADAPTERS=false
```

**Important**: 
- Replace all `[YOUR-PROJECT-REF]` with your actual Supabase project reference
- Replace all `[PASSWORD]` with your actual database password
- Generate `WORKER_SECRET` with: `openssl rand -hex 32`
- Update `NEXT_PUBLIC_BASE_URL` after first deployment with your actual Vercel URL

### 2.4 Deploy

1. Click **"Deploy"**
2. Wait for build to complete (2-5 minutes)
3. Your app will be live at `https://your-project.vercel.app`

## Step 3: Post-Deployment Setup

### 3.1 Update Base URL

After first deployment:
1. Copy your Vercel URL (e.g., `https://storyverse-abc123.vercel.app`)
2. Go to Vercel → Project Settings → Environment Variables
3. Update `NEXT_PUBLIC_BASE_URL` to your Vercel URL
4. Redeploy (or it will auto-redeploy on next push)

### 3.2 Run Database Migrations

```bash
# In your local terminal (or use Vercel CLI)
npx prisma db push
```

Or use Supabase SQL Editor to run migrations manually.

### 3.3 Bootstrap Supabase

```bash
# Run bootstrap script locally (or create a Vercel serverless function)
npm run bootstrap
```

This creates:
- Default workspaces
- Storage buckets
- Quota plans

### 3.4 Set Up Workers (Optional)

**Note**: Vercel doesn't support long-running background workers. You have two options:

#### Option A: Use Vercel Cron Jobs (Recommended)
- Set up Vercel Cron to trigger workflow processing
- Create API endpoint that processes pending jobs
- Schedule cron to run every minute

#### Option B: Run Workers Separately
- Deploy workers to a separate service (Railway, Render, etc.)
- Or run locally for development
- Workers poll database for pending jobs

## Step 4: Verify Deployment

1. Visit your Vercel URL
2. Try creating a story
3. Check that:
   - Story is created ✅
   - Scenes appear ✅
   - Images generate ✅
   - Audio generates ✅
   - Videos create ✅

## Troubleshooting

### Build Fails

- Check environment variables are all set
- Check `DATABASE_URL` is correct
- Check API keys are valid

### Stories Not Generating

- Check worker is running (if using separate worker)
- Check API keys are valid
- Check Supabase connection
- Check browser console for errors

### Database Connection Issues

- Verify `DATABASE_URL` is correct
- Check Supabase project is active
- Verify database password is correct

## Next Steps

- Set up custom domain (optional)
- Configure Vercel Analytics
- Set up error monitoring (Sentry, etc.)
- Configure CI/CD for auto-deployments

## Support

For issues, check:
- [Vercel Docs](https://vercel.com/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Next.js Docs](https://nextjs.org/docs)
