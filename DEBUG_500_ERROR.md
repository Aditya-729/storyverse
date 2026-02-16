# Debugging 500 Internal Server Error

## Current Status
You're getting a 500 error when trying to create a story.

## What I've Done

1. ✅ Created test route (`/api/stories/test`) - works without auth
2. ✅ Improved error handling - better error messages
3. ✅ Made queue optional - won't fail if queue has issues
4. ✅ Better auth error handling - returns 401 instead of 500

## How to Debug

### Step 1: Check Terminal Output
Look at the terminal where `npm run dev` is running. You should see the actual error message there.

**Common errors you might see:**

1. **"Missing Supabase environment variables"**
   - Fix: Check `.env` file has all SUPABASE_* variables

2. **"Can't reach database server"**
   - Fix: Check DATABASE_URL is correct
   - Test: `npm run db:push`

3. **"Prisma Client validation error"**
   - Fix: Run `npm run db:generate`

4. **"Unauthorized"**
   - This is expected - the test route should handle it

### Step 2: Test the Test Route Directly

Try calling the test route directly:

```bash
curl -X POST http://localhost:3001/api/stories/test \
  -H "Content-Type: application/json" \
  -d '{"topic": "test story"}'
```

This will show you the exact error.

### Step 3: Check Browser Console

Open browser DevTools (F12) and check:
- Console tab for JavaScript errors
- Network tab to see the actual API response

## Most Likely Issues

### 1. Prisma Client Not Generated
```bash
npm run db:generate
```

### 2. Database Connection
The DATABASE_URL might be wrong or database might not be accessible.

### 3. Missing Environment Variables
Check that all variables in `.env` are set (no empty values).

## Quick Fixes

### If it's an auth issue:
The test route should work. Make sure the frontend is trying it.

### If it's a database issue:
```bash
# Test connection
npm run db:push

# Regenerate Prisma client
npm run db:generate
```

### If it's a Prisma error:
```bash
npm run db:generate
npm run db:push
```

## Next Steps

1. **Check terminal output** - Copy the exact error message
2. **Try test route directly** - Use curl command above
3. **Check browser console** - Look for JavaScript errors
4. **Verify .env file** - All variables should have values

## What to Share

If you need help, share:
- The exact error message from terminal
- The response from test route (curl command)
- Any errors in browser console

---

**The improved error handling should now show you the actual problem!**
