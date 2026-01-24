"""
Repository for managing relationships between nodes in Neo4j

This repository handles creating and querying relationships between different node types
(entities, moments, etc.) in the graph database.
"""
from datetime import datetime, timezone
from uuid import uuid4
from typing import List, Optional, Dict, Any


class RelationshipRepository:
    """Handles all database operations for relationships between nodes"""

    def __init__(self, neo4j_db):
        """
        Initialize the repository with a Neo4j database connection

        Args:
            neo4j_db: Neo4j database connection instance
        """
        self.db = neo4j_db

    def create_relationship(
        self,
        user_id: str,
        source_id: str,
        source_type: str,
        target_id: str,
        target_type: str,
        relationship_type: str,
        properties: Optional[Dict[str, Any]] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create a relationship between two nodes

        Args:
            user_id: UUID of the user (for security check)
            source_id: UUID of the source node
            source_type: Type of source node (Character, Location, Item, Organization, Moment)
            target_id: UUID of the target node
            target_type: Type of target node
            relationship_type: Type of relationship (EXISTS_IN, TRAINED_BY, etc.)
            properties: Optional dictionary of properties for the relationship

        Returns:
            Dictionary with relationship details or None if creation failed
        """
        relationship_id = str(uuid4())
        created_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')

        # Build properties string for the relationship
        rel_props = {
            'id': relationship_id,
            'created_at': created_at,
            'created_by': user_id
        }
        if properties:
            rel_props.update(properties)

        # Build the property string for Cypher
        props_str = ', '.join([f'{k}: ${k}' for k in rel_props.keys()])

        query = f"""
        MATCH (source:{source_type} {{id: $source_id, user_id: $user_id}})
        MATCH (target:{target_type} {{id: $target_id, user_id: $user_id}})
        CREATE (source)-[r:{relationship_type} {{{props_str}}}]->(target)
        RETURN
            r.id as id,
            r.created_at as created_at,
            r.created_by as created_by,
            type(r) as type,
            source.id as source_id,
            labels(source)[0] as source_type,
            source.name as source_name,
            target.id as target_id,
            labels(target)[0] as target_type,
            COALESCE(target.name, target.title) as target_name
        """

        params = {
            'source_id': source_id,
            'target_id': target_id,
            'user_id': user_id,
            **rel_props
        }

        results = self.db.execute_write(query, params)
        return results[0] if results else None

    def find_relationships_for_entity(
        self,
        user_id: str,
        entity_id: str,
        relationship_type: Optional[str] = None,
        direction: str = 'outgoing'
    ) -> List[Dict[str, Any]]:
        """
        Find all relationships for a specific entity

        Args:
            user_id: UUID of the user (for security check)
            entity_id: UUID of the entity
            relationship_type: Optional filter by relationship type
            direction: 'outgoing', 'incoming', or 'both'

        Returns:
            List of relationship dictionaries
        """
        rel_type_filter = f':{relationship_type}' if relationship_type else ''

        if direction == 'outgoing':
            rel_pattern = f'-[r{rel_type_filter}]->'
        elif direction == 'incoming':
            rel_pattern = f'<-[r{rel_type_filter}]-'
        else:  # both
            rel_pattern = f'-[r{rel_type_filter}]-'

        query = f"""
        MATCH (source {{id: $entity_id, user_id: $user_id}}){rel_pattern}(target {{user_id: $user_id}})
        RETURN
            r.id as id,
            r.created_at as created_at,
            type(r) as type,
            source.id as source_id,
            labels(source)[0] as source_type,
            COALESCE(source.name, source.title) as source_name,
            target.id as target_id,
            labels(target)[0] as target_type,
            COALESCE(target.name, target.title) as target_name
        ORDER BY r.created_at DESC
        """

        return self.db.execute_query(query, {'entity_id': entity_id, 'user_id': user_id})

    def find_moments_for_entity(
        self,
        user_id: str,
        entity_id: str,
        entity_type: str
    ) -> List[Dict[str, Any]]:
        """
        Find all moments where an entity EXISTS_IN

        Args:
            user_id: UUID of the user (for security check)
            entity_id: UUID of the entity
            entity_type: Type of entity (Character, Location, Item, Organization)

        Returns:
            List of moment dictionaries
        """
        query = f"""
        MATCH (e:{entity_type} {{id: $entity_id, user_id: $user_id}})-[:EXISTS_IN]->(m:Moment {{user_id: $user_id}})
        RETURN
            m.id as id,
            m.title as title,
            m.summary as summary,
            m.preview as preview,
            m.content as content,
            m.word_count as word_count,
            m.timestamp as timestamp,
            m.created_at as created_at,
            m.updated_at as updated_at
        ORDER BY m.created_at DESC
        """

        return self.db.execute_query(query, {
            'entity_id': entity_id,
            'user_id': user_id
        })

    def find_entities_in_moment(
        self,
        user_id: str,
        moment_id: str,
        entity_type: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Find all entities that exist in a specific moment

        Args:
            user_id: UUID of the user (for security check)
            moment_id: UUID of the moment
            entity_type: Optional filter by entity type (Character, Location, etc.)

        Returns:
            List of entity dictionaries
        """
        entity_label = f':{entity_type}' if entity_type else ''

        query = f"""
        MATCH (e{entity_label} {{user_id: $user_id}})-[:EXISTS_IN]->(m:Moment {{id: $moment_id, user_id: $user_id}})
        RETURN
            e.id as id,
            labels(e)[0] as type,
            e.name as name,
            e.description as description,
            e.created_at as created_at
        ORDER BY e.name
        """

        return self.db.execute_query(query, {
            'moment_id': moment_id,
            'user_id': user_id
        })

    def delete_relationship(
        self,
        user_id: str,
        relationship_id: str
    ) -> bool:
        """
        Delete a relationship by ID

        Args:
            user_id: UUID of the user (for security check)
            relationship_id: UUID of the relationship

        Returns:
            True if deleted, False if not found
        """
        query = """
        MATCH (source {user_id: $user_id})-[r {id: $relationship_id}]->(target {user_id: $user_id})
        DELETE r
        RETURN count(r) as deleted_count
        """

        results = self.db.execute_write(query, {
            'relationship_id': relationship_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] > 0 if results else False

    def delete_relationships_for_node(
        self,
        user_id: str,
        node_id: str
    ) -> int:
        """
        Delete all relationships connected to a node (useful when deleting an entity or moment)

        Args:
            user_id: UUID of the user (for security check)
            node_id: UUID of the node

        Returns:
            Number of relationships deleted
        """
        query = """
        MATCH (n {id: $node_id, user_id: $user_id})-[r]-()
        DELETE r
        RETURN count(r) as deleted_count
        """

        results = self.db.execute_write(query, {
            'node_id': node_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] if results else 0
