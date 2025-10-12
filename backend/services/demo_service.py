"""
Demo Data Service - Story-agnostic service for populating and cleaning demo data

This service can consume any JSON file following the schema:
{
  "story_name": "string",
  "story_description": "string",
  "characters": [...],
  "locations": [...],
  "organizations": [...],
  "items": [...],
  "moments": [...],
  "relationships": [...]
}

Simply swap out the JSON file to load different stories.
"""

import json
import os
from typing import Dict, List, Any, Optional
from neo4j_db import neo4j_db
from repositories import (
    CharacterRepository,
    LocationRepository,
    ItemRepository,
    OrganizationRepository,
    MomentRepository,
    RelationshipRepository,
    LabelRepository
)


class DemoDataService:
    """
    Service for managing demo data population and cleanup.
    Story-agnostic: works with any JSON file following the schema.
    """

    DEMO_LABEL_TEXT = "demo"
    DEMO_LABEL_COLOR = "#9333EA"  # Purple to distinguish demo data

    def __init__(self, neo4j_db_instance):
        """Initialize repositories"""
        self.character_repo = CharacterRepository(neo4j_db_instance)
        self.location_repo = LocationRepository(neo4j_db_instance)
        self.item_repo = ItemRepository(neo4j_db_instance)
        self.organization_repo = OrganizationRepository(neo4j_db_instance)
        self.moment_repo = MomentRepository(neo4j_db_instance)
        self.relationship_repo = RelationshipRepository(neo4j_db_instance)
        self.label_repo = LabelRepository(neo4j_db_instance)

    def load_demo_data_from_file(self, file_path: str) -> Dict[str, Any]:
        """
        Load demo data from a JSON file.

        Args:
            file_path: Path to the JSON file

        Returns:
            Dict containing the parsed demo data

        Raises:
            FileNotFoundError: If file doesn't exist
            json.JSONDecodeError: If JSON is invalid
        """
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Demo data file not found: {file_path}")

        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)

    def populate_demo_data(self, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Populate database with demo data from any story.

        Args:
            user_id: The user's UUID
            data: Demo data dict loaded from JSON

        Returns:
            Dict containing summary of created entities
        """
        created = {
            'story_name': data.get('story_name', 'Unknown Story'),
            'story_description': data.get('story_description', ''),
            'characters': [],
            'locations': [],
            'items': [],
            'organizations': [],
            'moments': [],
            'relationships': [],
            'total_entities': 0
        }

        # Create a mapping to store entity IDs by name and type
        entity_map: Dict[str, Dict[str, str]] = {
            'character': {},
            'location': {},
            'item': {},
            'organization': {},
            'moment': {}
        }

        try:
            # 1. Create Characters
            for char_data in data.get('characters', []):
                character = self.character_repo.create(
                    user_id=user_id,
                    name=char_data['name'],
                    description=char_data.get('description')
                )
                created['characters'].append(character)
                entity_map['character'][char_data['name']] = character['id']

                # Tag with demo label
                self._tag_entity_as_demo(user_id, character['id'], 'Character')

            # 2. Create Locations
            for loc_data in data.get('locations', []):
                location = self.location_repo.create(
                    user_id=user_id,
                    name=loc_data['name'],
                    description=loc_data.get('description'),
                    attributes=loc_data.get('attributes', {})
                )
                created['locations'].append(location)
                entity_map['location'][loc_data['name']] = location['id']

                # Tag with demo label
                self._tag_entity_as_demo(user_id, location['id'], 'Location')

            # 3. Create Items
            for item_data in data.get('items', []):
                item = self.item_repo.create(
                    user_id=user_id,
                    name=item_data['name'],
                    description=item_data.get('description'),
                    attributes=item_data.get('attributes', {})
                )
                created['items'].append(item)
                entity_map['item'][item_data['name']] = item['id']

                # Tag with demo label
                self._tag_entity_as_demo(user_id, item['id'], 'Item')

            # 4. Create Organizations
            for org_data in data.get('organizations', []):
                organization = self.organization_repo.create(
                    user_id=user_id,
                    name=org_data['name'],
                    description=org_data.get('description'),
                    attributes=org_data.get('attributes', {})
                )
                created['organizations'].append(organization)
                entity_map['organization'][org_data['name']] = organization['id']

                # Tag with demo label
                self._tag_entity_as_demo(user_id, organization['id'], 'Organization')

            # 5. Create Moments
            for moment_data in data.get('moments', []):
                moment = self.moment_repo.create(
                    user_id=user_id,
                    title=moment_data['title'],
                    summary=moment_data.get('summary'),
                    content=moment_data.get('content'),
                    timestamp=moment_data.get('timestamp')
                )
                created['moments'].append(moment)
                entity_map['moment'][moment_data['title']] = moment['id']

                # Tag with demo label
                self._tag_entity_as_demo(user_id, moment['id'], 'Moment')

            # 6. Create Relationships
            for rel_data in data.get('relationships', []):
                source_name = rel_data['source_entity']
                source_type = rel_data['source_type']
                target_name = rel_data['target_entity']
                target_type = rel_data['target_type']
                rel_type = rel_data.get('relationship_type', 'EXISTS_IN')

                # Get entity IDs from map
                source_id = entity_map.get(source_type, {}).get(source_name)
                target_id = entity_map.get(target_type, {}).get(target_name)

                if source_id and target_id:
                    relationship = self.relationship_repo.create_relationship(
                        user_id=user_id,
                        source_id=source_id,
                        source_type=source_type.capitalize(),
                        target_id=target_id,
                        target_type=target_type.capitalize(),
                        relationship_type=rel_type,
                        properties=rel_data.get('properties', {})
                    )
                    created['relationships'].append(relationship)

                    # Tag relationship with demo label
                    self._tag_relationship_as_demo(user_id, relationship['id'])

            # Calculate total entities
            created['total_entities'] = (
                len(created['characters']) +
                len(created['locations']) +
                len(created['items']) +
                len(created['organizations']) +
                len(created['moments'])
            )

            return created

        except Exception as e:
            # If any error occurs, attempt cleanup
            raise Exception(f"Failed to populate demo data: {str(e)}")

    def _tag_entity_as_demo(self, user_id: str, entity_id: str, entity_type: str) -> None:
        """Tag an entity with the demo label"""
        try:
            self.label_repo.create_label_on_node(
                user_id=user_id,
                node_id=entity_id,
                node_type=entity_type,
                label_text=self.DEMO_LABEL_TEXT,
                color=self.DEMO_LABEL_COLOR
            )
        except Exception as e:
            # Log error but don't fail the entire operation
            print(f"Warning: Failed to tag entity {entity_id} as demo: {str(e)}")

    def _tag_relationship_as_demo(self, user_id: str, relationship_id: str) -> None:
        """Tag a relationship with the demo label"""
        try:
            self.label_repo.create_label_on_relationship(
                user_id=user_id,
                relationship_id=relationship_id,
                label_text=self.DEMO_LABEL_TEXT,
                color=self.DEMO_LABEL_COLOR
            )
        except Exception as e:
            # Log error but don't fail the entire operation
            print(f"Warning: Failed to tag relationship {relationship_id} as demo: {str(e)}")

    def check_demo_data_exists(self, user_id: str) -> Dict[str, Any]:
        """
        Check if demo data exists for the user.

        Returns:
            Dict with exists flag and count of demo entities
        """
        try:
            # Query for nodes with demo label
            labels = self.label_repo.find_all_labels_by_user(
                user_id=user_id,
                label_text=self.DEMO_LABEL_TEXT
            )

            # Count entities by type
            entity_types = {
                'Character': 0,
                'Location': 0,
                'Item': 0,
                'Organization': 0,
                'Moment': 0
            }

            for label in labels:
                entity_type = label.get('target_type_detail')
                if entity_type in entity_types:
                    entity_types[entity_type] += 1

            total = sum(entity_types.values())

            return {
                'exists': total > 0,
                'total': total,
                'breakdown': entity_types
            }

        except Exception as e:
            print(f"Error checking demo data: {str(e)}")
            return {
                'exists': False,
                'total': 0,
                'breakdown': {}
            }

    def cleanup_demo_data(self, user_id: str) -> Dict[str, int]:
        """
        Remove all demo data for a user.

        SAFETY: Only deletes nodes with the "demo" label. User-created data is safe.
        - Finds nodes tagged with "demo" label
        - Uses DETACH DELETE to remove demo nodes and their relationships
        - Non-demo nodes are never matched and remain untouched

        Example: If user creates "My Custom Moment" and links it to demo character "Frodo",
        when demo cleanup runs, Frodo and the relationship are deleted, but "My Custom Moment"
        remains because it lacks the "demo" label.

        Returns:
            Dict containing count of deleted entities and relationships
        """
        deleted = {
            'entities': 0,
            'relationships': 0,
            'labels': 0
        }

        try:
            # SAFETY: Only matches nodes with HAS_LABEL relationship to Label {text: "demo"}
            # User-created nodes without this label are never matched and remain safe
            delete_query = """
            MATCH (n {user_id: $user_id})-[:HAS_LABEL]->(l:Label {text: $label_text, created_by: $user_id})
            WITH n, l
            OPTIONAL MATCH (n)-[r]-()
            WITH n, l, count(DISTINCT r) as rel_count
            DETACH DELETE n, l
            RETURN count(DISTINCT n) as entity_count, sum(rel_count) as relationship_count, count(DISTINCT l) as label_count
            """

            results = self.character_repo.db.execute_query(delete_query, {
                'user_id': user_id,
                'label_text': self.DEMO_LABEL_TEXT
            })

            if results and len(results) > 0:
                result = results[0]
                deleted['entities'] = result.get('entity_count', 0)
                # Divide by 2 because each relationship is counted twice (once from each node)
                deleted['relationships'] = (result.get('relationship_count', 0) or 0) // 2
                deleted['labels'] = result.get('label_count', 0)

            return deleted

        except Exception as e:
            raise Exception(f"Failed to cleanup demo data: {str(e)}")
