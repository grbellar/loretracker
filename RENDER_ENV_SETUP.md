# Render Environment Variable Setup

## Overview

Render's `fromService` property returns just the hostname (e.g., `loretracker-frontend`), not the full URL. Therefore, we need to **manually set** the frontend and backend URLs in the Render dashboard.

## Required Manual Setup

After deploying to Render, you must manually configure these environment variables in the Render dashboard.

### Frontend Service: `loretracker-frontend`

Navigate to: `loretracker-frontend` → Environment tab

**Add/Update:**
```
VITE_API_URL=https://loretracker-backend.onrender.com
```

**Important:**
- Include the full URL with `https://`
- No trailing slash
- This tells the frontend where to send API requests

### Backend Service: `loretracker-backend`

Navigate to: `loretracker-backend` → Environment tab

**Add/Update:**

1. **FRONTEND_URL** (Render default URL):
   ```
   FRONTEND_URL=https://loretracker-frontend.onrender.com
   ```

2. **CUSTOM_DOMAIN** (your custom domain):
   ```
   CUSTOM_DOMAIN=https://app.loretracker.com
   ```

**Important:**
- Both URLs needed for CORS to work properly
- Include `https://` prefix
- No trailing slashes
- Backend will allow requests from BOTH URLs

## Step-by-Step Instructions

### 1. Deploy the Code

First, commit and push your changes:

```bash
git add .
git commit -m "Fix CORS and API routing configuration"
git push origin main
```

Wait for both services to deploy.

### 2. Configure Frontend Environment

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click on `loretracker-frontend` service
3. Click the "Environment" tab
4. Look for `VITE_API_URL`:
   - If it exists, click "Edit" and set value to: `https://loretracker-backend.onrender.com`
   - If it doesn't exist, click "Add Environment Variable":
     - Key: `VITE_API_URL`
     - Value: `https://loretracker-backend.onrender.com`
5. Click "Save Changes"
6. **Trigger a manual redeploy** (the frontend needs to rebuild with the new env var)

### 3. Configure Backend Environment

1. In Render Dashboard, click on `loretracker-backend` service
2. Click the "Environment" tab
3. Add/Update `FRONTEND_URL`:
   - Key: `FRONTEND_URL`
   - Value: `https://loretracker-frontend.onrender.com`
4. Verify `CUSTOM_DOMAIN`:
   - Should already be set from render.yaml
   - Key: `CUSTOM_DOMAIN`
   - Value: `https://app.loretracker.com`
5. Click "Save Changes"
6. Backend will automatically redeploy

### 4. Verify Configuration

After both services finish deploying:

#### Check Frontend Env Vars
- `NODE_ENV=production` ✅
- `VITE_API_URL=https://loretracker-backend.onrender.com` ✅

#### Check Backend Env Vars
- `FLASK_ENV=production` ✅
- `FRONTEND_URL=https://loretracker-frontend.onrender.com` ✅
- `CUSTOM_DOMAIN=https://app.loretracker.com` ✅
- `DATABASE_URL` (auto-populated from PostgreSQL) ✅
- `NEO4J_URI` (should already be set) ✅
- `NEO4J_PASSWORD` (should already be set) ✅
- `OPENAI_API_KEY` (should already be set) ✅
- `SECRET_KEY` (auto-generated) ✅

### 5. Test Production

1. **Visit your custom domain**: `https://app.loretracker.com`
2. **Open DevTools** (F12) → Console tab
3. **Try to log in**
4. **Check for errors**:
   - ❌ Should NOT see: "Unexpected token '<'"
   - ❌ Should NOT see: CORS errors
   - ✅ Should see: Successful API requests

5. **Check Network tab**:
   - API requests should go to: `https://loretracker-backend.onrender.com/api/*`
   - Responses should be JSON (not HTML)
   - Status codes: 200/201 for success

## Why Manual Configuration?

Render's YAML configuration has limitations:

1. **`fromService` returns hostname only**:
   - Returns: `loretracker-frontend`
   - Needed: `https://loretracker-frontend.onrender.com`

2. **Cannot construct URLs in YAML**:
   - No string concatenation or templating in YAML
   - Cannot dynamically add `https://` prefix

3. **Frontend needs backend URL at build time**:
   - Vite embeds `VITE_API_URL` into the built JavaScript
   - Must be set before frontend build runs

4. **Backend needs frontend URL at runtime**:
   - Used for CORS allowed origins
   - Can be changed without rebuilding

## Alternative: Use render.yaml with Fixed URLs

If you prefer to manage everything in `render.yaml`, you can hardcode the URLs:

```yaml
services:
  - type: web
    name: loretracker-frontend
    envVars:
      - key: VITE_API_URL
        value: https://loretracker-backend.onrender.com

  - type: web
    name: loretracker-backend
    envVars:
      - key: FRONTEND_URL
        value: https://loretracker-frontend.onrender.com
      - key: CUSTOM_DOMAIN
        value: https://app.loretracker.com
```

**Pros:**
- Everything in one file
- Easier to track in git

**Cons:**
- URLs are hardcoded
- Must update render.yaml if service names change
- Must redeploy to change URLs

Currently using the manual approach for maximum flexibility.

## Troubleshooting

### Issue: Frontend still hits wrong URL

**Check:**
```bash
# In browser console:
console.log(import.meta.env.VITE_API_URL)
# Should output: https://loretracker-backend.onrender.com
```

**Fix:**
- Verify `VITE_API_URL` is set in Render dashboard
- **Trigger manual redeploy** of frontend (env vars require rebuild)
- Clear browser cache

### Issue: CORS errors persist

**Check:**
- Both `FRONTEND_URL` and `CUSTOM_DOMAIN` set in backend?
- Do they include `https://`?
- No trailing slashes?

**Fix:**
- Update backend environment variables
- Backend will auto-redeploy
- Check backend logs for allowed origins list

### Issue: Environment variable not taking effect

**Frontend:**
- Env vars are embedded at build time
- Must **manually trigger redeploy** after changing `VITE_API_URL`
- Go to service → Manual Deploy → Deploy Latest Commit

**Backend:**
- Env vars are read at runtime
- Auto-redeploys when changed
- Check logs to verify new value loaded

## Summary

**Manual steps required:**

1. ✅ Deploy code to Render
2. ✅ Set `VITE_API_URL` in frontend service
3. ✅ Trigger manual redeploy of frontend
4. ✅ Set `FRONTEND_URL` in backend service
5. ✅ Verify `CUSTOM_DOMAIN` in backend service
6. ✅ Test at `https://app.loretracker.com`

After completing these steps, your app should work correctly!
