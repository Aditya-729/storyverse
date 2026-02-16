# Environment Variables Setup Guide

Complete guide to setting up your `.env` file with live API keys and links.

## Quick Start

1. Copy `.env.example` to `.env`
2. Follow the sections below to get each value
3. Run `npm run verify` to test your configuration

---

## 1. Supabase Configuration

### Step 1.1: Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign in or create account
3. Click **New Project**
4. Fill in project details
5. Wait 2-3 minutes for setup

### Step 1.2: Get Database URL

1. In Supabase Dashboard, go to **Settings** → **Database**
2. Scroll to **Connection string**
3. Select **URI** tab
4. Copy the connection string
5. Replace `[YOUR-PASSWORD]` with your database password

**Example:**
```
DATABASE_URL="postgresql://postgres:mySecurePassword123@db.abcdefghijklmnop.supabase.co:5432/postgres"
```

### Step 1.3: Get API Keys

1. Go to **Settings** → **API**
2. Copy these values:

**Project URL:**
```
SUPABASE_URL="https://abcdefghijklmnop.supabase.co"
NEXT_PUBLIC_SUPABASE_URL="https://abcdefghijklmnop.supabase.co"
```

**anon public key:**
```
SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**service_role key** (keep secret!):
```
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Step 1.4: Create Storage Bucket

1. Go to **Storage** in Supabase dashboard
2. Click **New bucket**
3. Name: `storyverse`
4. Set to **Private** (we use signed URLs)
5. Click **Create bucket**

---

## 2. Mino API Setup

### Option A: Official Mino AI

1. Go to [https://mino.ai](https://mino.ai)
2. Sign up for an account
3. Navigate to API settings
4. Generate an API key
5. Copy the key

**Add to .env:**
```env
MINO_API_KEY="sk-mino-xxxxxxxxxxxxx"
MINO_BASE_URL="https://api.mino.ai/v1"
MINO_MODEL="mino-story"
```

### Option B: Custom Mino Provider

If you have a custom Mino-compatible provider:

```env
MINO_API_KEY="your-custom-api-key"
MINO_BASE_URL="https://your-provider.com/v1"
MINO_MODEL="your-model-name"
```

**Live API Endpoints:**
- Chat: `https://api.mino.ai/v1/chat/completions`
- Images: `https://api.mino.ai/v1/images/generations`
- Audio: `https://api.mino.ai/v1/audio/speech`

---

## 3. Perplexity AI Setup

1. Go to [https://www.perplexity.ai](https://www.perplexity.ai)
2. Sign up for an account
3. Navigate to **API** section
4. Generate an API key
5. Copy the key

**Add to .env:**
```env
PERPLEXITY_API_KEY="pplx-xxxxxxxxxxxxx"
PERPLEXITY_BASE_URL="https://api.perplexity.ai"
```

**Live API Endpoint:**
- Chat: `https://api.perplexity.ai/chat/completions`
- Models: `https://api.perplexity.ai/models`

**Note:** Perplexity is ONLY used for:
- Quality reviews
- Cost optimization suggestions
- Analytics

It is NOT used for story/image/audio generation (that's Mino).

---

## 4. Application URLs

### Local Development

```env
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
NODE_ENV="development"
```

### Production (After Vercel Deployment)

1. Deploy to Vercel (see [DEPLOYMENT.md](DEPLOYMENT.md))
2. Get your Vercel URL: `https://your-project.vercel.app`
3. Update:

```env
NEXT_PUBLIC_BASE_URL="https://your-project.vercel.app"
NODE_ENV="production"
```

### Custom Domain (Optional)

If you set up a custom domain:

```env
NEXT_PUBLIC_BASE_URL="https://storyverse.yourdomain.com"
```

---

## 5. Worker Configuration

### Generate Worker Secret

Generate a secure random string:

**macOS/Linux:**
```bash
openssl rand -hex 32
```

**Windows (PowerShell):**
```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
```

**Or use online generator:**
- [Random.org](https://www.random.org/strings/)

**Add to .env:**
```env
WORKER_SECRET="a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6"
```

### Worker Settings

**For local development:**
```env
WORKER_ENABLED="true"
WORKER_POLL_INTERVAL_MS="5000"
```

**For Vercel (frontend only):**
```env
WORKER_ENABLED="false"
```

**For worker processes (Railway/Render/VPS):**
```env
WORKER_ENABLED="true"
WORKER_POLL_INTERVAL_MS="5000"
```

---

## 6. Optional Services

### OpenAI Moderation (Optional)

If you want content moderation:

1. Go to [https://platform.openai.com](https://platform.openai.com)
2. Create API key
3. Add to .env:

```env
OPENAI_MODERATION_API_KEY="sk-xxxxxxxxxxxxx"
```

### TTS Provider (Optional)

If not using Mino for TTS:

**ElevenLabs:**
```env
TTS_API_KEY="your-elevenlabs-key"
TTS_PROVIDER="elevenlabs"
```

**OpenAI:**
```env
TTS_API_KEY="sk-xxxxxxxxxxxxx"
TTS_PROVIDER="openai"
```

---

## 7. Complete .env Template

Here's a complete template with all variables:

```env
# Database
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres"

# Supabase
SUPABASE_URL="https://[PROJECT].supabase.co"
SUPABASE_ANON_KEY="[ANON_KEY]"
SUPABASE_SERVICE_ROLE_KEY="[SERVICE_ROLE_KEY]"
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="[ANON_KEY]"

# Mino (Generation)
MINO_API_KEY="[MINO_KEY]"
MINO_BASE_URL="https://api.mino.ai/v1"
MINO_MODEL="mino-story"

# Perplexity (Review/Analytics)
PERPLEXITY_API_KEY="[PERPLEXITY_KEY]"
PERPLEXITY_BASE_URL="https://api.perplexity.ai"

# App
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
NODE_ENV="development"

# Workers
WORKER_SECRET="[GENERATE_RANDOM_32_CHARS]"
WORKER_ENABLED="true"
WORKER_POLL_INTERVAL_MS="5000"

# Storage
STORAGE_BUCKET="storyverse"

# Features
ENABLE_STORY_REVIEW="false"
ENABLE_REALTIME="true"
```

---

## 8. Verification

After setting up your `.env` file:

```bash
# Test all connections
npm run verify
```

Expected output:
```
✅ Environment Variables: All required variables present
✅ Database Connection: Connected successfully
✅ Supabase Connection: Connected successfully
✅ Mino Provider: API accessible
✅ Perplexity Provider: API accessible
✅ Storage Write: Write test successful
✅ Realtime Broadcast: Broadcast test successful
```

---

## 9. Common Issues

### Issue: "Missing environment variables"

**Solution:** Check that all required variables are set and don't have quotes around values incorrectly.

### Issue: "Database connection failed"

**Solution:** 
- Verify `DATABASE_URL` is correct
- Check password doesn't have special characters (URL encode if needed)
- Ensure database is accessible

### Issue: "Supabase connection failed"

**Solution:**
- Verify API keys are correct
- Check project is active
- Ensure `NEXT_PUBLIC_*` variables match regular variables

### Issue: "Provider API error"

**Solution:**
- Verify API keys are valid
- Check API rate limits
- Review provider status pages

---

## 10. Security Best Practices

1. **Never commit `.env` to git** (it's in `.gitignore`)
2. **Use different keys for development and production**
3. **Rotate keys regularly**
4. **Keep `SUPABASE_SERVICE_ROLE_KEY` secret** (has admin access)
5. **Use environment variables in production** (Vercel, Railway, etc.)

---

## Quick Reference Links

- **Supabase Dashboard**: https://app.supabase.com
- **Mino AI**: https://mino.ai
- **Perplexity AI**: https://www.perplexity.ai
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Random Key Generator**: https://www.random.org/strings/

---

## Next Steps

1. ✅ Fill in all `.env` variables
2. ✅ Run `npm run verify`
3. ✅ Run `npm run bootstrap` (sets up database)
4. ✅ Start development: `npm run dev`
5. ✅ Start worker: `npm run worker`

For production deployment, see [DEPLOYMENT.md](DEPLOYMENT.md).
