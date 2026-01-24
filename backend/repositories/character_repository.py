"""
Repository for Character node operations in Neo4j

This repository encapsulates all database operations for Character nodes,
ensuring consistent query structure, validation, and multi-tenant security.
"""
from datetime import datetime, timezone
from uuid import uuid4
from typing import List, Optional, Dict, Any


class CharacterRepository:
    """Handles all database operations for Character nodes"""

    def __init__(self, neo4j_db):
        """
        Initialize the repository with a Neo4j database connection

        Args:
            neo4j_db: Neo4j database connection instance
        """
        self.db = neo4j_db

    def find_all_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get all characters for a specific user with moment counts

        Args:
            user_id: UUID of the user

        Returns:
            List of character dictionaries with moments_count
        """
        query = """
        MATCH (c:Character {user_id: $user_id})
        OPTIONAL MATCH (m:Moment {user_id: $user_id})
        WHERE m.content CONTAINS c.name
        WITH c, count(DISTINCT m) as moments_count
        RETURN c.id as id, c.name as name, c.description as description,
               c.created_at as created_at, c.updated_at as updated_at,
               moments_count
        ORDER BY c.created_at DESC
        """
        return self.db.execute_query(query, {'user_id': user_id})

    def find_by_id(self, character_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get a specific character by ID (with user isolation)

        Args:
            character_id: UUID of the character
            user_id: UUID of the user (for security check)

        Returns:
            Character dictionary or None if not found
        """
        query = """
        MATCH (c:Character {id: $character_id, user_id: $user_id})
        RETURN c.id as id, c.name as name, c.description as description,
               c.created_at as created_at, c.updated_at as updated_at
        """
        results = self.db.execute_query(query, {
            'character_id': character_id,
            'user_id': user_id
        })
        return results[0] if results else None

    def create(self, user_id: str, name: str, description: str = None) -> Dict[str, Any]:
        """
        Create a new character

        Args:
            user_id: UUID of the user creating the character
            name: Name of the character
            description: Optional description of the character

        Returns:
            Created character dictionary
        """
        character_id = str(uuid4())
        created_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')

        query = """
        CREATE (c:Character {
            id: $id,
            user_id: $user_id,
            name: $name,
            description: $description,
            created_at: $created_at,
            updated_at: $updated_at
        })
        RETURN c.id as id, c.name as name, c.description as description,
               c.created_at as created_at, c.updated_at as updated_at
        """

        results = self.db.execute_write(query, {
            'id': character_id,
            'user_id': user_id,
            'name': name,
            'description': description,
            'created_at': created_at,
            'updated_at': created_at
        })
        return results[0] if results else None

    def update(self, character_id: str, user_id: str,
               name: Optional[str] = None,
               description: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """
        Update a character (only if owned by user)

        Args:
            character_id: UUID of the character
            user_id: UUID of the user (for security check)
            name: Optional new name
            description: Optional new description

        Returns:
            Updated character dictionary or None if not found
        """
        # Build dynamic SET clause
        set_clauses = []
        params = {'character_id': character_id, 'user_id': user_id}

        if name is not None:
            set_clauses.append('c.name = $name')
            params['name'] = name
        if description is not None:
            set_clauses.append('c.description = $description')
            params['description'] = description

        if not set_clauses:
            return self.find_by_id(character_id, user_id)

        # Always update the updated_at timestamp
        updated_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        set_clauses.append('c.updated_at = $updated_at')
        params['updated_at'] = updated_at

        query = f"""
        MATCH (c:Character {{id: $character_id, user_id: $user_id}})
        SET {', '.join(set_clauses)}
        RETURN c.id as id, c.name as name, c.description as description,
               c.created_at as created_at, c.updated_at as updated_at
        """

        results = self.db.execute_write(query, params)
        return results[0] if results else None

    def delete(self, character_id: str, user_id: str) -> bool:
        """
        Delete a character (only if owned by user)

        Args:
            character_id: UUID of the character
            user_id: UUID of the user (for security check)

        Returns:
            True if deleted, False if not found
        """
        query = """
        MATCH (c:Character {id: $character_id, user_id: $user_id})
        DELETE c
        RETURN count(c) as deleted_count
        """
        results = self.db.execute_write(query, {
            'character_id': character_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] > 0 if results else False
