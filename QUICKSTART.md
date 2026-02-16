# StoryVerse Quick Start

Get StoryVerse running in 5 minutes.

## Prerequisites

- Node.js 18+
- npm or yarn
- A Supabase account (free tier works)
- API keys for AI services (OpenAI recommended)

## 1. Install Dependencies

```bash
npm install
```

## 2. Set Up Supabase

1. Create project at https://supabase.com
2. Create 4 storage buckets: `images`, `audio`, `scene_videos`, `final_videos`
3. Make all buckets public
4. Copy your credentials

## 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
DATABASE_URL="postgresql://..."
SUPABASE_URL="https://..."
SUPABASE_ANON_KEY="..."
SUPABASE_SERVICE_ROLE_KEY="..."
LLM_API_KEY="sk-..."
IMAGE_API_KEY="sk-..."  # Can be same as LLM_API_KEY
TTS_API_KEY="..."       # ElevenLabs or OpenAI
```

## 4. Set Up Database

```bash
npm run db:generate
npm run db:push
```

## 5. Install ffmpeg

**macOS:**
```bash
brew install ffmpeg
```

**Linux:**
```bash
sudo apt-get install ffmpeg
```

**Windows:** Download from https://ffmpeg.org

## 6. Start the App

**Terminal 1:**
```bash
npm run dev
```

**Terminal 2:**
```bash
npm run worker
```

## 7. Create Your First Story

1. Open http://localhost:3000
2. Enter a topic
3. Click "Create Story"
4. Watch it generate!

## That's It!

For detailed setup, see [SETUP.md](SETUP.md)

For deployment, see [DEPLOYMENT.md](DEPLOYMENT.md)

For architecture details, see [ARCHITECTURE.md](ARCHITECTURE.md)
