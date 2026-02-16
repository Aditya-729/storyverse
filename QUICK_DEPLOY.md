# 🚀 Quick Deploy to GitHub + Vercel

## Step 1: Push to GitHub (2 minutes)

```bash
# 1. Create a new repository on GitHub
#    Go to: https://github.com/new
#    Name: storyverse (or your choice)
#    Don't initialize with README

# 2. Run these commands:
git add .
git commit -m "StoryVerse v4 - Production ready"

# 3. Add your GitHub repository (replace YOUR_USERNAME):
git remote add origin https://github.com/YOUR_USERNAME/storyverse.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy to Vercel (3 minutes)

### 2.1 Import Project

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **"Import Git Repository"**
3. Select your GitHub repository
4. Click **"Import"**

### 2.2 Configure Project

- **Framework Preset**: Next.js (auto-detected)
- **Root Directory**: `./` (default)
- **Build Command**: `npm run build` (default)
- **Output Directory**: `.next` (default)

### 2.3 Add Environment Variables

Click **"Environment Variables"** and add these (copy from your `.env` file):

**Required:**
```
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
MINO_API_KEY=your-mino-key
PERPLEXITY_API_KEY=your-perplexity-key
WORKER_SECRET=generate-random-string-here
STORAGE_BUCKET=storyverse
NODE_ENV=production
ENABLE_REALTIME=true
ENABLE_STORY_REVIEW=false
FORCE_MOCK_ADAPTERS=false
```

**After first deployment, update:**
```
NEXT_PUBLIC_BASE_URL=https://your-project.vercel.app
```

### 2.4 Deploy

1. Click **"Deploy"**
2. Wait 2-5 minutes
3. Your app is live! 🎉

## Step 3: Post-Deployment

### Update Base URL

1. Copy your Vercel URL (e.g., `https://storyverse-abc123.vercel.app`)
2. Go to Vercel → Settings → Environment Variables
3. Update `NEXT_PUBLIC_BASE_URL` to your Vercel URL
4. Redeploy (or wait for auto-redeploy)

### Run Database Setup

```bash
# In your local terminal:
npm run db:push
npm run bootstrap
```

## ✅ Done!

Your app is now live at: `https://your-project.vercel.app`

## 🔧 Workers Note

Vercel doesn't support long-running background workers. The workflow now runs automatically when stories are created, so you don't need a separate worker process!

## 📚 Need Help?

- See `DEPLOYMENT.md` for detailed guide
- See `GITHUB_DEPLOYMENT.md` for GitHub-specific steps
