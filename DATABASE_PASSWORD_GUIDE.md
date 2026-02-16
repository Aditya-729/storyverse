# Database Password Guide

## ✅ Yes, You Need to Add Your Password!

The `[YOUR-PASSWORD]` is a placeholder - you need to replace it with your **actual database password**.

## 🔍 Where to Find Your Password

### Option 1: You Set It When Creating the Project
- When you created your Supabase project, you set a database password
- Check your project creation email or notes
- This is the password you need

### Option 2: Reset It (If You Forgot)
1. Go to Supabase Dashboard
2. Settings → Database
3. Scroll to "Database password" section
4. Click "Reset database password"
5. Set a new password
6. **Save it securely!**

## 📝 How to Format DATABASE_URL

### Step 1: Get Your Password
- Your actual password (e.g., `MySecurePass123!`)

### Step 2: Replace [YOUR-PASSWORD]
**Before:**
```
postgresql://postgres:[YOUR-PASSWORD]@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres
```

**After (example):**
```
postgresql://postgres:MySecurePass123!@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres
```

### Step 3: Add to .env
```env
DATABASE_URL="postgresql://postgres:MySecurePass123!@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres"
```

## ⚠️ Important Notes

### Special Characters in Password
If your password has special characters, you may need to URL-encode them:

| Character | URL Encoded |
|-----------|-------------|
| `@` | `%40` |
| `#` | `%23` |
| `$` | `%24` |
| `%` | `%25` |
| `&` | `%26` |
| `+` | `%2B` |
| `=` | `%3D` |
| `?` | `%3F` |
| `/` | `%2F` |
| ` ` (space) | `%20` |

**Example:**
If password is `My@Pass#123`, use:
```
postgresql://postgres:My%40Pass%23123@db.awqeyvmfexscchcjrnxo.supabase.co:5432/postgres
```

### Easier Option: Get Connection String from Supabase
1. Go to Settings → Database
2. Connection string → URI tab
3. Supabase will show the connection string **with your password already filled in**
4. Just copy and paste it to your `.env` file!

## ✅ Quick Checklist

- [ ] Get your database password (from creation email or reset it)
- [ ] Replace `[YOUR-PASSWORD]` in the connection string
- [ ] URL-encode special characters if needed
- [ ] Add to `.env` file as `DATABASE_URL`
- [ ] Test with: `npm run db:push`

## 🧪 Test Connection

After adding your password:

```bash
npm run db:push
```

If it connects successfully, you're done! ✅

If you get an error:
- Check password is correct
- Check for special characters (URL encode if needed)
- Verify the URL doesn't have duplicate `.supabase.co`
