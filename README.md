# StoryVerse v4

**Production-grade AI-powered story-to-video generation platform**

StoryVerse transforms text prompts into complete video stories with AI-generated narration, images, and seamless video composition.

## Features

- 🎬 **Complete Story Generation**: From topic to finished video
- 🎨 **AI-Generated Assets**: Images, narration, and scene composition
- 👥 **Team Collaboration**: Workspaces with role-based access control
- ✅ **Human-in-the-Loop**: Approval checkpoints for quality control
- 🔄 **Reproducible Reruns**: Deterministic story regeneration
- 🔍 **Asset Lineage**: Track asset derivation and transformations
- 🛠️ **Self-Healing**: Automated repair worker for stuck workflows
- 🔐 **Production-Ready**: Audit logging, quota management, provider routing

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TailwindCSS
- **Backend**: Next.js API Routes, Node.js Workers
- **Database**: PostgreSQL (via Prisma ORM)
- **Auth & Storage**: Supabase
- **AI Providers**: Mino (generation), Perplexity (review/analytics)
- **Deployment**: Vercel (frontend), Node.js processes (workers)

## 🚀 Quick Deploy

### Deploy to GitHub + Vercel (5 minutes)

1. **Push to GitHub:**
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/storyverse.git
   git branch -M main
   git push -u origin main
   ```

2. **Deploy to Vercel:**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your GitHub repository
   - Add environment variables (see `DEPLOY_NOW.md`)
   - Deploy!

📚 **Full guide**: See `DEPLOY_NOW.md` or `QUICK_DEPLOY.md`

## Quick Start (Local Development)

### Prerequisites

- Node.js 18+
- PostgreSQL database (Supabase)
- Supabase account
- Mino API key
- Perplexity API key

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/storyverse.git
cd storyverse

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# Set up database
npm run db:generate
npm run db:push

# Bootstrap Supabase
npm run bootstrap

# Verify setup
npm run verify
```

### Development

```bash
# Start frontend
npm run dev

# Start workflow worker (in separate terminal)
npm run worker

# Start repair worker (optional)
npm run worker:repair
```

## Documentation

- [Setup Guide](SETUP.md) - Detailed local development setup
- [Deployment Guide](DEPLOYMENT.md) - Production deployment instructions
- [Architecture](ARCHITECTURE.md) - System architecture and design decisions
- [Contributing](CONTRIBUTING.md) - Contribution guidelines

## Project Structure

```
storyverse/
├── src/
│   ├── app/              # Next.js App Router pages and API routes
│   ├── lib/              # Shared utilities and helpers
│   ├── services/         # External service adapters (LLM, Image, TTS, etc.)
│   ├── workflow/         # Workflow engine implementation
│   └── worker/           # Background worker processes
├── prisma/               # Database schema and migrations
├── scripts/              # Utility scripts (bootstrap, verify)
└── public/               # Static assets
```

## Key Concepts

### Workflow Engine

StoryVerse uses a stateful, resumable workflow engine that:
- Supports idempotent operations
- Handles partial failures gracefully
- Tracks step-level progress
- Supports blocking approval steps

### Provider Routing

- **Mino**: Used for all generation operations (story, images, audio, editing)
- **Perplexity**: Used only for review, quality analysis, and cost optimization
- Automatic fallback and circuit breaker protection

### Workspaces

Multi-tenant workspaces with:
- Role-based access control (OWNER, EDITOR, VIEWER)
- Workspace-level quotas
- Isolated storage paths
- Audit logging

## License

MIT

## Support

For issues and questions, please open a GitHub issue.
