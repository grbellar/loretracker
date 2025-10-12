# Quick Start: Deploy to Render

**Time to deploy: ~15 minutes**

## Prerequisites

1. ✅ Code pushed to GitHub
2. ✅ Render account (free): https://render.com
3. ✅ Neo4j AuraDB account (free): https://console.neo4j.io/

---

## Step 1: Neo4j AuraDB (5 minutes)

1. Go to https://console.neo4j.io/
2. Click **"New Instance"** → **"AuraDB Free"**
3. Name it `loretracker`, select region, click **"Create"**
4. **⚠️ SAVE THESE IMMEDIATELY** (shown once):
   ```
   URI: neo4j+s://xxxxx.databases.neo4j.io
   Username: neo4j
   Password: [copy this!]
   ```

---

## Step 2: Deploy to Render (10 minutes)

### 2.1 Connect Repository
1. Go to https://dashboard.render.com
2. Click **"New +"** → **"Blueprint"**
3. Connect GitHub and select `loretracker` repo
4. Render detects `render.yaml` automatically

### 2.2 Add Neo4j Secrets
1. After deployment starts, go to **loretracker-backend** → **Environment**
2. Add these secrets:
   - `NEO4J_URI`: `neo4j+s://xxxxx.databases.neo4j.io`
   - `NEO4J_PASSWORD`: `your-neo4j-password`
3. Save changes (backend will auto-redeploy)

### 2.3 Wait for Deployment
- Backend: ~3-5 minutes
- Frontend: ~1-2 minutes
- Watch logs for completion

---

## Step 3: Test (2 minutes)

1. Visit: `https://loretracker-frontend.onrender.com`
2. Click **"Sign Up"** and create account
3. Create a test character
4. Success! 🎉

---

## URLs

After deployment, you'll have:

- **Frontend**: `https://loretracker-frontend.onrender.com`
- **Backend API**: `https://loretracker-backend.onrender.com/api`
- **Health Check**: `https://loretracker-backend.onrender.com/api/health`

---

## Free Tier Limits

✅ **Included free:**
- Frontend: Unlimited bandwidth
- Backend: 750 hours/month (always on)
- PostgreSQL: 256MB RAM, 1GB storage
- Neo4j: 2M nodes, 0.5M relationships

⚠️ **Note**: Free tier spins down after 15 min inactivity (~30s cold start)

---

## Troubleshooting

**Backend won't start?**
- Check Neo4j credentials in Environment tab
- Verify URI format: `neo4j+s://` (not `bolt://`)

**Frontend shows errors?**
- Wait for backend to fully deploy first
- Check CORS in backend logs

**Need help?**
- See full guide: [DEPLOYMENT.md](./DEPLOYMENT.md)
- Render docs: https://render.com/docs
- Open an issue on GitHub

---

## What's Deployed?

**Note**: The repo includes a `.python-version` file that pins Python to 3.12 for psycopg2 compatibility.

```
render.yaml configures:
├── Frontend (Static Site)
│   └── React + Vite app
├── Backend (Web Service)
│   ├── Flask API
│   └── Connects to databases
└── PostgreSQL (Database)
    └── User accounts & auth

+ Neo4j AuraDB (External)
    └── Graph data (characters, moments, etc.)
```

---

**That's it! Your app is live in 15 minutes.** 🚀

For custom domains, monitoring, backups, and scaling, see [DEPLOYMENT.md](./DEPLOYMENT.md).
