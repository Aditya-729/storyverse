# 🚀 Deploy Now - Step by Step

## ✅ What's Ready

- ✅ Git repository initialized
- ✅ All code committed
- ✅ `.gitignore` configured (`.env` is excluded)
- ✅ `vercel.json` configured
- ✅ `.env.example` created
- ✅ Deployment docs ready

## 📋 Next Steps

### 1. Create GitHub Repository

1. Go to: https://github.com/new
2. Repository name: `storyverse` (or your choice)
3. Description: "AI-powered story-to-video generation platform"
4. **Visibility**: Public or Private (your choice)
5. **DO NOT** check "Initialize with README" (we already have one)
6. Click **"Create repository"**

### 2. Push to GitHub

Run these commands (replace `YOUR_USERNAME` with your GitHub username):

```bash
git remote add origin https://github.com/YOUR_USERNAME/storyverse.git
git branch -M main
git push -u origin main
```

### 3. Deploy to Vercel

1. **Go to**: https://vercel.com/new
2. **Click**: "Import Git Repository"
3. **Select**: Your GitHub repository
4. **Click**: "Import"

### 4. Configure Vercel

**Project Settings:**
- Framework: Next.js (auto-detected)
- Root Directory: `./`
- Build Command: `npm run build`
- Output Directory: `.next`

**Environment Variables** (Click "Environment Variables" and add these):

Copy ALL values from your `.env` file:

```
DATABASE_URL
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
MINO_API_KEY
PERPLEXITY_API_KEY
WORKER_SECRET
STORAGE_BUCKET
NODE_ENV=production
ENABLE_REALTIME=true
ENABLE_STORY_REVIEW=false
FORCE_MOCK_ADAPTERS=false
```

**Important**: 
- Don't add `NEXT_PUBLIC_BASE_URL` yet (we'll update it after first deploy)
- Make sure all values are correct (no placeholders)

### 5. Deploy

1. Click **"Deploy"**
2. Wait 2-5 minutes for build
3. Your app will be live! 🎉

### 6. Update Base URL

After deployment:

1. Copy your Vercel URL (e.g., `https://storyverse-abc123.vercel.app`)
2. Go to Vercel → Settings → Environment Variables
3. Add/Update: `NEXT_PUBLIC_BASE_URL=https://your-actual-vercel-url.vercel.app`
4. Redeploy (or it will auto-redeploy)

## ✅ Done!

Your app is now live and ready to use!

## 🔍 Verify Deployment

1. Visit your Vercel URL
2. Create a test story
3. Watch it generate in real-time!

## 📚 Need More Details?

- **Quick guide**: See `QUICK_DEPLOY.md`
- **Full guide**: See `DEPLOYMENT.md`
- **GitHub only**: See `GITHUB_DEPLOYMENT.md`
