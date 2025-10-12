from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from neo4j_db import neo4j_db
from repositories import RelationshipRepository

relationships_bp = Blueprint('relationships', __name__)

# Initialize repository
relationship_repo = RelationshipRepository(neo4j_db)

@relationships_bp.route('/create', methods=['POST'])
@login_required
def create_relationship():
    """
    Create a relationship between two nodes

    Expected JSON body:
    {
        "source_id": "uuid",
        "source_type": "Character|Location|Item|Organization|Moment",
        "target_id": "uuid",
        "target_type": "Character|Location|Item|Organization|Moment",
        "relationship_type": "EXISTS_IN|TRAINED_BY|RELATED_TO|etc.",
        "properties": {} (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        source_id = data.get('source_id', '').strip()
        source_type = data.get('source_type', '').strip()
        target_id = data.get('target_id', '').strip()
        target_type = data.get('target_type', '').strip()
        relationship_type = data.get('relationship_type', '').strip()
        properties = data.get('properties', {})

        if not all([source_id, source_type, target_id, target_type, relationship_type]):
            return jsonify({'error': 'Missing required fields'}), 400

        # Validate node types
        valid_types = ['Character', 'Location', 'Item', 'Organization', 'Moment']
        if source_type not in valid_types or target_type not in valid_types:
            return jsonify({'error': 'Invalid node type'}), 400

        relationship = relationship_repo.create_relationship(
            user_id=current_user.id,
            source_id=source_id,
            source_type=source_type,
            target_id=target_id,
            target_type=target_type,
            relationship_type=relationship_type,
            properties=properties
        )

        if not relationship:
            return jsonify({'error': 'Failed to create relationship. Verify both nodes exist.'}), 400

        return jsonify({
            'message': 'Relationship created successfully',
            'relationship': relationship
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create relationship: {str(e)}'}), 500


@relationships_bp.route('/for-entity/<entity_id>', methods=['GET'])
@login_required
def get_relationships_for_entity(entity_id):
    """
    Get all relationships for a specific entity

    Query Parameters:
        type: Optional filter by relationship type
        direction: 'outgoing' (default), 'incoming', or 'both'
    """
    try:
        relationship_type = request.args.get('type')
        direction = request.args.get('direction', 'outgoing')

        if direction not in ['outgoing', 'incoming', 'both']:
            return jsonify({'error': 'Invalid direction parameter'}), 400

        relationships = relationship_repo.find_relationships_for_entity(
            user_id=current_user.id,
            entity_id=entity_id,
            relationship_type=relationship_type,
            direction=direction
        )

        return jsonify({
            'relationships': relationships,
            'count': len(relationships)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch relationships: {str(e)}'}), 500


@relationships_bp.route('/moments-for-entity/<entity_id>', methods=['GET'])
@login_required
def get_moments_for_entity(entity_id):
    """
    Get all moments where an entity EXISTS_IN

    Query Parameters:
        entity_type: Type of entity (Character, Location, Item, Organization)
    """
    try:
        entity_type = request.args.get('entity_type', 'Character')

        # Validate and capitalize entity type
        valid_types = ['Character', 'Location', 'Item', 'Organization']
        entity_type = entity_type.capitalize()

        if entity_type not in valid_types:
            return jsonify({'error': 'Invalid entity type'}), 400

        moments = relationship_repo.find_moments_for_entity(
            user_id=current_user.id,
            entity_id=entity_id,
            entity_type=entity_type
        )

        return jsonify({
            'moments': moments,
            'count': len(moments)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch moments: {str(e)}'}), 500


@relationships_bp.route('/entities-in-moment/<moment_id>', methods=['GET'])
@login_required
def get_entities_in_moment(moment_id):
    """
    Get all entities that exist in a specific moment

    Query Parameters:
        entity_type: Optional filter by entity type (Character, Location, Item, Organization)
    """
    try:
        entity_type = request.args.get('entity_type')

        if entity_type:
            entity_type = entity_type.capitalize()
            valid_types = ['Character', 'Location', 'Item', 'Organization']
            if entity_type not in valid_types:
                return jsonify({'error': 'Invalid entity type'}), 400

        entities = relationship_repo.find_entities_in_moment(
            user_id=current_user.id,
            moment_id=moment_id,
            entity_type=entity_type
        )

        return jsonify({
            'entities': entities,
            'count': len(entities)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch entities: {str(e)}'}), 500


@relationships_bp.route('/delete/<relationship_id>', methods=['DELETE'])
@login_required
def delete_relationship(relationship_id):
    """
    Delete a relationship by ID

    Args:
        relationship_id: UUID of the relationship
    """
    try:
        deleted = relationship_repo.delete_relationship(
            user_id=current_user.id,
            relationship_id=relationship_id
        )

        if not deleted:
            return jsonify({'error': 'Relationship not found'}), 404

        return jsonify({'message': 'Relationship deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete relationship: {str(e)}'}), 500
