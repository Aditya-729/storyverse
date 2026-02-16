# 🚀 Push to GitHub - Quick Commands

## Step 1: Create GitHub Repository

1. Go to: **https://github.com/new**
2. Repository name: `storyverse`
3. **Don't** check "Initialize with README"
4. Click **"Create repository"**

## Step 2: Push Code

Run these commands (replace `YOUR_USERNAME`):

```bash
git remote add origin https://github.com/YOUR_USERNAME/storyverse.git
git branch -M main
git push -u origin main
```

## Step 3: Deploy to Vercel

1. Go to: **https://vercel.com/new**
2. Import your GitHub repository
3. Add environment variables (see DEPLOY_NOW.md)
4. Deploy!

## ✅ Done!

Your code is now on GitHub and ready for Vercel deployment!
