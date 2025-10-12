"""
Repository for managing labels on nodes and relationships in Neo4j

Labels are flexible tags that can be attached to any node (Character, Location, Item,
Organization, Moment) or relationship. They provide a way to categorize and organize
your story elements with custom metadata.

Examples:
- Label a character as "Main Character", "Villain", "Mentor"
- Label a location as "Safe Haven", "Dangerous", "Important"
- Label a moment as "Turning Point", "Action Scene", "Character Development"
- Label a relationship as "Secret", "Temporary", "Important"
"""
from datetime import datetime, timezone
from uuid import uuid4
from typing import List, Optional, Dict, Any


class LabelRepository:
    """Handles all database operations for labels on nodes and relationships"""

    def __init__(self, neo4j_db):
        """
        Initialize the repository with a Neo4j database connection

        Args:
            neo4j_db: Neo4j database connection instance
        """
        self.db = neo4j_db

    def create_label_on_node(
        self,
        user_id: str,
        node_id: str,
        node_type: str,
        label_text: str,
        color: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create a label on a node (Character, Location, Item, Organization, Moment)

        Args:
            user_id: UUID of the user (for security check)
            node_id: UUID of the node to label
            node_type: Type of node (Character, Location, Item, Organization, Moment)
            label_text: Text content of the label
            color: Optional color code for the label (e.g., "#FF5733")

        Returns:
            Dictionary with label details or None if creation failed
        """
        label_id = str(uuid4())
        created_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')

        query = f"""
        MATCH (n:{node_type} {{id: $node_id, user_id: $user_id}})
        CREATE (l:Label {{
            id: $label_id,
            text: $label_text,
            color: $color,
            created_at: $created_at,
            created_by: $user_id,
            target_type: 'node'
        }})
        CREATE (n)-[r:HAS_LABEL]->(l)
        RETURN
            l.id as id,
            l.text as text,
            l.color as color,
            l.created_at as created_at,
            l.created_by as created_by,
            n.id as target_id,
            labels(n)[0] as target_node_type
        """

        params = {
            'node_id': node_id,
            'user_id': user_id,
            'label_id': label_id,
            'label_text': label_text,
            'color': color,
            'created_at': created_at
        }

        results = self.db.execute_query(query, params)
        return results[0] if results else None

    def create_label_on_relationship(
        self,
        user_id: str,
        relationship_id: str,
        label_text: str,
        color: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create a label on a relationship

        Args:
            user_id: UUID of the user (for security check)
            relationship_id: UUID of the relationship to label
            label_text: Text content of the label
            color: Optional color code for the label

        Returns:
            Dictionary with label details or None if creation failed
        """
        label_id = str(uuid4())
        created_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')

        # Find the relationship and create a label connected to its source node
        # Since Neo4j doesn't support relationships to relationships, we store the
        # relationship_id in the label properties and link it to the source node
        query = """
        MATCH (source {user_id: $user_id})-[r {id: $relationship_id}]->(target {user_id: $user_id})
        CREATE (l:Label {
            id: $label_id,
            text: $label_text,
            color: $color,
            created_at: $created_at,
            created_by: $user_id,
            target_type: 'relationship',
            target_relationship_id: $relationship_id
        })
        CREATE (source)-[:HAS_LABEL]->(l)
        RETURN
            l.id as id,
            l.text as text,
            l.color as color,
            l.created_at as created_at,
            l.created_by as created_by,
            l.target_relationship_id as target_relationship_id,
            type(r) as relationship_type,
            source.id as source_id,
            target.id as target_id
        """

        params = {
            'user_id': user_id,
            'relationship_id': relationship_id,
            'label_id': label_id,
            'label_text': label_text,
            'color': color,
            'created_at': created_at
        }

        results = self.db.execute_query(query, params)
        return results[0] if results else None

    def find_labels_for_node(
        self,
        user_id: str,
        node_id: str,
        node_type: str
    ) -> List[Dict[str, Any]]:
        """
        Find all labels for a specific node

        Args:
            user_id: UUID of the user (for security check)
            node_id: UUID of the node
            node_type: Type of node (Character, Location, Item, Organization, Moment)

        Returns:
            List of label dictionaries
        """
        query = f"""
        MATCH (n:{node_type} {{id: $node_id, user_id: $user_id}})-[:HAS_LABEL]->(l:Label {{target_type: 'node'}})
        RETURN
            l.id as id,
            l.text as text,
            l.color as color,
            l.created_at as created_at
        ORDER BY l.created_at DESC
        """

        return self.db.execute_query(query, {
            'node_id': node_id,
            'user_id': user_id
        })

    def find_labels_for_relationship(
        self,
        user_id: str,
        relationship_id: str
    ) -> List[Dict[str, Any]]:
        """
        Find all labels for a specific relationship

        Args:
            user_id: UUID of the user (for security check)
            relationship_id: UUID of the relationship

        Returns:
            List of label dictionaries
        """
        query = """
        MATCH (n {user_id: $user_id})-[:HAS_LABEL]->(l:Label {
            target_type: 'relationship',
            target_relationship_id: $relationship_id
        })
        RETURN
            l.id as id,
            l.text as text,
            l.color as color,
            l.created_at as created_at
        ORDER BY l.created_at DESC
        """

        return self.db.execute_query(query, {
            'relationship_id': relationship_id,
            'user_id': user_id
        })

    def find_all_labels_by_user(
        self,
        user_id: str,
        label_text: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Find all labels created by a user, optionally filtered by label text

        Args:
            user_id: UUID of the user
            label_text: Optional filter by label text (exact match)

        Returns:
            List of label dictionaries with their targets
        """
        text_filter = "AND l.text = $label_text" if label_text else ""

        query = f"""
        MATCH (n {{user_id: $user_id}})-[:HAS_LABEL]->(l:Label {{created_by: $user_id}})
        WHERE 1=1 {text_filter}
        OPTIONAL MATCH (n)-[r {{id: l.target_relationship_id}}]->(target)
        RETURN
            l.id as id,
            l.text as text,
            l.color as color,
            l.created_at as created_at,
            l.target_type as target_type,
            CASE l.target_type
                WHEN 'node' THEN n.id
                WHEN 'relationship' THEN l.target_relationship_id
            END as target_id,
            CASE l.target_type
                WHEN 'node' THEN labels(n)[0]
                WHEN 'relationship' THEN type(r)
            END as target_type_detail
        ORDER BY l.created_at DESC
        """

        params = {'user_id': user_id}
        if label_text:
            params['label_text'] = label_text

        return self.db.execute_query(query, params)

    def find_nodes_with_label(
        self,
        user_id: str,
        label_text: str,
        node_type: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Find all nodes that have a specific label

        Args:
            user_id: UUID of the user
            label_text: Text of the label to search for
            node_type: Optional filter by node type (Character, Location, etc.)

        Returns:
            List of node dictionaries with the label
        """
        node_label = f':{node_type}' if node_type else ''

        query = f"""
        MATCH (n{node_label} {{user_id: $user_id}})-[:HAS_LABEL]->(l:Label {{text: $label_text, target_type: 'node'}})
        RETURN
            n.id as id,
            labels(n)[0] as type,
            COALESCE(n.name, n.title) as name,
            n.description as description,
            n.created_at as created_at,
            l.id as label_id,
            l.text as label_text,
            l.color as label_color
        ORDER BY n.created_at DESC
        """

        return self.db.execute_query(query, {
            'user_id': user_id,
            'label_text': label_text
        })

    def update_label(
        self,
        user_id: str,
        label_id: str,
        label_text: Optional[str] = None,
        color: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Update a label's text or color

        Args:
            user_id: UUID of the user (for security check)
            label_id: UUID of the label to update
            label_text: New text for the label (optional)
            color: New color for the label (optional)

        Returns:
            Updated label dictionary or None if not found
        """
        # Build SET clause dynamically based on provided fields
        set_clauses = []
        params = {
            'label_id': label_id,
            'user_id': user_id
        }

        if label_text is not None:
            set_clauses.append('l.text = $label_text')
            params['label_text'] = label_text

        if color is not None:
            set_clauses.append('l.color = $color')
            params['color'] = color

        if not set_clauses:
            return None

        set_clause = ', '.join(set_clauses)

        query = f"""
        MATCH (n {{user_id: $user_id}})-[:HAS_LABEL]->(l:Label {{id: $label_id, created_by: $user_id}})
        SET {set_clause}
        RETURN
            l.id as id,
            l.text as text,
            l.color as color,
            l.created_at as created_at,
            l.target_type as target_type
        """

        results = self.db.execute_query(query, params)
        return results[0] if results else None

    def delete_label(
        self,
        user_id: str,
        label_id: str
    ) -> bool:
        """
        Delete a label

        Args:
            user_id: UUID of the user (for security check)
            label_id: UUID of the label to delete

        Returns:
            True if deleted, False if not found
        """
        query = """
        MATCH (n {user_id: $user_id})-[:HAS_LABEL]->(l:Label {id: $label_id, created_by: $user_id})
        DETACH DELETE l
        RETURN count(l) as deleted_count
        """

        results = self.db.execute_query(query, {
            'label_id': label_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] > 0 if results else False

    def delete_labels_for_node(
        self,
        user_id: str,
        node_id: str
    ) -> int:
        """
        Delete all labels for a specific node (useful when deleting a node)

        Args:
            user_id: UUID of the user (for security check)
            node_id: UUID of the node

        Returns:
            Number of labels deleted
        """
        query = """
        MATCH (n {id: $node_id, user_id: $user_id})-[:HAS_LABEL]->(l:Label {target_type: 'node'})
        DETACH DELETE l
        RETURN count(l) as deleted_count
        """

        results = self.db.execute_query(query, {
            'node_id': node_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] if results else 0

    def delete_labels_for_relationship(
        self,
        user_id: str,
        relationship_id: str
    ) -> int:
        """
        Delete all labels for a specific relationship (useful when deleting a relationship)

        Args:
            user_id: UUID of the user (for security check)
            relationship_id: UUID of the relationship

        Returns:
            Number of labels deleted
        """
        query = """
        MATCH (n {user_id: $user_id})-[:HAS_LABEL]->(l:Label {
            target_type: 'relationship',
            target_relationship_id: $relationship_id
        })
        DETACH DELETE l
        RETURN count(l) as deleted_count
        """

        results = self.db.execute_query(query, {
            'relationship_id': relationship_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] if results else 0
