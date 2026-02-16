# Quick API Test Guide

Test your configured APIs quickly.

## Prerequisites

Make sure your `.env` file has:
- `MINO_API_KEY` ✅ (already added)
- `PERPLEXITY_API_KEY` ✅ (already added)
- `SUPABASE_URL` (if testing Supabase)
- `DATABASE_URL` (if testing database)

## Test 1: Verify Environment Variables

```bash
# Check if env.ts can load your keys
node -e "require('./src/lib/env.ts')"
```

Or run the verification script:
```bash
npm run verify
```

## Test 2: Test Mino API Directly

### Test Story Generation

```bash
curl -X POST https://api.mino.ai/v1/chat/completions \
  -H "Authorization: Bearer YOUR_MINO_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "mino-story",
    "messages": [
      {"role": "system", "content": "You are a story generator."},
      {"role": "user", "content": "Generate a short story about a brave knight."}
    ],
    "max_tokens": 100
  }'
```

**Expected**: JSON response with story content

### Test Image Generation

```bash
curl -X POST https://api.mino.ai/v1/images/generations \
  -H "Authorization: Bearer YOUR_MINO_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A brave knight in shining armor",
    "n": 1,
    "size": "1024x1024"
  }'
```

**Expected**: JSON with image URL

## Test 3: Test Perplexity API

```bash
curl -X POST https://api.perplexity.ai/chat/completions \
  -H "Authorization: Bearer YOUR_PERPLEXITY_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama-3.1-sonar-large-128k-online",
    "messages": [
      {"role": "user", "content": "What is a good story?"}
    ],
    "max_tokens": 50
  }'
```

**Expected**: JSON response with answer

## Test 4: Test Through Your API

### 1. Start Development Server

```bash
npm run dev
```

### 2. Test Health Endpoint

```bash
curl http://localhost:3000/api/health
```

**Expected**:
```json
{
  "status": "healthy",
  "timestamp": "...",
  "services": {
    "database": "connected"
  }
}
```

### 3. Test Story Creation (requires auth)

```bash
# First, sign in through the UI to get session cookie
# Then test:
curl -X POST http://localhost:3000/api/stories \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "topic": "A brave knight quest"
  }'
```

## Test 5: Verify Provider Integration

### Check Mino Provider

```typescript
// In your code or test file
import { MinoProvider } from '@/services/mino'

const provider = new MinoProvider()
// Should not throw error if API key is valid
```

### Check Perplexity Provider

```typescript
// In your code or test file
import { StoryQualityAgent } from '@/services/quality-agent'

const agent = new StoryQualityAgent()
// Should not throw error if API key is valid
```

## Common Issues & Solutions

### Issue: "MINO_API_KEY is required"
**Solution**: Make sure `.env` file exists and has `MINO_API_KEY=your-key`

### Issue: "401 Unauthorized"
**Solution**: API key might be invalid or expired. Check your Mino/Perplexity dashboard.

### Issue: "Network error"
**Solution**: Check internet connection and API endpoint URLs.

### Issue: "Timeout"
**Solution**: API might be slow. Check timeout settings in provider code.

## Success Indicators

✅ **API Keys Loaded**: No errors when importing `getEnv()`
✅ **Mino API Works**: Story generation returns valid JSON
✅ **Perplexity API Works**: Quality review returns feedback
✅ **Health Check**: `/api/health` returns 200
✅ **Story Creation**: Can create stories through API

## Next Steps After Testing

1. ✅ APIs working → Continue with Supabase setup
2. ✅ All tests pass → Ready for production
3. ❌ Errors found → Check API keys and network

For detailed setup, see [ENV_SETUP_GUIDE.md](ENV_SETUP_GUIDE.md)
