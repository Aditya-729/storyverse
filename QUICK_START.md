# Quick Start - Get Live APIs & Deploy

Quick guide to get your StoryVerse instance running with live APIs.

## Step 1: Get API Keys (5 minutes)

### Supabase (Free tier available)

1. **Sign up**: https://supabase.com
2. **Create project**: Click "New Project"
3. **Get credentials**:
   - Go to **Settings → API**
   - Copy: Project URL, `anon` key, `service_role` key
   - Go to **Settings → Database**
   - Copy: Connection string (URI format)

**Live Links:**
- Dashboard: https://app.supabase.com
- Docs: https://supabase.com/docs

### Mino AI

1. **Sign up**: https://mino.ai (or your Mino provider)
2. **Get API key**: Navigate to API settings
3. **Copy key**: Save it securely

**Live API:**
- Base URL: `https://api.mino.ai/v1`
- Chat: `https://api.mino.ai/v1/chat/completions`
- Images: `https://api.mino.ai/v1/images/generations`
- Audio: `https://api.mino.ai/v1/audio/speech`

### Perplexity AI

1. **Sign up**: https://www.perplexity.ai
2. **Get API key**: Go to API section
3. **Copy key**: Save it securely

**Live API:**
- Base URL: `https://api.perplexity.ai`
- Chat: `https://api.perplexity.ai/chat/completions`
- Models: `https://api.perplexity.ai/models`

## Step 2: Set Up Environment (2 minutes)

```bash
# Copy template to .env
cp env.template .env

# Edit .env with your values
# Use your favorite editor (nano, vim, VS Code, etc.)
```

**Fill in these required values:**
- `DATABASE_URL` - From Supabase Settings → Database
- `SUPABASE_URL` - From Supabase Settings → API
- `SUPABASE_ANON_KEY` - From Supabase Settings → API
- `SUPABASE_SERVICE_ROLE_KEY` - From Supabase Settings → API
- `MINO_API_KEY` - From Mino dashboard
- `PERPLEXITY_API_KEY` - From Perplexity dashboard

**Generate worker secret:**
```bash
# macOS/Linux
openssl rand -hex 32

# Windows (PowerShell)
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
```

## Step 3: Set Up Supabase (3 minutes)

### Create Storage Bucket

1. Go to Supabase Dashboard → **Storage**
2. Click **New bucket**
3. Name: `storyverse`
4. Set to **Private**
5. Click **Create**

### Run Database Setup

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Bootstrap (creates workspaces, quotas, etc.)
npm run bootstrap
```

## Step 4: Verify Setup (1 minute)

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

## Step 5: Start Development (1 minute)

**Terminal 1 - Frontend:**
```bash
npm run dev
```
Open: http://localhost:3000

**Terminal 2 - Worker:**
```bash
npm run worker
```

## Step 6: Deploy to Production (10 minutes)

### Deploy Frontend to Vercel

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Deploy to Vercel**:
   - Go to https://vercel.com
   - Click "Add New Project"
   - Import your GitHub repo
   - Add all environment variables from `.env`
   - Set `WORKER_ENABLED="false"` (workers run separately)
   - Set `NEXT_PUBLIC_BASE_URL` to your Vercel URL
   - Click "Deploy"

3. **Get your live URL**: `https://your-project.vercel.app`

### Deploy Workers (Choose one)

**Option A: Railway (Easiest)**
1. Go to https://railway.app
2. New Project → Deploy from GitHub
3. Select your repo
4. Add environment variables
5. Set start command: `npm run worker`
6. Deploy

**Option B: Render**
1. Go to https://render.com
2. New → Background Worker
3. Connect GitHub repo
4. Start command: `npm run worker`
5. Add environment variables
6. Deploy

**Option C: VPS**
```bash
# SSH into server
ssh user@your-server

# Clone repo
git clone https://github.com/yourusername/storyverse.git
cd storyverse

# Install
npm install --production

# Set .env
nano .env

# Install PM2
npm install -g pm2

# Start worker
pm2 start npm --name "storyverse-worker" -- run worker
pm2 save
pm2 startup
```

## Step 7: Update Production URLs

After Vercel deployment, update:

```env
NEXT_PUBLIC_BASE_URL="https://your-project.vercel.app"
NODE_ENV="production"
```

Redeploy to apply changes.

## Live Links Reference

### Your Application
- **Local**: http://localhost:3000
- **Production**: https://your-project.vercel.app (after Vercel deploy)

### Supabase
- **Dashboard**: https://app.supabase.com
- **Your Project**: https://YOUR_PROJECT_REF.supabase.co
- **API Docs**: https://supabase.com/docs/reference/javascript

### Mino AI
- **API Base**: https://api.mino.ai/v1
- **Dashboard**: https://mino.ai (or your provider)

### Perplexity AI
- **API Base**: https://api.perplexity.ai
- **Dashboard**: https://www.perplexity.ai

### Vercel
- **Dashboard**: https://vercel.com/dashboard
- **Your Project**: https://vercel.com/your-username/your-project

## Quick Commands

```bash
# Development
npm run dev              # Start frontend
npm run worker           # Start worker

# Setup
npm run db:generate      # Generate Prisma client
npm run db:push          # Push schema
npm run bootstrap        # Set up workspaces

# Verification
npm run verify           # Test all connections

# Production
npm run build            # Build for production
npm run start            # Start production server
```

## Troubleshooting

**"Missing environment variables"**
→ Check `.env` file has all required variables

**"Database connection failed"**
→ Verify `DATABASE_URL` is correct and database is accessible

**"Provider API error"**
→ Check API keys are valid and not expired

**"Storage upload failed"**
→ Ensure bucket `storyverse` exists in Supabase Storage

## Next Steps

- Read [ENV_SETUP_GUIDE.md](ENV_SETUP_GUIDE.md) for detailed setup
- Read [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment
- Read [FINAL_DEPLOYMENT_GUIDE.md](FINAL_DEPLOYMENT_GUIDE.md) for complete guide

## Support

- **Documentation**: See `ENV_SETUP_GUIDE.md` and `DEPLOYMENT.md`
- **Issues**: Open a GitHub issue
- **Verification**: Run `npm run verify` to check all connections

---

**You're all set!** 🎉 Your StoryVerse instance is now running with live APIs.
