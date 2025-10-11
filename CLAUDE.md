# Loretracker

A full-stack application with React + Vite frontend and Flask backend.

## Project Structure

```
loretracker/
├── frontend/          # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx   # Main application component with backend test
│   │   └── App.css   # Styles
│   └── package.json
└── backend/           # Flask backend
    ├── app.py         # Main Flask application
    └── requirements.txt
```

## Setup Instructions

### Backend (Flask)

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create and activate a virtual environment:
```bash
python -m venv .venv
source .venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the Flask server:
```bash
python app.py
```

The backend will be available at http://localhost:5001

**Note:** Port 5001 is used instead of 5000 because macOS uses port 5000 for AirPlay.

### Frontend (React + Vite)

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at http://localhost:5173

## Testing the Connection

1. Start both the backend and frontend servers (in separate terminals)
2. Open http://localhost:5173 in your browser
3. Click the "Check Backend Health" or "Test API Connection" buttons
4. You should see successful JSON responses from the Flask backend

## How Frontend-Backend Communication Works

The frontend communicates with the backend through a **Vite development proxy** configured in `frontend/vite.config.js`:

```javascript
proxy: {
  '/api': {
    target: 'http://localhost:5001',
    changeOrigin: true,
    secure: false,
  }
}
```

This means:
- Frontend requests to `/api/*` are automatically forwarded to `http://localhost:5001/api/*`
- No CORS issues during development since the browser only communicates with the Vite dev server
- The proxy is only used in development; production deployments would use a proper reverse proxy (nginx, etc.)

## API Endpoints

- `GET /api/health` - Health check endpoint
- `GET /api/test` - Test endpoint for frontend communication

## Technologies

- **Frontend**: React 18, Vite 6
- **Backend**: Flask 3.0.3, Flask-CORS 4.0.1
- **Languages**: JavaScript, Python 3
