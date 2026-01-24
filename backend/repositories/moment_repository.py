"""
Repository for Moment node operations in Neo4j

This repository encapsulates all database operations for Moment nodes,
ensuring consistent query structure, validation, and multi-tenant security.
"""
from datetime import datetime, timezone
from uuid import uuid4
from typing import List, Optional, Dict, Any


class MomentRepository:
    """Handles all database operations for Moment nodes"""

    def __init__(self, neo4j_db):
        """
        Initialize the repository with a Neo4j database connection

        Args:
            neo4j_db: Neo4j database connection instance
        """
        self.db = neo4j_db

    def find_all_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get all moments for a specific user (returns preview, not full content)

        Args:
            user_id: UUID of the user

        Returns:
            List of moment dictionaries with preview field instead of full content
        """
        query = """
        MATCH (m:Moment {user_id: $user_id})
        RETURN m.id as id, m.title as title, m.summary as summary,
               m.preview as preview, m.word_count as word_count,
               m.timestamp as timestamp, m.created_at as created_at,
               m.updated_at as updated_at
        ORDER BY m.created_at DESC
        """
        return self.db.execute_query(query, {'user_id': user_id})

    def find_by_id(self, moment_id: str, user_id: str, include_full_content: bool = False) -> Optional[Dict[str, Any]]:
        """
        Get a specific moment by ID (with user isolation)

        Args:
            moment_id: UUID of the moment
            user_id: UUID of the user (for security check)
            include_full_content: If True, returns full content; if False, returns preview only

        Returns:
            Moment dictionary or None if not found
        """
        if include_full_content:
            query = """
            MATCH (m:Moment {id: $moment_id, user_id: $user_id})
            RETURN m.id as id, m.title as title, m.summary as summary,
                   m.content as content, m.preview as preview, m.word_count as word_count,
                   m.timestamp as timestamp, m.created_at as created_at,
                   m.updated_at as updated_at
            """
        else:
            query = """
            MATCH (m:Moment {id: $moment_id, user_id: $user_id})
            RETURN m.id as id, m.title as title, m.summary as summary,
                   m.preview as preview, m.word_count as word_count,
                   m.timestamp as timestamp, m.created_at as created_at,
                   m.updated_at as updated_at
            """
        results = self.db.execute_query(query, {
            'moment_id': moment_id,
            'user_id': user_id
        })
        return results[0] if results else None

    def create(self, user_id: str, title: str, summary: str = None,
               content: str = None, timestamp: str = None) -> Dict[str, Any]:
        """
        Create a new moment

        Args:
            user_id: UUID of the user creating the moment
            title: Title of the chapter/scene
            summary: Optional brief summary (200-500 chars)
            content: Optional full chapter/scene text
            timestamp: Optional in-world time

        Returns:
            Created moment dictionary
        """
        moment_id = str(uuid4())
        created_at = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        updated_at = created_at

        # Calculate word count and preview if content is provided
        word_count = len(content.split()) if content else None
        preview = content[:300] if content else None

        query = """
        CREATE (m:Moment {
            id: $id,
            user_id: $user_id,
            title: $title,
            summary: $summary,
            content: $content,
            preview: $preview,
            word_count: $word_count,
            timestamp: $timestamp,
            created_at: $created_at,
            updated_at: $updated_at
        })
        RETURN m.id as id, m.title as title, m.summary as summary,
               m.content as content, m.preview as preview, m.word_count as word_count,
               m.timestamp as timestamp, m.created_at as created_at,
               m.updated_at as updated_at
        """

        results = self.db.execute_write(query, {
            'id': moment_id,
            'user_id': user_id,
            'title': title,
            'summary': summary,
            'content': content,
            'preview': preview,
            'word_count': word_count,
            'timestamp': timestamp,
            'created_at': created_at,
            'updated_at': updated_at
        })
        return results[0] if results else None

    def update(self, moment_id: str, user_id: str,
               title: Optional[str] = None,
               summary: Optional[str] = None,
               content: Optional[str] = None,
               timestamp: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """
        Update a moment (only if owned by user)

        Args:
            moment_id: UUID of the moment
            user_id: UUID of the user (for security check)
            title: Optional new title
            summary: Optional new summary
            content: Optional new content
            timestamp: Optional new in-world timestamp

        Returns:
            Updated moment dictionary or None if not found
        """
        # Build dynamic SET clause
        set_clauses = ['m.updated_at = $updated_at']
        params = {
            'moment_id': moment_id,
            'user_id': user_id,
            'updated_at': datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        }

        if title is not None:
            set_clauses.append('m.title = $title')
            params['title'] = title
        if summary is not None:
            set_clauses.append('m.summary = $summary')
            params['summary'] = summary
        if content is not None:
            set_clauses.append('m.content = $content')
            params['content'] = content
            # Recalculate word count and preview when content is updated
            word_count = len(content.split()) if content else None
            preview = content[:300] if content else None
            set_clauses.append('m.word_count = $word_count')
            set_clauses.append('m.preview = $preview')
            params['word_count'] = word_count
            params['preview'] = preview
        if timestamp is not None:
            set_clauses.append('m.timestamp = $timestamp')
            params['timestamp'] = timestamp

        query = f"""
        MATCH (m:Moment {{id: $moment_id, user_id: $user_id}})
        SET {', '.join(set_clauses)}
        RETURN m.id as id, m.title as title, m.summary as summary,
               m.content as content, m.preview as preview, m.word_count as word_count,
               m.timestamp as timestamp, m.created_at as created_at,
               m.updated_at as updated_at
        """

        results = self.db.execute_write(query, params)
        return results[0] if results else None

    def delete(self, moment_id: str, user_id: str) -> bool:
        """
        Delete a moment (only if owned by user)

        Args:
            moment_id: UUID of the moment
            user_id: UUID of the user (for security check)

        Returns:
            True if deleted, False if not found
        """
        query = """
        MATCH (m:Moment {id: $moment_id, user_id: $user_id})
        DELETE m
        RETURN count(m) as deleted_count
        """
        results = self.db.execute_write(query, {
            'moment_id': moment_id,
            'user_id': user_id
        })
        return results[0]['deleted_count'] > 0 if results else False
