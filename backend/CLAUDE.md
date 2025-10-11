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

4. Set up PostgreSQL database:
```bash
# Install PostgreSQL if not already installed
# macOS (using Homebrew):
brew install postgresql@14
brew services start postgresql@14

# Create the database
createdb loretracker
```

5. Configure environment variables:
```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and set your configuration
# At minimum, update the DATABASE_URL if needed
```

6. Run the server:
```bash
python app.py
```

The server will run on http://localhost:5001

## Project Structure

```
backend/
├── app.py              # Main application factory
├── config.py           # Configuration settings
├── requirements.txt    # Python dependencies
├── .env.example        # Example environment variables
├── models/             # Database models
│   ├── __init__.py
│   └── user.py         # User model with UUID and bcrypt
└── routes/             # API routes
    ├── __init__.py
    ├── auth.py         # Authentication endpoints
    └── health.py       # Health check endpoints
```

## API Endpoints

### General
- `GET /api/health` - Health check endpoint
- `GET /api/test` - Test endpoint for frontend communication

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login a user
- `POST /api/auth/logout` - Logout current user (requires authentication)
- `GET /api/auth/me` - Get current user info (requires authentication)
- `GET /api/auth/status` - Check authentication status

## Authentication API Usage

### Register a new user
```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

Response (201):
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "testuser",
    "email": "test@example.com",
    "created_at": "2025-10-11T12:00:00",
    "updated_at": "2025-10-11T12:00:00"
  }
}
```

### Login
```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "username": "testuser",
    "password": "password123"
  }'
```

Response (200):
```json
{
  "message": "Login successful",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "testuser",
    "email": "test@example.com",
    "created_at": "2025-10-11T12:00:00",
    "updated_at": "2025-10-11T12:00:00"
  }
}
```

### Get current user (authenticated)
```bash
curl -X GET http://localhost:5001/api/auth/me \
  -b cookies.txt
```

### Logout
```bash
curl -X POST http://localhost:5001/api/auth/logout \
  -b cookies.txt
```

## Features

- **User Authentication**: Flask-Login for session management
- **Password Security**: bcrypt for password hashing
- **UUID Primary Keys**: UUIDs instead of auto-incrementing integers
- **PostgreSQL Database**: Production-ready database with SQLAlchemy ORM
- **Modular Structure**: Organized routes and models
- **CORS Support**: Configured for frontend communication
- **Environment Configuration**: Separate configs for dev/test/production
