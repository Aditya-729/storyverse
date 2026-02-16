# StoryVerse v4 - Final Deployment Guide

Complete step-by-step guide to deploy StoryVerse to production.

## Table of Contents

1. [Supabase Setup](#1-supabase-setup)
2. [API Keys Setup](#2-api-keys-setup)
3. [Realtime Enabling](#3-realtime-enabling)
4. [Storage Bucket Setup](#4-storage-bucket-setup)
5. [Running Migrations](#5-running-migrations)
6. [Bootstrap Script](#6-bootstrap-script)
7. [Worker Deployment](#7-worker-deployment)
8. [Vercel Deployment](#8-vercel-deployment)
9. [Environment Variables](#9-environment-variables)
10. [Verifying Production](#10-verifying-production)

---

## 1. Supabase Setup

### Step 1.1: Create Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign in or create an account
3. Click **New Project**
4. Fill in:
   - **Name**: `storyverse-production` (or your choice)
   - **Database Password**: Generate a strong password (save it!)
   - **Region**: Choose closest to your users
5. Click **Create new project**
6. Wait 2-3 minutes for project to initialize

### Step 1.2: Get Connection Details

1. Go to **Settings** → **API**
2. Copy these values (you'll need them later):
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public** key
   - **service_role** key (keep this secret!)

3. Go to **Settings** → **Database**
4. Copy **Connection string** → **URI**
   - Format: `postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres`
   - Replace `[YOUR-PASSWORD]` with your database password

---

## 2. API Keys Setup

### 2.1: Mino API Key

1. Sign up at [Mino AI](https://mino.ai) (or your Mino provider)
2. Go to API settings
3. Generate an API key
4. Copy and save securely

### 2.2: Perplexity API Key

1. Sign up at [Perplexity AI](https://www.perplexity.ai)
2. Go to API section
3. Generate an API key
4. Copy and save securely

---

## 3. Realtime Enabling

### Step 3.1: Enable Realtime (Optional)

If you want real-time collaboration features:

1. In Supabase dashboard, go to **Database** → **Replication**
2. Enable replication for tables:
   - `Story`
   - `Scene`
   - `WorkflowJob`
   - `WorkflowStep`
3. Click **Save**

**Note**: Realtime uses additional resources. Disable if not needed by setting `ENABLE_REALTIME=false`.

---

## 4. Storage Bucket Setup

### Step 4.1: Create Storage Bucket

1. In Supabase dashboard, go to **Storage**
2. Click **New bucket**
3. Configure:
   - **Name**: `storyverse` (must match `STORAGE_BUCKET` env var)
   - **Public bucket**: **OFF** (we use signed URLs)
   - **File size limit**: 50MB (or your preference)
   - **Allowed MIME types**: Leave empty for all types
4. Click **Create bucket**

### Step 4.2: Configure Bucket Policies

1. Click on the `storyverse` bucket
2. Go to **Policies** tab
3. Add policy for authenticated users:

```sql
-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'storyverse');

-- Allow authenticated users to read
CREATE POLICY "Authenticated users can read"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'storyverse');
```

4. Click **Save**

---

## 5. Running Migrations

### Step 5.1: Local Setup

```bash
# Clone repository
git clone https://github.com/yourusername/storyverse.git
cd storyverse

# Install dependencies
npm install

# Set DATABASE_URL
export DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres"
```

### Step 5.2: Run Migrations

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push
```

**Verify**: Check Supabase dashboard → **Database** → **Tables** to see all tables created.

---

## 6. Bootstrap Script

### Step 6.1: Set Environment Variables

Create `.env` file:

```env
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres"
SUPABASE_URL="https://[PROJECT].supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
STORAGE_BUCKET="storyverse"
```

### Step 6.2: Run Bootstrap

```bash
npm run bootstrap
```

This will:
- ✅ Create default workspaces for users
- ✅ Migrate stories to workspaces
- ✅ Create storage bucket (if missing)
- ✅ Set up default quotas

**Output**: You should see success messages for each step.

---

## 7. Worker Deployment

Workers must run separately (Vercel doesn't support long-running processes).

### Option A: Railway (Recommended)

1. Go to [railway.app](https://railway.app)
2. Sign in with GitHub
3. Click **New Project** → **Deploy from GitHub repo**
4. Select your StoryVerse repository
5. Add environment variables (see Section 9)
6. Set start command: `npm run worker`
7. Click **Deploy**

**For repair worker**: Create a second service with command `npm run worker:repair`

### Option B: Render

1. Go to [render.com](https://render.com)
2. Sign in with GitHub
3. Click **New** → **Background Worker**
4. Connect repository
5. Configure:
   - **Name**: `storyverse-worker`
   - **Build Command**: `npm install`
   - **Start Command**: `npm run worker`
6. Add environment variables
7. Click **Create Background Worker**

### Option C: VPS (DigitalOcean, AWS, etc.)

```bash
# SSH into server
ssh root@your-server-ip

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Clone repository
git clone https://github.com/yourusername/storyverse.git
cd storyverse

# Install dependencies
npm install --production

# Create .env file
nano .env
# Paste all environment variables

# Install PM2
npm install -g pm2

# Start workers
pm2 start npm --name "storyverse-worker" -- run worker
pm2 start npm --name "storyverse-repair" -- run worker:repair

# Save PM2 configuration
pm2 save
pm2 startup
```

---

## 8. Vercel Deployment

### Step 8.1: Connect Repository

1. Go to [vercel.com](https://vercel.com)
2. Sign in with GitHub
3. Click **Add New Project**
4. Import your StoryVerse repository
5. Click **Import**

### Step 8.2: Configure Project

Vercel should auto-detect Next.js. Verify:
- **Framework Preset**: Next.js
- **Root Directory**: `./` (default)
- **Build Command**: `npm run build`
- **Output Directory**: `.next`
- **Install Command**: `npm install`

### Step 8.3: Add Environment Variables

Go to **Settings** → **Environment Variables** and add:

**Required Variables:**
```
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres
SUPABASE_URL=https://[PROJECT].supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
MINO_API_KEY=your-mino-key
PERPLEXITY_API_KEY=your-perplexity-key
NEXT_PUBLIC_BASE_URL=https://your-project.vercel.app
WORKER_SECRET=generate-random-secret-here
STORAGE_BUCKET=storyverse
```

**Optional Variables:**
```
ENABLE_STORY_REVIEW=false
ENABLE_REALTIME=true
WORKER_ENABLED=false
NODE_ENV=production
```

**Important**: 
- Set `WORKER_ENABLED=false` (workers run separately)
- Generate a secure `WORKER_SECRET` (use: `openssl rand -hex 32`)

### Step 8.4: Deploy

1. Click **Deploy**
2. Wait for build to complete (2-5 minutes)
3. Your app will be live at `https://your-project.vercel.app`

### Step 8.5: Custom Domain (Optional)

1. Go to **Settings** → **Domains**
2. Add your domain
3. Follow DNS configuration instructions
4. Update `NEXT_PUBLIC_BASE_URL` to your domain
5. Redeploy

---

## 9. Environment Variables

### Complete Environment Variable List

Copy this template and fill in your values:

```env
# Database
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres"

# Supabase
SUPABASE_URL="https://[PROJECT].supabase.co"
SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"

# AI Providers
MINO_API_KEY="your-mino-key"
PERPLEXITY_API_KEY="your-perplexity-key"

# App
NEXT_PUBLIC_BASE_URL="https://your-domain.vercel.app"
NODE_ENV="production"

# Workers
WORKER_SECRET="[GENERATE-RANDOM-32-CHAR-STRING]"
WORKER_ENABLED="true"  # For worker processes, false for Vercel
WORKER_POLL_INTERVAL_MS="5000"

# Storage
STORAGE_BUCKET="storyverse"

# Features
ENABLE_STORY_REVIEW="false"
ENABLE_REALTIME="true"
```

### Where to Set Variables

- **Vercel**: Project Settings → Environment Variables
- **Railway/Render**: Service Settings → Environment
- **VPS**: `.env` file in project root

---

## 10. Verifying Production

### Step 10.1: Health Check

```bash
curl https://your-domain.vercel.app/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": "connected"
  }
}
```

### Step 10.2: Run Verification Script

If you have access to production environment:

```bash
# Set all environment variables
export DATABASE_URL="..."
export SUPABASE_URL="..."
# ... etc

# Run verification
npm run verify
```

Expected output:
```
✅ Environment Variables: All required variables present
✅ Database Connection: Connected successfully
✅ Supabase Connection: Connected successfully
✅ Mino Provider: API accessible
✅ Perplexity Provider: API accessible
✅ Storage Write: Write test successful
✅ Realtime Broadcast: Broadcast test successful
```

### Step 10.3: Test Workflow

1. Open your deployed app
2. Sign up / Sign in
3. Create a test story
4. Verify:
   - Story is created
   - Workflow job starts
   - Worker processes the job
   - Assets are generated
   - Video is created

### Step 10.4: Check Logs

**Vercel Logs:**
- Go to Vercel dashboard → **Deployments** → Click deployment → **Functions** tab

**Worker Logs:**
- Railway: Dashboard → Service → Logs
- Render: Dashboard → Service → Logs
- VPS: `pm2 logs storyverse-worker`

**Supabase Logs:**
- Dashboard → **Logs** → **API Logs**

---

## Troubleshooting

### Issue: Database Connection Failed

**Solution:**
- Verify `DATABASE_URL` is correct
- Check password doesn't have special characters (URL encode if needed)
- Verify database is accessible from your IP (check Supabase network settings)

### Issue: Storage Upload Fails

**Solution:**
- Verify bucket exists: Supabase → Storage
- Check bucket name matches `STORAGE_BUCKET`
- Verify service role key has storage permissions
- Check bucket policies are set correctly

### Issue: Workers Not Processing

**Solution:**
- Check `WORKER_ENABLED=true` in worker environment
- Verify database connection from worker
- Check worker logs for errors
- Ensure queue is working (check `WorkflowJob` table)

### Issue: API Routes Timeout

**Solution:**
- Increase timeout in `vercel.json` (max 300s for Pro)
- Optimize database queries
- Add caching where appropriate
- Consider moving heavy operations to workers

---

## Post-Deployment Checklist

- [ ] Health endpoint returns 200
- [ ] Database migrations completed
- [ ] Bootstrap script ran successfully
- [ ] Storage bucket created and accessible
- [ ] Workers are running and processing jobs
- [ ] Environment variables set correctly
- [ ] Custom domain configured (if applicable)
- [ ] Monitoring set up
- [ ] Backup strategy in place

---

## Next Steps

1. **Set up monitoring**: Use Vercel Analytics, Supabase monitoring
2. **Configure backups**: Set up Supabase database backups
3. **Set up alerts**: Monitor error rates, worker health
4. **Scale workers**: Add more worker instances as needed
5. **Review security**: Audit API keys, permissions, CORS settings

---

## Support

If you encounter issues:
1. Check logs (Vercel, workers, Supabase)
2. Run verification script
3. Review [DEPLOYMENT.md](DEPLOYMENT.md) for detailed troubleshooting
4. Open a GitHub issue with:
   - Error messages
   - Logs (sanitized)
   - Steps to reproduce

---

**Congratulations!** Your StoryVerse instance is now live and ready for production use. 🎉
