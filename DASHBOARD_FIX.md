# Dashboard API Fix

## Issue

After successfully creating an account, the Dashboard page shows:
- Error message: `Failed to execute 'json' on 'Response': Unexpected token '<', "<!doctype "... is not valid JSON`
- Empty stats (0 words, 0 characters, 0 locations)
- Console error: `Error fetching dashboard data`

## Root Cause

The Dashboard component was still using **direct `fetch()` calls** with relative URLs:
```typescript
fetch('/api/characters/all', { credentials: 'include' })
fetch('/api/locations/all', { credentials: 'include' })
// etc...
```

In production at `https://app.loretracker.com`, these relative URLs hit the frontend server (which returns HTML), not the backend API at `https://loretracker-backend.onrender.com`.

## Solution

Updated Dashboard to use the **centralized API client** that we created earlier:

### Before (Dashboard.tsx line 249-255):
```typescript
const [charactersRes, locationsRes, itemsRes, organizationsRes, momentsRes] = await Promise.all([
  fetch('/api/characters/all', { credentials: 'include' }),
  fetch('/api/locations/all', { credentials: 'include' }),
  fetch('/api/items/all', { credentials: 'include' }),
  fetch('/api/organizations/all', { credentials: 'include' }),
  fetch('/api/moments/all', { credentials: 'include' }),
]);
```

### After (Dashboard.tsx line 249-256):
```typescript
import { charactersApi, locationsApi, itemsApi, organizationsApi, momentsApi } from '../services/api';

const [charactersRes, locationsRes, itemsRes, organizationsRes, momentsRes] = await Promise.all([
  charactersApi.getAll(),
  locationsApi.getAll(),
  itemsApi.getAll(),
  organizationsApi.getAll(),
  momentsApi.getAll(),
]);
```

## Files Changed

- `/frontend/src/pages/Dashboard.tsx` - Updated to use API client

## What This Fixes

✅ Dashboard will now make API calls to the correct backend URL in production
✅ Stats will load correctly (word count, characters, locations, etc.)
✅ Recent Activity will populate
✅ Quick Access will show recent entities
✅ No more JSON parse errors

## Remaining Components to Migrate

See `MIGRATION_API_FIX.md` for the complete list of components still using direct `fetch()` calls:

**High Priority:**
1. `/frontend/src/pages/Timeline.tsx` - Lines 53, 133
2. `/frontend/src/pages/EntityDetail.tsx` - Line 208
3. `/frontend/src/pages/MomentEdit.tsx` - Line 148
4. `/frontend/src/pages/Profile.tsx` - Lines 93, 155, 170, 190, 228, 267, 298

## Deployment

```bash
git add .
git commit -m "Fix Dashboard API calls to use centralized client"
git push origin main
```

## Testing After Deploy

1. Visit `https://app.loretracker.com`
2. Log in (or create account)
3. Dashboard should load without errors
4. Stats should show 0 (correct for new account)
5. No JSON parse errors in console
6. Create a character or moment
7. Refresh dashboard - should see stats update

## Next Steps

1. **Deploy this fix immediately** - Dashboard is a critical page
2. **Test in production** - Verify dashboard loads without errors
3. **Migrate remaining components** - Follow `MIGRATION_API_FIX.md`
4. **Search codebase** for any remaining `fetch('/api/` calls

### Quick Search

```bash
# Find all remaining direct fetch calls
cd frontend/src
grep -r "fetch('/api/" .

# Should only show components not yet migrated
```

## Related Documentation

- `MIGRATION_API_FIX.md` - Complete migration guide
- `RENDER_ENV_SETUP.md` - Environment variable setup
- `CORS_FIX.md` - CORS configuration
- `/frontend/src/services/api.ts` - Centralized API client
