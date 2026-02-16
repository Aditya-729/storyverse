# Configuration Verification Checklist

## ✅ Required Credentials

### Supabase Configuration
- [ ] `SUPABASE_URL` - Should be: `https://awqeyvmfexscchcjrnxo.supabase.co`
- [ ] `SUPABASE_ANON_KEY` - Your anon/public key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` - Your service_role key (secret!)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` - Same as SUPABASE_URL
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Same as SUPABASE_ANON_KEY

### Database
- [ ] `DATABASE_URL` - Format: `postgresql://postgres:PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres`

### AI Providers
- [x] `MINO_API_KEY` - Already configured ✅
- [x] `PERPLEXITY_API_KEY` - Already configured ✅

## 🔍 How to Verify

### 1. Check .env File
Make sure your `.env` file has all the above variables with actual values (not placeholders).

### 2. Run Verification Script
```bash
npm run verify
```

This will check:
- ✅ Environment variables are present
- ✅ Database connection works
- ✅ Supabase connection works
- ✅ Mino API is accessible
- ✅ Perplexity API is accessible
- ✅ Storage write test
- ✅ Realtime broadcast test

### 3. Test Database Connection
```bash
npm run db:generate
npm run db:push
```

If these work, your database is configured correctly!

### 4. Test API Endpoint
```bash
npm run dev
# Then in another terminal:
curl http://localhost:3000/api/health
```

Should return:
```json
{
  "status": "healthy",
  "timestamp": "...",
  "services": {
    "database": "connected"
  }
}
```

## ⚠️ Common Issues

### "Missing Supabase environment variables"
- Check that all SUPABASE_* variables are in .env
- Make sure values don't have extra quotes
- Restart dev server after changing .env

### "Database connection failed"
- Verify DATABASE_URL is correct
- Check password doesn't have special characters (URL encode if needed)
- Ensure database is accessible

### "Authentication required"
- Make sure you're signed in to Supabase
- Check that anon key is correct
- Verify service_role key is set

## ✅ Success Indicators

When everything is configured correctly:
- ✅ `npm run verify` shows all green checkmarks
- ✅ `npm run db:push` completes without errors
- ✅ `npm run dev` starts without errors
- ✅ `/api/health` returns healthy status
- ✅ You can create stories without errors

## Next Steps After Verification

1. **Bootstrap database**:
   ```bash
   npm run bootstrap
   ```

2. **Start development**:
   ```bash
   npm run dev
   ```

3. **Test story creation**:
   - Go to http://localhost:3000
   - Try creating a story
   - Should work without errors!
