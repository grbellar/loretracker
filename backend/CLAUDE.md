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

5. Set up Neo4j database:
```bash
# Option 1: Use Neo4j Aura (cloud) - Recommended for development
# Sign up at https://neo4j.com/cloud/aura-free/
# Create a free instance and note your connection URI, username, and password

# Option 2: Install Neo4j locally
# macOS (using Homebrew):
brew install neo4j
brew services start neo4j
# Visit http://localhost:7474 to set up password
```

6. Configure environment variables:
```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and set your configuration:
# - Update DATABASE_URL if needed
# - Update NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD with your Neo4j credentials
```

7. Run the server:
```bash
python app.py
```

The server will run on http://localhost:5001

## Project Structure

```
backend/
├── app.py              # Main application factory
├── config.py           # Configuration settings
├── neo4j_db.py         # Neo4j connection manager
├── requirements.txt    # Python dependencies
├── .env.example        # Example environment variables
├── models/             # PostgreSQL database models
│   ├── __init__.py
│   └── user.py         # User model with UUID and bcrypt
└── routes/             # API routes
    ├── __init__.py
    ├── auth.py         # Authentication endpoints
    ├── health.py       # Health check endpoints
    └── graph.py        # Neo4j graph endpoints (multi-tenant)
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

### Graph/Neo4j (`/api/graph`) - All endpoints require authentication
- `GET /api/graph/characters` - Get all characters for current user
- `POST /api/graph/characters` - Create a new character for current user
- `GET /api/graph/characters/<id>` - Get a specific character (user-owned only)
- `DELETE /api/graph/characters/<id>` - Delete a character (user-owned only)
- `GET /api/graph/test-connection` - Test Neo4j connection and multi-tenancy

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

## Graph API Usage (Neo4j)

All graph endpoints require authentication. Include the session cookie from login.

### Test Neo4j connection and multi-tenancy
```bash
curl -X GET http://localhost:5001/api/graph/test-connection \
  -b cookies.txt
```

This creates a test node with your user_id and retrieves only your test nodes, demonstrating proper multi-tenant isolation.

### Create a character
```bash
curl -X POST http://localhost:5001/api/graph/characters \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "Aragorn",
    "description": "Ranger of the North, heir to the throne of Gondor"
  }'
```

Response (201):
```json
{
  "message": "Character created successfully",
  "character": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Aragorn",
    "description": "Ranger of the North, heir to the throne of Gondor",
    "created_at": "2025-10-11T12:00:00Z"
  }
}
```

### Get all your characters
```bash
curl -X GET http://localhost:5001/api/graph/characters \
  -b cookies.txt
```

Response (200):
```json
{
  "characters": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Aragorn",
      "description": "Ranger of the North",
      "created_at": "2025-10-11T12:00:00Z"
    }
  ],
  "count": 1
}
```

### Get a specific character
```bash
curl -X GET http://localhost:5001/api/graph/characters/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

### Delete a character
```bash
curl -X DELETE http://localhost:5001/api/graph/characters/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

## Features

### Authentication & Security
- **User Authentication**: Flask-Login for session-based authentication
- **Password Security**: bcrypt for password hashing
- **UUID Primary Keys**: UUIDs instead of auto-incrementing integers
- **Multi-Tenant Architecture**: Each user's data is completely isolated in Neo4j

### Databases
- **PostgreSQL**: User accounts and authentication (via SQLAlchemy ORM)
- **Neo4j**: Graph database for application data with user isolation
- **Dual Database Strategy**: Relational for users, graph for domain data

### Architecture
- **Modular Structure**: Organized routes and models
- **Application Factory Pattern**: Clean initialization and testing support
- **CORS Support**: Configured for frontend communication
- **Environment Configuration**: Separate configs for dev/test/production

## Multi-Tenant Security

**CRITICAL**: All Neo4j queries MUST filter by `user_id` to ensure data isolation.

Every Neo4j node for user data includes a `user_id` property that matches the PostgreSQL user UUID:

```python
# ✅ CORRECT: Always use current_user.id from session
@login_required
def get_data():
    query = "MATCH (n:Node {user_id: $user_id}) RETURN n"
    results = neo4j_db.execute_query(query, {'user_id': current_user.id})

# ❌ WRONG: NEVER accept user_id from request
@login_required
def get_data():
    user_id = request.json.get('user_id')  # DON'T DO THIS!
    query = "MATCH (n:Node {user_id: $user_id}) RETURN n"
```

The `@login_required` decorator ensures only authenticated users can access endpoints, and `current_user.id` ensures they only see their own data.
