# ⚠️ URGENT: Fix DATABASE_URL

## Problem
Your `DATABASE_URL` in `.env` is either:
- Empty
- Missing the `postgresql://` protocol
- Has wrong format

## ✅ Correct Format

Your `DATABASE_URL` should look exactly like this:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
```

**Important:**
- Must start with `postgresql://`
- Replace `YOUR_PASSWORD` with your actual password
- Only ONE `.supabase.co` (not two!)
- Must be in quotes

## 🔧 How to Fix

### Step 1: Open .env File
Open `F:\Mino AI Video Stories\.env` in a text editor

### Step 2: Find DATABASE_URL Line
Look for a line that starts with `DATABASE_URL=`

### Step 3: Replace It
Replace the entire line with:

```env
DATABASE_URL="postgresql://postgres:YOUR_ACTUAL_PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
```

**Replace `YOUR_ACTUAL_PASSWORD` with your real password!**

### Step 4: Get Password from Supabase (Easiest)

1. Go to: https://app.supabase.com
2. Select your project
3. Go to: **Settings → Database**
4. Scroll to **Connection string**
5. Click **URI** tab
6. Copy the ENTIRE connection string
7. It will look like:
   ```
   postgresql://postgres.xxxxx:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres
   ```
8. Or the direct connection:
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres
   ```
9. Paste it into your `.env` file as:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
   ```

## ✅ After Fixing

Test the connection:
```bash
npm run db:push
```

Should connect successfully!

## 🆘 If You Don't Know Your Password

1. Go to Supabase Dashboard
2. Settings → Database
3. Click "Reset database password"
4. Set a new password
5. Use it in the connection string
