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
│   ├── character_repository.py      # Character CRUD operations
│   ├── moment_repository.py         # Moment CRUD operations
│   ├── location_repository.py       # Location CRUD operations
│   ├── item_repository.py           # Item CRUD operations
│   ├── organization_repository.py   # Organization CRUD operations
│   ├── relationship_repository.py   # Graph relationship operations
│   └── label_repository.py          # Label operations for nodes and relationships
└── routes/             # API routes
    ├── __init__.py
    ├── auth.py            # Authentication endpoints
    ├── health.py          # Health check endpoints
    ├── characters.py      # Character endpoints (multi-tenant)
    ├── moments.py         # Moment endpoints (multi-tenant)
    ├── locations.py       # Location endpoints (multi-tenant)
    ├── items.py           # Item endpoints (multi-tenant)
    ├── organizations.py   # Organization endpoints (multi-tenant)
    ├── relationships.py   # Graph relationship endpoints (multi-tenant)
    └── labels.py          # Label endpoints for categorization (multi-tenant)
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
  - Query params: `entity_id` (optional), `entity_type` (optional) - Filter moments by EXISTS_IN relationships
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

### Relationships (`/api/relationships`) - All endpoints require authentication
- `POST /api/relationships/create` - Create a relationship between two nodes
- `GET /api/relationships/for-entity/<entity_id>` - Get all relationships for an entity
  - Query params: `type` (optional), `direction` (optional: outgoing/incoming/both)
- `GET /api/relationships/moments-for-entity/<entity_id>` - Get moments via EXISTS_IN relationships
  - Query params: `entity_type` (required: Character/Location/Item/Organization)
- `GET /api/relationships/entities-in-moment/<moment_id>` - Get entities in a moment
  - Query params: `entity_type` (optional: Character/Location/Item/Organization)
- `DELETE /api/relationships/delete/<relationship_id>` - Delete a relationship

### Labels (`/api/labels`) - All endpoints require authentication
- `POST /api/labels/create-on-node` - Create a label on a node
- `POST /api/labels/create-on-relationship` - Create a label on a relationship
- `GET /api/labels/for-node/<node_id>` - Get all labels for a node
  - Query params: `node_type` (required: Character/Location/Item/Organization/Moment)
- `GET /api/labels/for-relationship/<relationship_id>` - Get all labels for a relationship
- `GET /api/labels/all` - Get all labels for current user
  - Query params: `text` (optional) - Filter by label text
- `GET /api/labels/nodes-with-label` - Find nodes with a specific label
  - Query params: `text` (required), `node_type` (optional)
- `PUT /api/labels/update/<label_id>` - Update a label
- `DELETE /api/labels/delete/<label_id>` - Delete a label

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

## Relationships API Usage (Neo4j Graph)

All relationship endpoints require authentication. Include the session cookie from login.

### Create a relationship (link entity to moment)
```bash
curl -X POST http://localhost:5001/api/relationships/create \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "source_id": "character-uuid-here",
    "source_type": "Character",
    "target_id": "moment-uuid-here",
    "target_type": "Moment",
    "relationship_type": "EXISTS_IN",
    "properties": {}
  }'
```

Response (201):
```json
{
  "message": "Relationship created successfully",
  "relationship": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "created_at": "2025-10-12T12:00:00Z",
    "created_by": "user-uuid",
    "type": "EXISTS_IN",
    "source_id": "character-uuid-here",
    "source_type": "Character",
    "source_name": "Aragorn",
    "target_id": "moment-uuid-here",
    "target_type": "Moment",
    "target_name": "The Fellowship Forms"
  }
}
```

### Get moments for an entity (via EXISTS_IN relationships)
```bash
curl -X GET "http://localhost:5001/api/relationships/moments-for-entity/character-uuid?entity_type=character" \
  -b cookies.txt
```

Response (200):
```json
{
  "moments": [
    {
      "id": "moment-uuid",
      "title": "The Fellowship Forms",
      "summary": "The Council of Elrond",
      "preview": "In a great council...",
      "content": "Full chapter text...",
      "word_count": 42,
      "timestamp": "Third Age 3018",
      "created_at": "2025-10-12T12:00:00Z",
      "updated_at": "2025-10-12T12:00:00Z"
    }
  ],
  "count": 1
}
```

### Get entities in a moment
```bash
curl -X GET "http://localhost:5001/api/relationships/entities-in-moment/moment-uuid?entity_type=character" \
  -b cookies.txt
```

Response (200):
```json
{
  "entities": [
    {
      "id": "character-uuid",
      "type": "Character",
      "name": "Aragorn",
      "description": "Ranger of the North",
      "created_at": "2025-10-12T12:00:00Z"
    }
  ],
  "count": 1
}
```

### Get all relationships for an entity
```bash
# Get outgoing relationships
curl -X GET "http://localhost:5001/api/relationships/for-entity/character-uuid?direction=outgoing" \
  -b cookies.txt

# Get incoming relationships
curl -X GET "http://localhost:5001/api/relationships/for-entity/character-uuid?direction=incoming" \
  -b cookies.txt

# Get all relationships (both directions)
curl -X GET "http://localhost:5001/api/relationships/for-entity/character-uuid?direction=both" \
  -b cookies.txt

# Filter by relationship type
curl -X GET "http://localhost:5001/api/relationships/for-entity/character-uuid?type=EXISTS_IN&direction=outgoing" \
  -b cookies.txt
```

### Delete a relationship
```bash
curl -X DELETE http://localhost:5001/api/relationships/delete/relationship-uuid \
  -b cookies.txt
```

## Labels API Usage (Neo4j)

All label endpoints require authentication. Include the session cookie from login.

Labels provide a flexible way to categorize and tag both nodes (entities, moments) and relationships with custom metadata. You can use labels to organize your story elements (e.g., "Main Character", "Villain", "Important Location", "Secret Relationship").

### Create a label on a node
```bash
curl -X POST http://localhost:5001/api/labels/create-on-node \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "node_id": "character-uuid-here",
    "node_type": "Character",
    "label_text": "Main Character",
    "color": "#FF5733"
  }'
```

Response (201):
```json
{
  "message": "Label created successfully",
  "label": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "text": "Main Character",
    "color": "#FF5733",
    "created_at": "2025-10-12T12:00:00Z",
    "created_by": "user-uuid",
    "target_id": "character-uuid-here",
    "target_node_type": "Character"
  }
}
```

### Create a label on a relationship
```bash
curl -X POST http://localhost:5001/api/labels/create-on-relationship \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "relationship_id": "relationship-uuid-here",
    "label_text": "Secret",
    "color": "#9B59B6"
  }'
```

Response (201):
```json
{
  "message": "Label created successfully",
  "label": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "text": "Secret",
    "color": "#9B59B6",
    "created_at": "2025-10-12T12:00:00Z",
    "created_by": "user-uuid",
    "target_relationship_id": "relationship-uuid-here",
    "relationship_type": "EXISTS_IN",
    "source_id": "source-uuid",
    "target_id": "target-uuid"
  }
}
```

### Get all labels for a node
```bash
curl -X GET "http://localhost:5001/api/labels/for-node/character-uuid?node_type=Character" \
  -b cookies.txt
```

Response (200):
```json
{
  "labels": [
    {
      "id": "label-uuid",
      "text": "Main Character",
      "color": "#FF5733",
      "created_at": "2025-10-12T12:00:00Z"
    },
    {
      "id": "label-uuid-2",
      "text": "Hero",
      "color": "#3498DB",
      "created_at": "2025-10-12T12:05:00Z"
    }
  ],
  "count": 2
}
```

### Get all labels for a relationship
```bash
curl -X GET http://localhost:5001/api/labels/for-relationship/relationship-uuid \
  -b cookies.txt
```

### Get all your labels
```bash
# Get all labels
curl -X GET http://localhost:5001/api/labels/all \
  -b cookies.txt

# Filter by label text
curl -X GET "http://localhost:5001/api/labels/all?text=Main Character" \
  -b cookies.txt
```

Response (200):
```json
{
  "labels": [
    {
      "id": "label-uuid",
      "text": "Main Character",
      "color": "#FF5733",
      "created_at": "2025-10-12T12:00:00Z",
      "target_type": "node",
      "target_id": "character-uuid",
      "target_type_detail": "Character"
    },
    {
      "id": "label-uuid-2",
      "text": "Main Character",
      "color": "#FF5733",
      "created_at": "2025-10-12T12:10:00Z",
      "target_type": "node",
      "target_id": "character-uuid-2",
      "target_type_detail": "Character"
    }
  ],
  "count": 2
}
```

### Find nodes with a specific label
```bash
# Find all nodes with label "Main Character"
curl -X GET "http://localhost:5001/api/labels/nodes-with-label?text=Main Character" \
  -b cookies.txt

# Filter by node type
curl -X GET "http://localhost:5001/api/labels/nodes-with-label?text=Important&node_type=Location" \
  -b cookies.txt
```

Response (200):
```json
{
  "nodes": [
    {
      "id": "character-uuid",
      "type": "Character",
      "name": "Aragorn",
      "description": "Ranger of the North",
      "created_at": "2025-10-12T12:00:00Z",
      "label_id": "label-uuid",
      "label_text": "Main Character",
      "label_color": "#FF5733"
    }
  ],
  "count": 1
}
```

### Update a label
```bash
curl -X PUT http://localhost:5001/api/labels/update/label-uuid \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "label_text": "Protagonist",
    "color": "#E74C3C"
  }'
```

Response (200):
```json
{
  "message": "Label updated successfully",
  "label": {
    "id": "label-uuid",
    "text": "Protagonist",
    "color": "#E74C3C",
    "created_at": "2025-10-12T12:00:00Z",
    "target_type": "node"
  }
}
```

### Delete a label
```bash
curl -X DELETE http://localhost:5001/api/labels/delete/label-uuid \
  -b cookies.txt
```

Response (200):
```json
{
  "message": "Label deleted successfully"
}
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

### Labels System
- **Flexible Categorization**: Tag any node (Character, Location, Item, Organization, Moment) or relationship
- **Visual Organization**: Optional color coding for labels
- **Search & Filter**: Find all nodes with a specific label
- **Multi-tenant Isolation**: Labels are scoped to the user who created them
- **Rich Metadata**: Store label text and color for UI rendering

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

## Graph Relationships Architecture

### Overview

Loretracker uses **Neo4j graph relationships** to connect entities (characters, locations, items, organizations) to moments. This provides a flexible, powerful way to model complex relationships in your story universe.

### Key Concepts

**Nodes**: The entities in your graph (Character, Location, Item, Organization, Moment)
**Relationships**: Directed connections between nodes (EXISTS_IN, TRAINED_BY, etc.)
**Properties**: Data stored on relationships (id, created_at, created_by, etc.)

### Default Relationship Type: EXISTS_IN

The primary relationship type is `EXISTS_IN`, which links entities to moments:

```cypher
(Character)-[:EXISTS_IN]->(Moment)
(Location)-[:EXISTS_IN]->(Moment)
(Item)-[:EXISTS_IN]->(Moment)
(Organization)-[:EXISTS_IN]->(Moment)
```

**Example**: "Aragorn EXISTS_IN 'The Council of Elrond' moment"

This allows you to:
- Query all moments where a character appears
- Query all entities present in a specific moment
- Build a timeline of character appearances
- Track item locations across moments

### Security Model

Relationships are secured through **node-level scoping**:

```cypher
MATCH (entity {id: $entity_id, user_id: $user_id})-[:EXISTS_IN]->(moment {user_id: $user_id})
```

**Key points**:
- ✅ Both nodes must belong to the user
- ✅ Relationships cannot cross user boundaries
- ✅ No need to store user_id on relationships (nodes provide isolation)
- ✅ Relationships store `created_by` for audit trails

**Why this is secure**:
- You can only create relationships between nodes you own
- Query results are filtered by user_id on both ends
- If either node doesn't belong to you, the MATCH fails
- Impossible to traverse to another user's data

### Relationship Repository Pattern

The `RelationshipRepository` handles all graph relationship operations:

```python
from repositories import RelationshipRepository

relationship_repo = RelationshipRepository(neo4j_db)

# Create a relationship
relationship_repo.create_relationship(
    user_id=current_user.id,
    source_id=character_id,
    source_type='Character',
    target_id=moment_id,
    target_type='Moment',
    relationship_type='EXISTS_IN'
)

# Find moments for an entity
moments = relationship_repo.find_moments_for_entity(
    user_id=current_user.id,
    entity_id=character_id,
    entity_type='Character'
)

# Find entities in a moment
entities = relationship_repo.find_entities_in_moment(
    user_id=current_user.id,
    moment_id=moment_id,
    entity_type='Character'  # Optional filter
)
```

### Query Patterns

#### Get moments where entity exists
```cypher
MATCH (e:Character {id: $entity_id, user_id: $user_id})-[:EXISTS_IN]->(m:Moment {user_id: $user_id})
RETURN m
ORDER BY m.created_at DESC
```

#### Get entities in a moment
```cypher
MATCH (e:Character {user_id: $user_id})-[:EXISTS_IN]->(m:Moment {id: $moment_id, user_id: $user_id})
RETURN e
ORDER BY e.name
```

#### Get all relationships for an entity (any direction)
```cypher
MATCH (source {id: $entity_id, user_id: $user_id})-[r]-(target {user_id: $user_id})
RETURN r, source, target
```

### Frontend Integration

The frontend queries moments via relationships automatically:

```typescript
// When viewing an entity detail page
const response = await fetch(
  `/api/moments/all?entity_id=${entityId}&entity_type=character`
);

// Backend uses relationship query under the hood
// MATCH (Character {id: $entity_id})-[:EXISTS_IN]->(Moment)
```

### Extending Relationships

You can add custom relationship types beyond EXISTS_IN:

**Examples**:
- `(Character)-[:TRAINED_BY]->(Character)` - "Luke TRAINED_BY Yoda"
- `(Character)-[:RELATED_TO]->(Character)` - "Luke RELATED_TO Leia"
- `(Character)-[:WIELDS]->(Item)` - "Aragorn WIELDS Andúril"
- `(Character)-[:MEMBER_OF]->(Organization)` - "Frodo MEMBER_OF Fellowship"
- `(Character)-[:LOCATED_AT]->(Location)` - "Gandalf LOCATED_AT Rivendell"

Create these using the same API:

```bash
curl -X POST http://localhost:5001/api/relationships/create \
  -d '{
    "source_id": "luke-uuid",
    "source_type": "Character",
    "target_id": "yoda-uuid",
    "target_type": "Character",
    "relationship_type": "TRAINED_BY"
  }'
```

### Best Practices

1. **Use descriptive relationship types**: EXISTS_IN, TRAINED_BY, WIELDS (not just "RELATED")
2. **Keep relationships directional**: Source → Target (Character → Moment, not bidirectional)
3. **Store metadata on relationships**: Use `properties` parameter for relationship-specific data
4. **Query both directions when needed**: Use `direction='both'` to find all connections
5. **Clean up on deletion**: When deleting nodes, delete their relationships too
6. **Use indexes**: Neo4j indexes on `user_id` and `id` properties speed up queries

## Labels Architecture

### Overview

Loretracker's **Labels system** provides flexible categorization and tagging for all graph elements. Unlike Neo4j's built-in node labels (which define node types like Character or Location), these are custom user-created tags that can be attached to any node or relationship.

### Key Concepts

**Label Node**: A separate Neo4j node storing the label metadata (text, color, created_by, target_type)
**HAS_LABEL Relationship**: Connects nodes to their labels
**Target Types**: Labels can target either 'node' or 'relationship'
**Color Support**: Optional hex color codes for visual organization in the UI

### Architecture Design

Labels are implemented as separate Label nodes rather than properties or Neo4j labels because:

1. **Flexibility**: Can attach multiple labels to any entity
2. **Queryability**: Easy to find all nodes with a specific label
3. **Metadata**: Labels can store their own properties (color, created_at, etc.)
4. **Relationships**: Neo4j doesn't support relationships to relationships, so we store `target_relationship_id` in label properties

### Graph Structure

#### Labels on Nodes
```cypher
(Character {id: "char-uuid", user_id: "user-uuid"})-[:HAS_LABEL]->(Label {
    id: "label-uuid",
    text: "Main Character",
    color: "#FF5733",
    target_type: "node",
    created_by: "user-uuid",
    created_at: "2025-10-12T12:00:00Z"
})
```

#### Labels on Relationships
```cypher
(Character {id: "char-uuid", user_id: "user-uuid"})-[:HAS_LABEL]->(Label {
    id: "label-uuid",
    text: "Secret",
    color: "#9B59B6",
    target_type: "relationship",
    target_relationship_id: "relationship-uuid",
    created_by: "user-uuid",
    created_at: "2025-10-12T12:00:00Z"
})
```

Note: For relationship labels, the Label node is connected to the **source** node of the relationship, and stores the `target_relationship_id` to identify which relationship it labels.

### Security Model

Labels inherit the same multi-tenant security as all other features:

```cypher
MATCH (n {user_id: $user_id})-[:HAS_LABEL]->(l:Label {created_by: $user_id})
```

**Key points**:
- ✅ Labels can only be created on nodes/relationships you own
- ✅ Labels are filtered by `created_by` matching `user_id`
- ✅ Cannot query or modify labels created by other users
- ✅ Parent node must have matching `user_id`

### Label Repository Pattern

The `LabelRepository` handles all label operations:

```python
from repositories import LabelRepository

label_repo = LabelRepository(neo4j_db)

# Create label on a node
label_repo.create_label_on_node(
    user_id=current_user.id,
    node_id=character_id,
    node_type='Character',
    label_text='Main Character',
    color='#FF5733'
)

# Create label on a relationship
label_repo.create_label_on_relationship(
    user_id=current_user.id,
    relationship_id=relationship_id,
    label_text='Secret',
    color='#9B59B6'
)

# Find all nodes with a label
nodes = label_repo.find_nodes_with_label(
    user_id=current_user.id,
    label_text='Main Character',
    node_type='Character'  # Optional filter
)
```

### Common Use Cases

**Character Classification**:
- Label characters as "Protagonist", "Antagonist", "Supporting", "Mentor"
- Tag with "Alive", "Deceased", "Unknown Status"

**Location Organization**:
- "Safe Haven", "Dangerous", "Unexplored", "Home Base"
- "Urban", "Rural", "Wilderness", "Dungeon"

**Moment Categorization**:
- "Turning Point", "Character Development", "Action Scene"
- "Flashback", "Dream Sequence", "Foreshadowing"

**Relationship Context**:
- "Secret", "Public", "Complicated", "Forbidden"
- "Temporary", "Permanent", "Evolving"

### Query Patterns

#### Find all labels for a node
```cypher
MATCH (n:Character {id: $node_id, user_id: $user_id})-[:HAS_LABEL]->(l:Label {target_type: 'node'})
RETURN l.id, l.text, l.color, l.created_at
ORDER BY l.created_at DESC
```

#### Find all nodes with a specific label
```cypher
MATCH (n {user_id: $user_id})-[:HAS_LABEL]->(l:Label {text: $label_text, target_type: 'node'})
RETURN n.id, labels(n)[0] as type, COALESCE(n.name, n.title) as name
ORDER BY n.created_at DESC
```

#### Get all unique label texts for a user
```cypher
MATCH (n {user_id: $user_id})-[:HAS_LABEL]->(l:Label {created_by: $user_id})
RETURN DISTINCT l.text, l.color
ORDER BY l.text
```

### Best Practices

1. **Consistent naming**: Use title case for label text ("Main Character" not "main character")
2. **Color consistency**: Reuse colors for the same label text across different nodes
3. **Descriptive labels**: Use clear, meaningful labels that communicate intent
4. **Don't over-label**: Apply labels judiciously to maintain clarity
5. **Clean up on deletion**: Use `delete_labels_for_node()` when deleting entities
6. **Batch queries**: When displaying many nodes, fetch labels in a single query
