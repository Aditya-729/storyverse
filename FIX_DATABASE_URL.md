# Fix DATABASE_URL

## ⚠️ Issue Found

Your `DATABASE_URL` has a duplicate `.supabase.co` in it:

**Current (Wrong):**
```
db.awqeyvmfexscchcjrnxo.supabase.co.supabase.co:5432
```

**Should Be:**
```
db.awqeyvmfexscchcjrnxo.supabase.co:5432
```

## 🔧 How to Fix

### Option 1: Edit .env File Manually

1. Open your `.env` file
2. Find the line with `DATABASE_URL`
3. Remove the duplicate `.supabase.co`
4. It should look like:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
   ```

### Option 2: Get Correct URL from Supabase

1. Go to Supabase Dashboard
2. Settings → Database
3. Connection string → URI tab
4. Copy the connection string
5. It should be:
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres
   ```
6. Replace `[YOUR-PASSWORD]` with your actual password
7. Replace the DATABASE_URL in your .env file

## ✅ Correct Format

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
```

**Key points:**
- Only ONE `.supabase.co` (not two!)
- Format: `db.[PROJECT-REF].supabase.co:5432`
- Your project ref: `awqeyvmfexscchcjrnxo`

## 🧪 After Fixing

Test the connection:
```bash
npm run db:push
```

Should connect successfully!
