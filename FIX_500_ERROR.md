# Fixing 500 Internal Server Error

## Issue
Getting "500 Internal Server Error" when trying to create a story.

## Common Causes

### 1. Authentication Not Set Up
The API requires Supabase authentication, but you might not be signed in.

**Solution**: You need to implement authentication first, or temporarily allow unauthenticated requests for testing.

### 2. Database Connection Issue
Even though `db:push` worked, there might be runtime connection issues.

**Check**: Look at server terminal for Prisma errors.

### 3. Missing Environment Variables
Some variables might not be loaded correctly.

**Check**: Verify all variables in `.env` are set.

## Quick Fix: Test Without Auth (Development Only)

For testing purposes, you can temporarily bypass auth:

1. Modify `src/app/api/stories/route.ts`
2. Comment out `requireAuth()` temporarily
3. Use a test user ID

**⚠️ WARNING**: Only for development! Never do this in production.

## Better Solution: Set Up Authentication

### Option 1: Use Supabase Auth UI

1. Install Supabase Auth helpers
2. Add login page
3. Users sign in before creating stories

### Option 2: Create Test User

1. Go to Supabase Dashboard
2. Authentication → Users
3. Create a test user
4. Sign in with that user

## Check Server Logs

Look at your terminal where `npm run dev` is running. The actual error should be logged there. Common errors:

- `Missing Supabase environment variables`
- `Can't reach database server`
- `Prisma Client validation error`
- `Unauthorized`

## Debug Steps

1. **Check terminal output** - The actual error is logged there
2. **Check .env file** - All variables should be set
3. **Test database connection**:
   ```bash
   npm run db:push
   ```
4. **Test API directly**:
   ```bash
   curl -X POST http://localhost:3001/api/stories \
     -H "Content-Type: application/json" \
     -d '{"topic": "test story"}'
   ```

## Most Likely Issue

Since you just set up Supabase, the most likely issue is:
- **No user is authenticated** - The API requires a signed-in user
- **Supabase auth not configured in frontend** - Need to add auth UI

## Next Steps

1. Check the terminal output for the actual error message
2. Implement authentication UI (login page)
3. Or temporarily modify API to work without auth for testing
