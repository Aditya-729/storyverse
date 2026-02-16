# Supabase Setup Guide

## Your Supabase URL
✅ **Confirmed**: `https://awqeyvmfexscchcjrnxo.supabase.co`

This is a valid Supabase project URL.

## Next Steps: Get Your Credentials

### 1. Go to Supabase Dashboard
Visit: https://app.supabase.com

### 2. Select Your Project
Find the project with URL: `awqeyvmfexscchcjrnxo`

### 3. Get API Keys

**Go to**: Settings → API

You'll need:
- **Project URL**: `https://awqeyvmfexscchcjrnxo.supabase.co` ✅ (you have this)
- **anon public key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (copy this)
- **service_role key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (copy this - keep secret!)

### 4. Get Database URL

**Go to**: Settings → Database

**Under "Connection string"**:
- Select **URI** tab
- Copy the connection string
- Format: `postgresql://postgres:[YOUR-PASSWORD]@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres`
- Replace `[YOUR-PASSWORD]` with your database password

### 5. Update Your .env File

Add these to your `.env` file:

```env
# Supabase
SUPABASE_URL="https://awqeyvmfexscchcjrnxo.supabase.co"
SUPABASE_ANON_KEY="your-anon-key-here"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key-here"
NEXT_PUBLIC_SUPABASE_URL="https://awqeyvmfexscchcjrnxo.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key-here"

# Database
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
```

## Quick Checklist

- [x] Supabase URL: `https://awqeyvmfexscchcjrnxo.supabase.co`
- [ ] Get anon key from Settings → API
- [ ] Get service_role key from Settings → API
- [ ] Get database password (the one you set when creating the project)
- [ ] Get database connection string from Settings → Database
- [ ] Add all to `.env` file
- [ ] Run `npm run db:push` to set up database
- [ ] Run `npm run bootstrap` to initialize workspaces
- [ ] Restart dev server: `npm run dev`

## After Setup

Once you've added all credentials:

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

## Need Help?

If you can't find your database password:
1. Go to Settings → Database
2. Click "Reset database password" if needed
3. Or check your project creation email

If you can't find API keys:
1. Go to Settings → API
2. They're at the top of the page
3. The service_role key is under "Project API keys" section
