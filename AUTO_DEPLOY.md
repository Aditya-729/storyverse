# 🤖 Auto-Deploy Script

I've created an automated deployment script that will:

1. ✅ Check git status
2. ✅ Commit any uncommitted changes
3. ✅ Try to push to GitHub (if repo exists)
4. ✅ Guide you through Vercel deployment

## Run the Script

```bash
# PowerShell (Windows)
.\scripts\deploy-all.ps1

# Or Bash (Linux/Mac)
bash scripts/deploy-all.sh
```

## What It Does

### Automatic:
- ✅ Checks git status
- ✅ Commits uncommitted changes
- ✅ Pushes to GitHub (if remote configured)
- ✅ Detects GitHub CLI and offers auto-repo creation
- ✅ Detects Vercel CLI and offers auto-deployment

### Manual Steps (if needed):
- Create GitHub repository (if not using GitHub CLI)
- Add environment variables in Vercel
- First-time GitHub authentication setup

## Quick Commands

If you prefer manual control:

```bash
# 1. Push to GitHub
git remote add origin https://github.com/YOUR_USERNAME/storyverse.git
git branch -M main
git push -u origin main

# 2. Deploy to Vercel (if CLI installed)
vercel --prod
```

## Environment Variables

Don't forget to add these in Vercel:
- Copy all from your `.env` file
- See `DEPLOY_NOW.md` for full list
