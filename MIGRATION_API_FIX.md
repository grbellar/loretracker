# API URL Fix - Migration Guide

## Problem

The production deployment was failing because:
1. Frontend and backend are deployed as **separate services** on Render
2. Frontend was making relative API calls (`/api/auth/status`)
3. In production, these calls hit the frontend server (returning HTML) instead of the backend API
4. This caused JSON parse errors: `SyntaxError: Unexpected token '<', "<!doctype "... is not valid JSON`

## Solution

We've created a centralized API configuration system that:
- Uses **relative URLs in development** (proxied by Vite to `http://localhost:5001`)
- Uses **absolute URLs in production** (environment variable `VITE_API_URL`)

## Changes Made

### 1. New Files Created

#### `/frontend/src/config/api.ts`
- Exports `API_BASE_URL` from environment variable `VITE_API_URL`
- Provides `getApiUrl()` helper to construct full URLs

#### `/frontend/src/services/api.ts`
- Centralized API client with all endpoints
- Automatically adds credentials and uses `getApiUrl()`
- Exports type-safe API methods for all routes:
  - `authApi` - Authentication endpoints
  - `charactersApi` - Character CRUD
  - `locationsApi` - Location CRUD
  - `itemsApi` - Item CRUD
  - `organizationsApi` - Organization CRUD
  - `momentsApi` - Moment CRUD
  - `labelsApi` - Label endpoints
  - `relationshipsApi` - Relationship endpoints
  - `demoApi` - Demo/testing endpoints

#### `/frontend/.env.example`
- Template for environment variables
- Documents `VITE_API_URL` usage

### 2. Files Updated

#### `/frontend/src/contexts/AuthContext.tsx` ✅
- Now uses `authApi` from `services/api.ts`
- All `fetch()` calls replaced with API client methods

#### `/render.yaml` ✅
- Added `VITE_API_URL` environment variable to frontend service
- Auto-populated from backend service URL using `fromService` property

## How to Use the New API Client

### Example: Replace direct fetch calls

**Before:**
```tsx
const response = await fetch('/api/characters/all', {
  credentials: 'include'
});
const data = await response.json();
```

**After:**
```tsx
import { charactersApi } from '../services/api';

const response = await charactersApi.getAll();
const data = await response.json();
```

### Example: POST requests

**Before:**
```tsx
const response = await fetch('/api/moments/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({ title, summary, content })
});
```

**After:**
```tsx
import { momentsApi } from '../services/api';

const response = await momentsApi.create({ title, summary, content });
```

## Files That Still Need Migration

The following files still use direct `fetch()` calls and need to be updated:

### High Priority (Used in production)
1. `/frontend/src/pages/Dashboard.tsx` - Lines 250-254
   - Uses: `charactersApi`, `locationsApi`, `itemsApi`, `organizationsApi`, `momentsApi`

2. `/frontend/src/pages/Timeline.tsx` - Lines 53, 133
   - Uses: `momentsApi.getAll()`, `momentsApi.create()`

3. `/frontend/src/pages/EntityDetail.tsx` - Line 208
   - Uses: `labelsApi.createOnNode()`

4. `/frontend/src/pages/MomentEdit.tsx` - Line 148
   - Uses: `labelsApi.createOnNode()`

5. `/frontend/src/pages/Profile.tsx` - Lines 93, 155, 170, 190, 228, 267, 298
   - Uses: `authApi.me()`, `demoApi.*`

### Migration Template

Replace this pattern:
```tsx
const response = await fetch('/api/endpoint', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify(data)
});
```

With this:
```tsx
import { someApi } from '../services/api';

const response = await someApi.method(data);
```

## Deployment Steps

### 1. Deploy to Render

```bash
# Commit all changes
git add .
git commit -m "Fix production API routing with centralized API client"
git push origin main
```

### 2. Verify Environment Variables

In Render dashboard for `loretracker-frontend`:
- Check that `VITE_API_URL` is set (should auto-populate from backend service)
- Should be something like: `https://loretracker-backend.onrender.com`

### 3. Redeploy

Render will automatically:
1. Build frontend with `VITE_API_URL` set
2. Frontend will now make API calls to the correct backend URL

### 4. Test in Production

1. Visit your frontend URL
2. Try to log in
3. Check browser console - should no longer see JSON parse errors
4. Verify API calls go to backend URL (check Network tab)

## Local Development

No changes needed for local development:

```bash
# Frontend (terminal 1)
cd frontend
npm run dev

# Backend (terminal 2)
cd backend
source .venv/bin/activate
python app.py
```

The Vite proxy still works as before, forwarding `/api/*` to `localhost:5001`.

## Troubleshooting

### Issue: Still getting JSON parse errors

**Check:**
1. Is `VITE_API_URL` set in Render dashboard?
2. Does the backend URL end without a trailing slash?
3. Is the backend service running?

**Fix:**
- Verify environment variable in Render dashboard
- Manually set `VITE_API_URL=https://loretracker-backend.onrender.com`
- Check backend logs for errors

### Issue: CORS errors in production

**Check:**
1. Is `FRONTEND_URL` set correctly in backend environment?
2. Is Flask-CORS configured properly?

**Fix:**
- Verify `config.py` in backend has correct CORS settings
- Check `FRONTEND_URL` environment variable points to frontend

### Issue: Credentials not being sent

**Solution:**
The API client automatically includes `credentials: 'include'` on all requests. Make sure:
1. Backend sets `Access-Control-Allow-Credentials: true`
2. Backend `Access-Control-Allow-Origin` matches frontend URL exactly (no wildcards with credentials)

## Next Steps

1. **Migrate remaining components** (listed above) to use the centralized API client
2. **Remove direct fetch calls** - search for `fetch('/api/` in the codebase
3. **Add TypeScript types** - Create proper response types for API methods
4. **Add error handling** - Create a wrapper with consistent error handling
5. **Add retry logic** - Handle transient network failures

## Related Files

- Frontend API config: `/frontend/src/config/api.ts`
- Frontend API client: `/frontend/src/services/api.ts`
- Frontend env example: `/frontend/.env.example`
- Backend CORS config: `/backend/config.py`
- Deployment config: `/render.yaml`
