"""
Repository for Organization node operations in Neo4j

This repository encapsulates all database operations for Organization nodes,
ensuring consistent query structure, validation, and multi-tenant security.
"""
import json
from datetime import datetime, timezone
from uuid import uuid4
from typing import List, Optional, Dict, Any


class OrganizationRepository:
    """Handles all database operations for Organization nodes"""

    def __init__(self, neo4j_db):
        """
        Initialize the repository with a Neo4j database connection

        Args:
            neo4j_db: Neo4j database connection instance
        """
        self.db = neo4j_db

    def find_all_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get all organizations for a specific user with moment counts

        Args:
            user_id: UUID of the user

        Returns:
            List of organization dictionaries with moments_count
        """
        query = """
        MATCH (o:Organization {user_id: $user_id})
        OPTIONAL MATCH (m:Moment {user_id: $user_id})
        WHERE m.content CONTAINS o.name
        WITH o, count(DISTINCT m) as moments_count
        RETURN o.id as id, o.name as name, o.description as description,
               o.attributes as attributes, o.created_at as created_at,
               o.updated_at as updated_at, moments_count
        ORDER BY o.created_at DESC
        """
        results = self.db.execute_query(query, {'user_id': user_id})
        # Deserialize attributes JSON string back to dict
        for result in results:
            if result.get('attributes'):
                result['attributes'] = json.loads(result['attributes'])
        return results

    def find_by_id(self, organization_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get a specific organization by ID (with user isolation)

        Args:
            organization_id: UUID of the organization
            user_id: UUID of the user (for security check)

        Returns:
            Organization dictionary or None if not found
        """
        query = """
        MATCH (o:Organization {id: $organization_id, user_id: $user_id})
        RETURN o.id as id, o.name as name, o.description as description,
               o.attributes as attributes, o.created_at as created_at,
               o.updated_at as updated_at
        """
        results = self.db.execute_query(query, {
            'organization_id': organization_id,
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
        Create a new organization

        Args:
            user_id: UUID of the user creating the organization
            name: Name of the organization
            description: Optional description of the organization
            attributes: Optional flexible attributes (alignment, etc.)

        Returns:
            Created organization dictionary
        """
        organization_id = str(uuid4())
        created_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        updated_at = created_at

        query = """
        CREATE (o:Organization {
            id: $id,
            user_id: $user_id,
            name: $name,
            description: $description,
            attributes: $attributes,
            created_at: $created_at,
            updated_at: $updated_at
        })
        RETURN o.id as id, o.name as name, o.description as description,
               o.attributes as attributes, o.created_at as created_at,
               o.updated_at as updated_at
        """

        # Serialize attributes dict to JSON string
        attributes_json = json.dumps(attributes or {})

        results = self.db.execute_query(query, {
            'id': organization_id,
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

    def update(self, organization_id: str, user_id: str,
               name: Optional[str] = None,
               description: Optional[str] = None,
               attributes: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        """
        Update an organization (only if owned by user)

        Args:
            organization_id: UUID of the organization
            user_id: UUID of the user (for security check)
            name: Optional new name
            description: Optional new description
            attributes: Optional new attributes

        Returns:
            Updated organization dictionary or None if not found
        """
        # Build dynamic SET clause
        set_clauses = ['o.updated_at = $updated_at']
        params = {
            'organization_id': organization_id,
            'user_id': user_id,
            'updated_at': datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        }

        if name is not None:
            set_clauses.append('o.name = $name')
            params['name'] = name
        if description is not None:
            set_clauses.append('o.description = $description')
            params['description'] = description
        if attributes is not None:
            set_clauses.append('o.attributes = $attributes')
            # Serialize attributes dict to JSON string
            params['attributes'] = json.dumps(attributes)

        query = f"""
        MATCH (o:Organization {{id: $organization_id, user_id: $user_id}})
        SET {', '.join(set_clauses)}
        RETURN o.id as id, o.name as name, o.description as description,
               o.attributes as attributes, o.created_at as created_at,
               o.updated_at as updated_at
        """

        results = self.db.execute_query(query, params)
        if results:
            result = results[0]
            # Deserialize attributes back to dict for response
            if result.get('attributes'):
                result['attributes'] = json.loads(result['attributes'])
            return result
        return None

    def delete(self, organization_id: str, user_id: str) -> bool:
        """
        Delete an organization (only if owned by user)

        Args:
            organization_id: UUID of the organization
            user_id: UUID of the user (for security check)

        Returns:
            True if deleted, False if not found
        """
        query = """
        MATCH (o:Organization {id: $organization_id, user_id: $user_id})
        DELETE o
        RETURN count(o) as deleted_count
        """
        results = self.db.execute_query(query, {
            'organization_id': organization_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] > 0 if results else False
