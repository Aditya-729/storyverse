# Get Your Supabase Credentials

## ✅ What You Have
- **Supabase URL**: `https://awqeyvmfexscchcjrnxo.supabase.co` ✅
- **Publishable Key**: `sb_publishable_9xw1-S807eVSXIiNU4TXHQ_L3E` ✅

## 📋 What You Need to Get

### 1. API Keys (Settings → API)

In your Supabase dashboard:
1. Click **Settings** in the left sidebar
2. Click **API** in the settings menu
3. You'll see:
   - **Project URL**: `https://awqeyvmfexscchcjrnxo.supabase.co` ✅ (you have this)
   - **anon public** key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (copy this)
   - **service_role** key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (copy this - keep secret!)

### 2. Database Connection String (Settings → Database)

In your Supabase dashboard:
1. Click **Settings** in the left sidebar
2. Click **Database** in the settings menu
3. Scroll to **Connection string**
4. Select **URI** tab
5. Copy the connection string
6. It will look like:
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres
   ```
7. Replace `[YOUR-PASSWORD]` with your actual database password

**Note**: If you don't remember your password:
- Check your project creation email
- Or reset it in Settings → Database → Reset database password

## 📝 Update Your .env File

Once you have all credentials, your `.env` should have:

```env
# Supabase
SUPABASE_URL="https://awqeyvmfexscchcjrnxo.supabase.co"
SUPABASE_ANON_KEY="your-anon-key-from-settings-api"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key-from-settings-api"
NEXT_PUBLIC_SUPABASE_URL="https://awqeyvmfexscchcjrnxo.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key-from-settings-api"

# Database
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
```

## 🚀 After Adding Credentials

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Bootstrap (creates workspaces, quotas, etc.)
npm run bootstrap

# Verify everything works
npm run verify

# Start development
npm run dev
```

## Quick Checklist

- [x] Supabase URL: `https://awqeyvmfexscchcjrnxo.supabase.co`
- [ ] Get anon key from Settings → API
- [ ] Get service_role key from Settings → API  
- [ ] Get database connection string from Settings → Database
- [ ] Add all to `.env` file
- [ ] Run `npm run db:push`
- [ ] Run `npm run bootstrap`
- [ ] Test with `npm run dev`
