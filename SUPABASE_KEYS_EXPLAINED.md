# Supabase Keys Explained

## 🔑 Three Types of Keys

### 1. **anon key** (Publishable Key) ✅ You Added This!
- **Also called**: "Publishable Key" or "anon public key"
- **Where to use**: Client-side code (browser, React components)
- **Permissions**: Limited - respects Row Level Security (RLS) policies
- **Safe to expose**: ✅ YES - Can be in your frontend code
- **What it does**: Users can only access data they're allowed to see based on RLS policies

**Example**: When a user creates a story, they can only see their own stories.

### 2. **service_role key** ⚠️ You Still Need This!
- **Also called**: "Service Role Key" or "Secret Key"
- **Where to use**: Server-side only (API routes, backend)
- **Permissions**: Full admin access - bypasses all security
- **Safe to expose**: ❌ NO - Never expose to client!
- **What it does**: Can access all data, create users, manage database, etc.

**Example**: Your API routes need this to:
- Create stories in the database
- Manage workspaces
- Upload files to storage
- Run admin operations

### 3. **Publishable Key** (sb_publishable_...)
- This is the same as the **anon key**
- Just a different name/format
- You can use either one

## 📋 What You Need for StoryVerse

### For Your `.env` File:

```env
# Client-side (safe to expose)
NEXT_PUBLIC_SUPABASE_URL="https://awqeyvmfexscchcjrnxo.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key-here"  ✅ You have this!

# Server-side (keep secret!)
SUPABASE_URL="https://awqeyvmfexscchcjrnxo.supabase.co"
SUPABASE_ANON_KEY="your-anon-key-here"  ✅ You have this!
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key-here"  ⚠️ You still need this!
```

## 🔍 How to Get service_role Key

1. Go to your Supabase dashboard
2. Click **Settings** (left sidebar)
3. Click **API** (in settings menu)
4. Scroll down to **Project API keys** section
5. Look for **service_role** key (it's usually hidden - click "Reveal" or "Show")
6. **⚠️ WARNING**: This key has full admin access - keep it secret!

## 🎯 Why You Need Both

### anon key (Client-side)
- Used in React components
- Users can read/write their own data
- Protected by Row Level Security

### service_role key (Server-side)
- Used in API routes (`/api/stories`, etc.)
- Needed for:
  - Creating stories in database
  - Managing workspaces
  - Uploading files
  - Admin operations

## ✅ Current Status

- [x] **anon key** - Added ✅
- [ ] **service_role key** - Still needed ⚠️
- [ ] **Database URL** - Still needed

## 🚀 After Getting service_role Key

1. Add it to `.env` as `SUPABASE_SERVICE_ROLE_KEY`
2. Get database URL from Settings → Database
3. Run: `npm run db:push`
4. Run: `npm run bootstrap`
5. Start: `npm run dev`

## 🔐 Security Reminder

- ✅ **anon key**: Safe in frontend code
- ❌ **service_role key**: NEVER expose to frontend - only in `.env` file (server-side)
