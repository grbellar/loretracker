"""
Repository for Location node operations in Neo4j

This repository encapsulates all database operations for Location nodes,
ensuring consistent query structure, validation, and multi-tenant security.
"""
import json
from datetime import datetime, timezone
from uuid import uuid4
from typing import List, Optional, Dict, Any


class LocationRepository:
    """Handles all database operations for Location nodes"""

    def __init__(self, neo4j_db):
        """
        Initialize the repository with a Neo4j database connection

        Args:
            neo4j_db: Neo4j database connection instance
        """
        self.db = neo4j_db

    def find_all_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get all locations for a specific user with moment counts

        Args:
            user_id: UUID of the user

        Returns:
            List of location dictionaries with moments_count
        """
        query = """
        MATCH (l:Location {user_id: $user_id})
        OPTIONAL MATCH (m:Moment {user_id: $user_id})
        WHERE m.content CONTAINS l.name
        WITH l, count(DISTINCT m) as moments_count
        RETURN l.id as id, l.name as name, l.description as description,
               l.attributes as attributes, l.created_at as created_at,
               l.updated_at as updated_at, moments_count
        ORDER BY l.created_at DESC
        """
        results = self.db.execute_query(query, {'user_id': user_id})
        # Deserialize attributes JSON string back to dict
        for result in results:
            if result.get('attributes'):
                result['attributes'] = json.loads(result['attributes'])
        return results

    def find_by_id(self, location_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get a specific location by ID (with user isolation)

        Args:
            location_id: UUID of the location
            user_id: UUID of the user (for security check)

        Returns:
            Location dictionary or None if not found
        """
        query = """
        MATCH (l:Location {id: $location_id, user_id: $user_id})
        RETURN l.id as id, l.name as name, l.description as description,
               l.attributes as attributes, l.created_at as created_at,
               l.updated_at as updated_at
        """
        results = self.db.execute_query(query, {
            'location_id': location_id,
            'user_id': user_id
        })
        if results:
            result = results[0]
            # Deserialize attributes JSON string back to dict
            if result.get('attributes'):
                result['attributes'] = json.loads(result['attributes'])
            return result
        return None

    def create(self, user_id: str, name: str, description: str = None,
               attributes: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Create a new location

        Args:
            user_id: UUID of the user creating the location
            name: Name of the location
            description: Optional description of the location
            attributes: Optional flexible attributes (population, climate, etc.)

        Returns:
            Created location dictionary
        """
        location_id = str(uuid4())
        created_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        updated_at = created_at

        query = """
        CREATE (l:Location {
            id: $id,
            user_id: $user_id,
            name: $name,
            description: $description,
            attributes: $attributes,
            created_at: $created_at,
            updated_at: $updated_at
        })
        RETURN l.id as id, l.name as name, l.description as description,
               l.attributes as attributes, l.created_at as created_at,
               l.updated_at as updated_at
        """

        # Serialize attributes dict to JSON string
        attributes_json = json.dumps(attributes or {})

        results = self.db.execute_write(query, {
            'id': location_id,
            'user_id': user_id,
            'name': name,
            'description': description,
            'attributes': attributes_json,
            'created_at': created_at,
            'updated_at': updated_at
        })
        if results:
            result = results[0]
            # Deserialize attributes back to dict for response
            if result.get('attributes'):
                result['attributes'] = json.loads(result['attributes'])
            return result
        return None

    def update(self, location_id: str, user_id: str,
               name: Optional[str] = None,
               description: Optional[str] = None,
               attributes: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        """
        Update a location (only if owned by user)

        Args:
            location_id: UUID of the location
            user_id: UUID of the user (for security check)
            name: Optional new name
            description: Optional new description
            attributes: Optional new attributes

        Returns:
            Updated location dictionary or None if not found
        """
        # Build dynamic SET clause
        set_clauses = ['l.updated_at = $updated_at']
        params = {
            'location_id': location_id,
            'user_id': user_id,
            'updated_at': datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        }

        if name is not None:
            set_clauses.append('l.name = $name')
            params['name'] = name
        if description is not None:
            set_clauses.append('l.description = $description')
            params['description'] = description
        if attributes is not None:
            set_clauses.append('l.attributes = $attributes')
            # Serialize attributes dict to JSON string
            params['attributes'] = json.dumps(attributes)

        query = f"""
        MATCH (l:Location {{id: $location_id, user_id: $user_id}})
        SET {', '.join(set_clauses)}
        RETURN l.id as id, l.name as name, l.description as description,
               l.attributes as attributes, l.created_at as created_at,
               l.updated_at as updated_at
        """

        results = self.db.execute_write(query, params)
        if results:
            result = results[0]
            # Deserialize attributes back to dict for response
            if result.get('attributes'):
                result['attributes'] = json.loads(result['attributes'])
            return result
        return None

    def delete(self, location_id: str, user_id: str) -> bool:
        """
        Delete a location (only if owned by user)

        Args:
            location_id: UUID of the location
            user_id: UUID of the user (for security check)

        Returns:
            True if deleted, False if not found
        """
        query = """
        MATCH (l:Location {id: $location_id, user_id: $user_id})
        DELETE l
        RETURN count(l) as deleted_count
        """
        results = self.db.execute_write(query, {
            'location_id': location_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] > 0 if results else False
