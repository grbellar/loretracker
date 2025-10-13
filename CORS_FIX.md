# CORS Fix for Custom Domain

## Issue

Frontend at `https://app.loretracker.com` is blocked by CORS:
```
Access to fetch at 'https://loretracker-backend.onrender.com/api/auth/status'
from origin 'https://app.loretracker.com' has been blocked by CORS policy:
No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

## Root Cause

The backend CORS configuration only allowed:
1. `localhost:5173` (development)
2. The Render frontend URL from `FRONTEND_URL` env var

But the custom domain `app.loretracker.com` was not in the allowed origins list.

## Solution

Updated backend to support multiple frontend origins:
1. **Development URLs**: `localhost:5173`, `127.0.0.1:5173`
2. **Render URL**: From `FRONTEND_URL` environment variable (auto-populated)
3. **Custom Domain**: From `CUSTOM_DOMAIN` environment variable (manually set)

## Changes Made

### 1. Backend: `/backend/app.py`
- Added support for `CUSTOM_DOMAIN` environment variable
- Now handles multiple frontend URLs in CORS allowed origins
- Automatically adds `https://` prefix if not present

### 2. Deployment Config: `/render.yaml`
- Added `CUSTOM_DOMAIN` environment variable to backend service
- Set to `https://app.loretracker.com`

## Deployment

### Quick Deploy

```bash
git add .
git commit -m "Fix CORS for custom domain app.loretracker.com"
git push origin main
```

### Verify After Deploy

1. **Check Environment Variables** (Render Dashboard):
   - Go to `loretracker-backend` service
   - Click "Environment" tab
   - Verify `CUSTOM_DOMAIN=https://app.loretracker.com`

2. **Check Backend Logs**:
   - Look for startup logs showing allowed origins
   - Should include both Render URL and custom domain

3. **Test in Browser**:
   - Visit `https://app.loretracker.com`
   - Open DevTools Console (F12)
   - Should NOT see CORS errors
   - Login should work

## Testing

### Check CORS Headers
```bash
# Test OPTIONS preflight
curl -X OPTIONS https://loretracker-backend.onrender.com/api/auth/status \
  -H "Origin: https://app.loretracker.com" \
  -H "Access-Control-Request-Method: GET" \
  -v

# Should see in response:
# Access-Control-Allow-Origin: https://app.loretracker.com
# Access-Control-Allow-Credentials: true
```

### Check Actual Request
```bash
# Test GET with custom domain origin
curl -X GET https://loretracker-backend.onrender.com/api/auth/status \
  -H "Origin: https://app.loretracker.com" \
  -v

# Should see in response:
# Access-Control-Allow-Origin: https://app.loretracker.com
```

## Adding More Custom Domains

If you add more custom domains in the future:

### Option 1: Update render.yaml (Recommended)
```yaml
# In backend envVars:
- key: CUSTOM_DOMAIN
  value: https://app.loretracker.com,https://www.loretracker.com
```

Then update `app.py` to split by comma:
```python
custom_domains = os.environ.get('CUSTOM_DOMAIN', '').split(',')
for domain in custom_domains:
    if domain.strip():
        if not domain.startswith('http'):
            allowed_origins.append(f'https://{domain.strip()}')
        else:
            allowed_origins.append(domain.strip())
```

### Option 2: Add manually in Render Dashboard
1. Go to backend service → Environment
2. Add new variable: `CUSTOM_DOMAIN_2`, `CUSTOM_DOMAIN_3`, etc.
3. Update `app.py` to check for these variables

## Troubleshooting

### Issue: Still seeing CORS errors after deploy

**Check:**
1. Did the backend redeploy successfully?
2. Is `CUSTOM_DOMAIN` set in Render dashboard?
3. Clear browser cache and hard reload (Cmd+Shift+R / Ctrl+Shift+F5)

**Fix:**
- Check backend logs for allowed origins list
- Manually verify env var in Render dashboard
- Try incognito/private browsing mode

### Issue: Works on custom domain but not Render URL

**Check:**
- Is `FRONTEND_URL` still set correctly?
- Did both variables get applied?

**Fix:**
- Both `FRONTEND_URL` and `CUSTOM_DOMAIN` should be set
- Check backend logs to see full allowed origins list

### Issue: CORS works but cookies don't persist

**Check:**
- Is `SESSION_COOKIE_SECURE=True` in production?
- Is `SESSION_COOKIE_SAMESITE=None` in production?
- Is `supports_credentials=True` in CORS config?

**Solution:**
All of these are already configured correctly in:
- `/backend/config.py` - ProductionConfig
- `/backend/app.py` - CORS configuration

## Related Files

- Backend CORS config: `/backend/app.py` (lines 22-45)
- Backend session config: `/backend/config.py` (lines 38-43)
- Deployment config: `/render.yaml` (lines 62-64)
- Main API fix docs: `MIGRATION_API_FIX.md`
- Deployment checklist: `DEPLOYMENT_CHECKLIST.md`
