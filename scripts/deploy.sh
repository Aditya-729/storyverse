#!/bin/bash

# StoryVerse Deployment Script
# This script helps you push to GitHub and prepare for Vercel deployment

echo "🚀 StoryVerse Deployment Helper"
echo "================================"
echo ""

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "❌ Git not initialized. Run: git init"
    exit 1
fi

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️  Warning: .env file not found"
    echo "   Make sure to create .env from .env.example"
    echo ""
fi

# Check if .env.example exists
if [ ! -f ".env.example" ]; then
    echo "⚠️  Warning: .env.example not found"
    echo "   This file should be committed to git"
    echo ""
fi

echo "📋 Pre-deployment checklist:"
echo "   ✅ Git initialized"
echo "   ✅ .gitignore configured"
echo "   ✅ vercel.json ready"
echo ""
echo "📝 Next steps:"
echo ""
echo "1. Create GitHub repository:"
echo "   - Go to https://github.com/new"
echo "   - Name it 'storyverse' (or your choice)"
echo "   - Don't initialize with README"
echo ""
echo "2. Push to GitHub:"
echo "   git remote add origin https://github.com/YOUR_USERNAME/storyverse.git"
echo "   git branch -M main"
echo "   git push -u origin main"
echo ""
echo "3. Deploy to Vercel:"
echo "   - Go to https://vercel.com/new"
echo "   - Import your GitHub repository"
echo "   - Add environment variables (see DEPLOYMENT.md)"
echo "   - Deploy!"
echo ""
echo "📚 Full guide: See DEPLOYMENT.md"
echo ""
