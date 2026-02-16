# StoryVerse Auto-Deployment Script
# This script automates GitHub and Vercel deployment

Write-Host "🚀 StoryVerse Auto-Deployment" -ForegroundColor Cyan
Write-Host "==============================" -ForegroundColor Cyan
Write-Host ""

# Check if git is initialized
if (-not (Test-Path ".git")) {
    Write-Host "❌ Git not initialized. Initializing..." -ForegroundColor Red
    git init
    git add .
    git commit -m "StoryVerse v4 - Production ready"
}

# Check current git status
Write-Host "📋 Checking git status..." -ForegroundColor Yellow
$status = git status --short
if ($status) {
    Write-Host "⚠️  Uncommitted changes found. Committing..." -ForegroundColor Yellow
    git add .
    git commit -m "Update: Prepare for deployment"
}

# Check if remote exists
$remote = git remote get-url origin 2>$null
if (-not $remote) {
    Write-Host ""
    Write-Host "📦 GitHub Repository Setup" -ForegroundColor Cyan
    Write-Host "=========================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "To push to GitHub, you need to:" -ForegroundColor Yellow
    Write-Host "1. Create a repository at: https://github.com/new" -ForegroundColor White
    Write-Host "2. Then run:" -ForegroundColor White
    Write-Host "   git remote add origin https://github.com/YOUR_USERNAME/storyverse.git" -ForegroundColor Green
    Write-Host "   git branch -M main" -ForegroundColor Green
    Write-Host "   git push -u origin main" -ForegroundColor Green
    Write-Host ""
    
    # Try GitHub CLI if available
    $ghInstalled = Get-Command gh -ErrorAction SilentlyContinue
    if ($ghInstalled) {
        Write-Host "🔍 GitHub CLI detected. Would you like to create repo automatically? (y/n)" -ForegroundColor Cyan
        $response = Read-Host
        if ($response -eq "y" -or $response -eq "Y") {
            Write-Host "Creating GitHub repository..." -ForegroundColor Yellow
            gh repo create storyverse --public --source=. --remote=origin --push
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ Repository created and pushed!" -ForegroundColor Green
            }
        }
    }
} else {
    Write-Host "✅ Git remote configured: $remote" -ForegroundColor Green
    Write-Host ""
    Write-Host "📤 Pushing to GitHub..." -ForegroundColor Yellow
    git branch -M main
    git push -u origin main
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Pushed to GitHub successfully!" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Push failed. Make sure you have:" -ForegroundColor Yellow
        Write-Host "   - Created the repository on GitHub" -ForegroundColor White
        Write-Host "   - Set up authentication (SSH key or token)" -ForegroundColor White
    }
}

Write-Host ""
Write-Host "🌐 Vercel Deployment" -ForegroundColor Cyan
Write-Host "===================" -ForegroundColor Cyan
Write-Host ""

# Check Vercel CLI
$vercelInstalled = Get-Command vercel -ErrorAction SilentlyContinue
if ($vercelInstalled) {
    Write-Host "✅ Vercel CLI detected" -ForegroundColor Green
    Write-Host ""
    Write-Host "Would you like to deploy to Vercel now? (y/n)" -ForegroundColor Cyan
    $response = Read-Host
    if ($response -eq "y" -or $response -eq "Y") {
        Write-Host "Deploying to Vercel..." -ForegroundColor Yellow
        Write-Host "⚠️  Make sure you've added environment variables first!" -ForegroundColor Yellow
        Write-Host ""
        vercel --prod
    } else {
        Write-Host "To deploy manually:" -ForegroundColor Yellow
        Write-Host "1. Go to: https://vercel.com/new" -ForegroundColor White
        Write-Host "2. Import your GitHub repository" -ForegroundColor White
        Write-Host "3. Add environment variables" -ForegroundColor White
        Write-Host "4. Deploy!" -ForegroundColor White
    }
} else {
    Write-Host "📋 To deploy to Vercel:" -ForegroundColor Yellow
    Write-Host "1. Go to: https://vercel.com/new" -ForegroundColor White
    Write-Host "2. Import your GitHub repository" -ForegroundColor White
    Write-Host "3. Add environment variables (see DEPLOY_NOW.md)" -ForegroundColor White
    Write-Host "4. Deploy!" -ForegroundColor White
    Write-Host ""
    Write-Host "Or install Vercel CLI:" -ForegroundColor Cyan
    Write-Host "   npm i -g vercel" -ForegroundColor Green
}

Write-Host ""
Write-Host "✅ Deployment preparation complete!" -ForegroundColor Green
Write-Host "📚 See DEPLOY_NOW.md for detailed instructions" -ForegroundColor Cyan
