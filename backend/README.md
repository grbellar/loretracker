# Flask Backend

## Setup

1. Create a virtual environment:
```bash
python -m venv .venv
```

2. Activate the virtual environment:
```bash
source .venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the server:
```bash
python app.py
```

The server will run on http://localhost:5001

## API Endpoints

- `GET /api/health` - Health check endpoint
- `GET /api/test` - Test endpoint for frontend communication
