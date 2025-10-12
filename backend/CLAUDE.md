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
├── repositories/       # Neo4j data access layer (Repository Pattern)
│   ├── __init__.py
│   ├── character_repository.py     # Character CRUD operations
│   ├── moment_repository.py        # Moment CRUD operations
│   ├── location_repository.py      # Location CRUD operations
│   ├── item_repository.py          # Item CRUD operations
│   └── organization_repository.py  # Organization CRUD operations
└── routes/             # API routes
    ├── __init__.py
    ├── auth.py            # Authentication endpoints
    ├── health.py          # Health check endpoints
    ├── characters.py      # Character endpoints (multi-tenant)
    ├── moments.py         # Moment endpoints (multi-tenant)
    ├── locations.py       # Location endpoints (multi-tenant)
    ├── items.py           # Item endpoints (multi-tenant)
    └── organizations.py   # Organization endpoints (multi-tenant)
```

## API Endpoints

### General
- `GET /api/health` - Health check endpoint
- `GET /api/test` - Test endpoint for frontend communication
- `GET /api/test-connection` - Test Neo4j connection and user isolation

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login a user
- `POST /api/auth/logout` - Logout current user (requires authentication)
- `GET /api/auth/me` - Get current user info (requires authentication)
- `GET /api/auth/status` - Check authentication status

### Characters (`/api/characters`) - All endpoints require authentication
- `GET /api/characters/all` - Get all characters for current user
- `POST /api/characters/create` - Create a new character for current user
- `GET /api/characters/get/<id>` - Get a specific character (user-owned only)
- `DELETE /api/characters/delete/<id>` - Delete a character (user-owned only)

### Moments (`/api/moments`) - All endpoints require authentication
- `GET /api/moments/all` - Get all moments for current user
- `POST /api/moments/create` - Create a new moment for current user
- `GET /api/moments/get/<id>` - Get a specific moment (user-owned only)
- `PUT /api/moments/update/<id>` - Update a moment (user-owned only)
- `DELETE /api/moments/delete/<id>` - Delete a moment (user-owned only)

### Locations (`/api/locations`) - All endpoints require authentication
- `GET /api/locations/all` - Get all locations for current user
- `POST /api/locations/create` - Create a new location for current user
- `GET /api/locations/get/<id>` - Get a specific location (user-owned only)
- `PUT /api/locations/update/<id>` - Update a location (user-owned only)
- `DELETE /api/locations/delete/<id>` - Delete a location (user-owned only)

### Items (`/api/items`) - All endpoints require authentication
- `GET /api/items/all` - Get all items for current user
- `POST /api/items/create` - Create a new item for current user
- `GET /api/items/get/<id>` - Get a specific item (user-owned only)
- `PUT /api/items/update/<id>` - Update an item (user-owned only)
- `DELETE /api/items/delete/<id>` - Delete an item (user-owned only)

### Organizations (`/api/organizations`) - All endpoints require authentication
- `GET /api/organizations/all` - Get all organizations for current user
- `POST /api/organizations/create` - Create a new organization for current user
- `GET /api/organizations/get/<id>` - Get a specific organization (user-owned only)
- `PUT /api/organizations/update/<id>` - Update an organization (user-owned only)
- `DELETE /api/organizations/delete/<id>` - Delete an organization (user-owned only)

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

## Characters API Usage (Neo4j)

All character endpoints require authentication. Include the session cookie from login.

### Test Neo4j connection and multi-tenancy
```bash
curl -X GET http://localhost:5001/api/health/test-connection \
  -b cookies.txt
```

This creates a test node with your user_id and retrieves only your test nodes, demonstrating proper multi-tenant isolation.

### Create a character
```bash
curl -X POST http://localhost:5001/api/characters/create \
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
curl -X GET http://localhost:5001/api/characters/all \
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
curl -X GET http://localhost:5001/api/characters/get/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

### Delete a character
```bash
curl -X DELETE http://localhost:5001/api/characters/delete/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

## Moments API Usage (Neo4j)

All moment endpoints require authentication. Include the session cookie from login.

### Create a moment
```bash
curl -X POST http://localhost:5001/api/moments/create \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "title": "The Fellowship Forms",
    "summary": "The Council of Elrond decides the fate of the Ring",
    "content": "In a great council, representatives from all free peoples gather...",
    "timestamp": "Third Age 3018"
  }'
```

Response (201):
```json
{
  "message": "Moment created successfully",
  "moment": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "The Fellowship Forms",
    "summary": "The Council of Elrond decides the fate of the Ring",
    "content": "In a great council, representatives from all free peoples gather...",
    "word_count": 42,
    "timestamp": "Third Age 3018",
    "created_at": "2025-10-11T12:00:00Z",
    "updated_at": "2025-10-11T12:00:00Z"
  }
}
```

### Get all your moments
```bash
curl -X GET http://localhost:5001/api/moments/all \
  -b cookies.txt
```

Response (200):
```json
{
  "moments": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "The Fellowship Forms",
      "summary": "The Council of Elrond decides the fate of the Ring",
      "preview": "In a great council, representatives from all free peoples gather to discuss the fate of the One Ring. Elrond presides over the gathering, with representatives from Men, Elves, Dwarves, and Hobbits present. After much debate, it is decided that the Ring must be destroyed in the fires of Mount Doom...",
      "word_count": 42,
      "timestamp": "Third Age 3018",
      "created_at": "2025-10-11T12:00:00Z",
      "updated_at": "2025-10-11T12:00:00Z"
    }
  ],
  "count": 1
}
```

Note: The `/all` endpoint returns `preview` (first 300 characters of content) instead of the full `content` field to reduce payload size.

### Get a specific moment (preview only)
```bash
curl -X GET http://localhost:5001/api/moments/get/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

Response (200):
```json
{
  "moment": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "The Fellowship Forms",
    "summary": "The Council of Elrond decides the fate of the Ring",
    "preview": "In a great council, representatives from all free peoples gather...",
    "word_count": 42,
    "timestamp": "Third Age 3018",
    "created_at": "2025-10-11T12:00:00Z",
    "updated_at": "2025-10-11T12:00:00Z"
  }
}
```

### Get a specific moment with full content
```bash
curl -X GET "http://localhost:5001/api/moments/get/550e8400-e29b-41d4-a716-446655440000?full=true" \
  -b cookies.txt
```

Response (200):
```json
{
  "moment": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "The Fellowship Forms",
    "summary": "The Council of Elrond decides the fate of the Ring",
    "content": "In a great council, representatives from all free peoples gather to discuss the fate of the One Ring. [Full chapter text here...]",
    "preview": "In a great council, representatives from all free peoples gather...",
    "word_count": 42,
    "timestamp": "Third Age 3018",
    "created_at": "2025-10-11T12:00:00Z",
    "updated_at": "2025-10-11T12:00:00Z"
  }
}
```

Note: Add `?full=true` query parameter to retrieve the full `content` field. Without this parameter, only the `preview` is returned.

### Update a moment
```bash
curl -X PUT http://localhost:5001/api/moments/update/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "title": "The Fellowship Forms at Rivendell",
    "summary": "Updated summary"
  }'
```

### Delete a moment
```bash
curl -X DELETE http://localhost:5001/api/moments/delete/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

## Locations API Usage (Neo4j)

All location endpoints require authentication. Include the session cookie from login.

### Create a location
```bash
curl -X POST http://localhost:5001/api/locations/create \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "Rivendell",
    "description": "The Last Homely House East of the Sea",
    "attributes": {
      "population": 5000,
      "climate": "temperate",
      "terrain": "valley"
    }
  }'
```

Response (201):
```json
{
  "message": "Location created successfully",
  "location": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Rivendell",
    "description": "The Last Homely House East of the Sea",
    "attributes": {
      "population": 5000,
      "climate": "temperate",
      "terrain": "valley"
    },
    "created_at": "2025-10-11T12:00:00Z",
    "updated_at": "2025-10-11T12:00:00Z"
  }
}
```

### Get all your locations
```bash
curl -X GET http://localhost:5001/api/locations/all \
  -b cookies.txt
```

### Get a specific location
```bash
curl -X GET http://localhost:5001/api/locations/get/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

### Update a location
```bash
curl -X PUT http://localhost:5001/api/locations/update/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "description": "Updated description",
    "attributes": {
      "population": 5500
    }
  }'
```

### Delete a location
```bash
curl -X DELETE http://localhost:5001/api/locations/delete/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

## Items API Usage (Neo4j)

All item endpoints require authentication. Include the session cookie from login.

### Create an item
```bash
curl -X POST http://localhost:5001/api/items/create \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "The One Ring",
    "description": "A ring of power forged by Sauron",
    "attributes": {
      "power": "invisibility",
      "rarity": "legendary",
      "cursed": true
    }
  }'
```

Response (201):
```json
{
  "message": "Item created successfully",
  "item": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "The One Ring",
    "description": "A ring of power forged by Sauron",
    "attributes": {
      "power": "invisibility",
      "rarity": "legendary",
      "cursed": true
    },
    "created_at": "2025-10-11T12:00:00Z",
    "updated_at": "2025-10-11T12:00:00Z"
  }
}
```

### Get all your items
```bash
curl -X GET http://localhost:5001/api/items/all \
  -b cookies.txt
```

### Get a specific item
```bash
curl -X GET http://localhost:5001/api/items/get/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

### Update an item
```bash
curl -X PUT http://localhost:5001/api/items/update/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "description": "Updated description",
    "attributes": {
      "power": "domination"
    }
  }'
```

### Delete an item
```bash
curl -X DELETE http://localhost:5001/api/items/delete/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

## Organizations API Usage (Neo4j)

All organization endpoints require authentication. Include the session cookie from login.

### Create an organization
```bash
curl -X POST http://localhost:5001/api/organizations/create \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "The Fellowship of the Ring",
    "description": "A group formed to destroy the One Ring",
    "attributes": {
      "alignment": "good",
      "founded": "Third Age 3018"
    }
  }'
```

Response (201):
```json
{
  "message": "Organization created successfully",
  "organization": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "The Fellowship of the Ring",
    "description": "A group formed to destroy the One Ring",
    "attributes": {
      "alignment": "good",
      "founded": "Third Age 3018"
    },
    "created_at": "2025-10-11T12:00:00Z",
    "updated_at": "2025-10-11T12:00:00Z"
  }
}
```

### Get all your organizations
```bash
curl -X GET http://localhost:5001/api/organizations/all \
  -b cookies.txt
```

### Get a specific organization
```bash
curl -X GET http://localhost:5001/api/organizations/get/550e8400-e29b-41d4-a716-446655440000 \
  -b cookies.txt
```

### Update an organization
```bash
curl -X PUT http://localhost:5001/api/organizations/update/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "description": "Updated description",
    "attributes": {
      "status": "disbanded"
    }
  }'
```

### Delete an organization
```bash
curl -X DELETE http://localhost:5001/api/organizations/delete/550e8400-e29b-41d4-a716-446655440000 \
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
- **Repository Pattern**: Data access layer for Neo4j operations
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

## Repository Pattern for Neo4j

### Overview

The repository pattern provides a clean separation between the data access layer and business logic. All Neo4j database operations for a specific node type are encapsulated in a dedicated repository class.

### Benefits

- ✅ **Single Source of Truth**: All queries for a node type in one place
- ✅ **Consistency**: Standardized structure for all nodes of the same type
- ✅ **Security**: Multi-tenant filtering baked into every method
- ✅ **Testability**: Easy to mock repositories in unit tests
- ✅ **Maintainability**: Changes to query structure only need to happen once
- ✅ **Type Safety**: Type hints for better IDE support and documentation
- ✅ **Reusability**: Same repository methods used across multiple routes

### Structure

```python
# repositories/character_repository.py
class CharacterRepository:
    def __init__(self, neo4j_db):
        self.db = neo4j_db

    def find_all_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        """Get all characters for a user"""
        # Cypher query here

    def find_by_id(self, character_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """Get a specific character (with user isolation)"""
        # Cypher query here

    def create(self, user_id: str, name: str, description: str = None) -> Dict[str, Any]:
        """Create a new character"""
        # Cypher query here

    def update(self, character_id: str, user_id: str, **kwargs) -> Optional[Dict[str, Any]]:
        """Update a character (only if owned by user)"""
        # Cypher query here

    def delete(self, character_id: str, user_id: str) -> bool:
        """Delete a character (only if owned by user)"""
        # Cypher query here
```

### Usage in Routes

Routes remain clean and focused on HTTP concerns:

```python
# routes/characters.py
from repositories import CharacterRepository

character_repo = CharacterRepository(neo4j_db)

@characters_bp.route('/all', methods=['GET'])
@login_required
def get_characters():
    try:
        characters = character_repo.find_all_by_user(current_user.id)
        return jsonify({'characters': characters, 'count': len(characters)}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@characters_bp.route('/create', methods=['POST'])
@login_required
def create_character():
    data = request.get_json()
    character = character_repo.create(
        user_id=current_user.id,
        name=data['name'],
        description=data.get('description')
    )
    return jsonify({'character': character}), 201
```

### Adding New Node Types

To add a new node type (e.g., Location, Event), create a new repository:

1. Create `repositories/location_repository.py`
2. Implement the same CRUD methods
3. Import and use in routes
4. Update `repositories/__init__.py` to export the new repository

Example:
```python
# repositories/location_repository.py
class LocationRepository:
    def __init__(self, neo4j_db):
        self.db = neo4j_db

    def find_all_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        query = """
        MATCH (l:Location {user_id: $user_id})
        RETURN l.id as id, l.name as name, l.description as description
        ORDER BY l.name
        """
        return self.db.execute_query(query, {'user_id': user_id})

    # ... other CRUD methods
```

### Best Practices

1. **Always require `user_id`**: Every method must accept and filter by user_id
2. **Type hints**: Use type hints for all parameters and return values
3. **Docstrings**: Document what each method does
4. **Consistent naming**: Use standard CRUD naming (find_*, create, update, delete)
5. **Error handling**: Let exceptions bubble up to routes for consistent error responses
6. **Validation**: Basic validation can live in repositories, but complex business logic belongs in services
