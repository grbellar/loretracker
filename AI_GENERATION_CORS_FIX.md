# AI Generation CORS & Timeout Fix

## Issue
When generating AI content from the Profile page, you're seeing:
1. CORS error: "No 'Access-Control-Allow-Origin' header is present"
2. 502 Bad Gateway error

## Root Causes

### 1. CORS Configuration
The backend CORS was missing the `Authorization` header in `allow_headers`, which could cause preflight OPTIONS requests to fail.

**Fixed in**: `/backend/app.py`
- Added `"Authorization"` to `allow_headers`
- Added `expose_headers` for better compatibility
- Added debug logging to see which origins are allowed

### 2. Render Free Tier Limitations
Render's free tier has two issues that affect AI generation:

#### a) Cold Start (Backend Sleeping)
- Free tier spins down after 15 minutes of inactivity
- Takes 30-60 seconds to wake up
- First request after sleep will timeout/fail

**Solutions**:
1. **Wait and retry**: If you see 502, wait 30 seconds and try again
2. **Keep-alive**: Make periodic requests to keep backend awake (not recommended for free tier)
3. **Upgrade to paid tier**: Paid instances don't sleep

#### b) Request Timeout
- Render free tier has a **30-second request timeout**
- AI generation can take 10-30+ seconds depending on OpenAI response time
- Requests exceeding 30 seconds will get 502 Bad Gateway

**Solutions**:
1. **Client-side loading state**: Show "Generating... this may take up to 30 seconds"
2. **Implement retry logic**: If request times out, show option to retry
3. **Consider async approach**:
   - Start generation job
   - Poll for completion
   - Return result when ready

## Changes Made

### Backend (`/backend/app.py`)

```python
CORS(app, resources={
    r"/api/*": {
        "origins": allowed_origins,
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],  # Added Authorization
        "supports_credentials": True,
        "expose_headers": ["Content-Type"]  # Added expose_headers
    }
})
```

### Debug Logging
Added logging to see what origins are allowed:
```python
print(f"[CORS] Allowed origins: {allowed_origins}")
```

Check Render logs to verify `https://app.loretracker.com` is in the list.

## Deployment Steps

1. **Deploy the backend changes**:
   ```bash
   git add backend/app.py
   git commit -m "Fix CORS headers for AI generation endpoint"
   git push
   ```

2. **Check Render logs** after deployment:
   - Go to Render dashboard → loretracker-backend → Logs
   - Look for: `[CORS] Allowed origins: [...]`
   - Verify `https://app.loretracker.com` is in the list

3. **Test again**:
   - Wait for backend to fully deploy (watch logs)
   - Try generating AI content again
   - If it still fails with 502, wait 30 seconds and retry

## Frontend Improvements (Optional)

Add better error handling and user feedback in the Profile page:

```typescript
// In Profile.tsx handleGenerateContent function:
try {
  setIsGenerating(true);
  const response = await demoApi.generate({ story_description: prompt });

  if (!response.ok) {
    if (response.status === 502) {
      throw new Error('Backend is waking up or request timed out. Please try again in 30 seconds.');
    }
    throw new Error('Failed to generate content');
  }
  // ... rest of success handling
} catch (error) {
  if (error.message.includes('timed out')) {
    setError('Request timed out. The backend may be sleeping. Please wait 30 seconds and try again.');
  } else {
    setError(error.message);
  }
}
```

## Verifying the Fix

1. **Check CORS is working**:
   - Open browser DevTools → Network tab
   - Try generating AI content
   - Look for OPTIONS request to `/api/demo/generate`
   - Should return 200 with proper CORS headers

2. **Check backend is responding**:
   - First request after sleep might fail (502)
   - Wait 30 seconds
   - Second request should work if backend is awake

3. **Monitor timing**:
   - If generation takes >30 seconds, it will timeout on Render free tier
   - Consider upgrading to paid tier for longer timeouts

## Environment Variables to Verify

In Render dashboard, ensure these are set:

**Backend Service**:
- `CUSTOM_DOMAIN` = `https://app.loretracker.com`
- `FRONTEND_URL` = `https://loretracker-frontend.onrender.com`
- `OPENAI_API_KEY` = `sk-...` (for AI generation)

**Frontend Service**:
- `VITE_API_URL` = `https://loretracker-backend.onrender.com`

## Long-term Solutions

1. **Async Job Queue**: Implement background job processing for long-running AI generation
2. **WebSocket/SSE**: Real-time updates on generation progress
3. **Paid Tier**: No sleep, 60s+ timeouts, better performance
4. **Caching**: Cache generated content to reduce API calls
