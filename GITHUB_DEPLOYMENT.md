# Quick GitHub + Vercel Deployment

## 🚀 Quick Start (5 minutes)

### 1. Push to GitHub

```bash
# Initialize git
git init

# Add all files
git add .

# Commit
git commit -m "StoryVerse v4 - Production ready"

# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/storyverse.git
git branch -M main
git push -u origin main
```

### 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click **"Import Project"**
3. Select your GitHub repository
4. Add environment variables (see below)
5. Click **"Deploy"**

### 3. Environment Variables (Add in Vercel)

Copy these from your `.env` file and add to Vercel:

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
NEXT_PUBLIC_BASE_URL (update after first deploy)
NODE_ENV=production
ENABLE_REALTIME=true
```

### 4. Done! 🎉

Your app will be live at `https://your-project.vercel.app`

**Note**: Workers need to run separately (Vercel doesn't support long-running processes). See `DEPLOYMENT.md` for worker setup options.
