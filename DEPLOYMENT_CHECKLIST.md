# Deployment Checklist - Production API Fix

## Issue Summary

**Problem:** Frontend getting HTML instead of JSON from API calls in production
**Root Cause:** Frontend and backend deployed separately, frontend making relative API calls to itself
**Error:** `SyntaxError: Unexpected token '<', "<!doctype "... is not valid JSON`

## Solution Overview

Created centralized API client that:
- ✅ Uses relative URLs in development (Vite proxy)
- ✅ Uses absolute URLs in production (from `VITE_API_URL`)
- ✅ Handles CORS and credentials properly
- ✅ Provides type-safe API methods

## Files Changed

### Frontend Changes
1. ✅ `/frontend/src/config/api.ts` - NEW: API URL configuration
2. ✅ `/frontend/src/services/api.ts` - NEW: Centralized API client
3. ✅ `/frontend/src/contexts/AuthContext.tsx` - UPDATED: Use API client
4. ✅ `/frontend/.env.example` - NEW: Environment variable documentation

### Backend Changes
1. ✅ `/backend/config.py` - UPDATED: Session cookie settings for cross-origin

### Deployment Config
1. ✅ `/render.yaml` - UPDATED: Add `VITE_API_URL` environment variable

### Documentation
1. ✅ `MIGRATION_API_FIX.md` - Complete migration guide
2. ✅ `DEPLOYMENT_CHECKLIST.md` - This file

## Pre-Deployment Checklist

### 1. Code Review
- [ ] Review all changes in this commit
- [ ] Verify `render.yaml` has `VITE_API_URL` correctly configured
- [ ] Verify backend CORS settings allow frontend URL
- [ ] Test locally to ensure nothing broke

### 2. Local Testing
```bash
# Terminal 1: Backend
cd backend
source .venv/bin/activate
python app.py

# Terminal 2: Frontend
cd frontend
npm run dev

# Test in browser
# 1. Visit http://localhost:5173
# 2. Try login/signup
# 3. Check Network tab - API calls should go to localhost:5001
```

### 3. Environment Variables Check

**Backend (loretracker-backend):**
- [x] `DATABASE_URL` - Auto from PostgreSQL service
- [x] `NEO4J_URI` - Manual (already set)
- [x] `NEO4J_USERNAME` - Set to "neo4j"
- [x] `NEO4J_PASSWORD` - Manual (already set)
- [x] `OPENAI_API_KEY` - Manual (already set)
- [x] `SECRET_KEY` - Auto-generated
- [x] `FLASK_ENV` - Set to "production"
- [ ] `FRONTEND_URL` - **MUST SET MANUALLY** - `https://loretracker-frontend.onrender.com`
- [x] `CUSTOM_DOMAIN` - Set in render.yaml to `https://app.loretracker.com`

**Frontend (loretracker-frontend):**
- [x] `NODE_ENV` - Set to "production"
- [ ] `VITE_API_URL` - **MUST SET MANUALLY** - `https://loretracker-backend.onrender.com`

## Deployment Steps

### Step 1: Commit and Push

```bash
# Check what's changed
git status

# Stage all changes
git add .

# Commit with descriptive message
git commit -m "Fix production API routing

- Add centralized API client with environment-based URL configuration
- Update AuthContext to use new API client
- Configure VITE_API_URL in render.yaml for production
- Update session cookie settings for cross-origin requests
- Add migration guide and deployment checklist"

# Push to main branch (triggers Render deploy)
git push origin main
```

### Step 2: Monitor Render Deployment

1. Go to Render dashboard: https://dashboard.render.com
2. Watch both services deploy:
   - `loretracker-frontend` - Should rebuild with new env var
   - `loretracker-backend` - Should rebuild with updated config

3. Check build logs for errors:
   - Frontend should show `VITE_API_URL` being set
   - Backend should start without errors

### Step 3: **MANUAL STEP** - Set Environment Variables

**IMPORTANT:** Render's `fromService` doesn't work as expected. You must manually set these:

1. **Frontend Environment Variables:**
   - Go to `loretracker-frontend` service → Environment tab
   - Add/Update: `VITE_API_URL=https://loretracker-backend.onrender.com`
   - Click "Save Changes"
   - **Manually trigger redeploy** (env vars require rebuild for Vite)

2. **Backend Environment Variables:**
   - Go to `loretracker-backend` service → Environment tab
   - Add/Update: `FRONTEND_URL=https://loretracker-frontend.onrender.com`
   - Verify: `CUSTOM_DOMAIN=https://app.loretracker.com`
   - Click "Save Changes"
   - Backend will auto-redeploy

**See `RENDER_ENV_SETUP.md` for detailed step-by-step instructions.**

### Step 4: Test Production

1. **Test Login:**
   ```
   1. Visit https://loretracker-frontend.onrender.com
   2. Open browser DevTools (F12)
   3. Go to Network tab
   4. Try to log in
   5. Check API calls - should go to backend URL
   6. Should NOT see JSON parse errors
   ```

2. **Test API Endpoints:**
   ```
   - Login/Signup
   - Dashboard (loads entities)
   - Create new character/location/item
   - Create new moment
   - View entity details
   ```

3. **Check Console:**
   ```
   - No JSON parse errors
   - No CORS errors
   - Auth check should succeed
   ```

4. **Check Network Tab:**
   ```
   - Requests to `/api/*` should go to backend URL
   - Response should be JSON (not HTML)
   - Status codes should be 200/201 for success
   - Cookies should be set properly
   ```

## Troubleshooting

### Issue: Frontend still hitting frontend URL for API calls

**Symptom:** Network tab shows `https://loretracker-frontend.onrender.com/api/...`

**Fix:**
1. Check if `VITE_API_URL` is set in Render dashboard
2. If missing, manually add it:
   - Go to frontend service → Environment
   - Add: `VITE_API_URL=https://loretracker-backend.onrender.com`
   - Click "Save Changes"
   - Manual redeploy may be needed

### Issue: CORS errors

**Symptom:** Console shows `Access-Control-Allow-Origin` errors

**Fix:**
1. Check backend logs for CORS configuration
2. Verify `FRONTEND_URL` is set correctly in backend
3. If needed, manually set in backend environment:
   ```
   FRONTEND_URL=https://loretracker-frontend.onrender.com
   ```

### Issue: Credentials/cookies not working

**Symptom:** Login succeeds but auth check fails immediately

**Fix:**
1. Verify `SESSION_COOKIE_SECURE=True` in production
2. Verify `SESSION_COOKIE_SAMESITE=None` in production
3. Check backend is using HTTPS
4. Check CORS has `supports_credentials: True`

### Issue: Backend URL has wrong format

**Symptom:** `VITE_API_URL` is set but missing `https://`

**Fix:**
The `render.yaml` uses `property: host` which should include protocol.
If not, manually set in frontend environment:
```
VITE_API_URL=https://loretracker-backend.onrender.com
```

## Rollback Plan

If deployment fails catastrophically:

```bash
# Revert the commit
git revert HEAD

# Push to trigger rollback deploy
git push origin main
```

Then investigate issues before attempting again.

## Post-Deployment Tasks

After successful deployment:

1. [ ] Test all major features in production
2. [ ] Monitor error logs for 24 hours
3. [ ] Update remaining components to use API client (see MIGRATION_API_FIX.md)
4. [ ] Consider adding retry logic to API client
5. [ ] Consider adding loading/error states to components
6. [ ] Add TypeScript types for API responses

## Success Criteria

✅ Login works without JSON parse errors
✅ Dashboard loads data from backend
✅ Can create entities and moments
✅ No CORS errors in console
✅ API calls go to backend URL (verify in Network tab)
✅ Session persists across page refreshes

## Next Steps

See `MIGRATION_API_FIX.md` for:
- List of files still using direct `fetch()` calls
- Migration examples for each component
- Best practices for using the API client
