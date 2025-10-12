from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from repositories import MomentRepository, RelationshipRepository
from neo4j_db import neo4j_db

moments_bp = Blueprint('moments', __name__)

# Initialize repositories
moment_repo = MomentRepository(neo4j_db)
relationship_repo = RelationshipRepository(neo4j_db)

@moments_bp.route('/all', methods=['GET'])
@login_required
def get_moments():
    """
    Get all moments for the currently logged-in user

    Query Parameters:
        entity_id: Optional UUID of entity to filter by
        entity_type: Optional type of entity (character, location, item, organization)

    Returns:
        JSON list of moments belonging to the user
    """
    try:
        entity_id = request.args.get('entity_id')
        entity_type = request.args.get('entity_type')

        # If entity filtering is requested, use relationship-based query
        if entity_id and entity_type:
            # Capitalize entity type for Neo4j node label
            entity_type_capitalized = entity_type.capitalize()

            # Validate entity type
            valid_types = ['Character', 'Location', 'Item', 'Organization']
            if entity_type_capitalized not in valid_types:
                return jsonify({'error': 'Invalid entity type'}), 400

            moments = relationship_repo.find_moments_for_entity(
                user_id=current_user.id,
                entity_id=entity_id,
                entity_type=entity_type_capitalized
            )
        else:
            # Return all moments for the user
            moments = moment_repo.find_all_by_user(current_user.id)

        return jsonify({
            'moments': moments,
            'count': len(moments)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch moments: {str(e)}'}), 500


@moments_bp.route('/create', methods=['POST'])
@login_required
def create_moment():
    """
    Create a new moment for the currently logged-in user

    Expected JSON body:
    {
        "title": "string",
        "summary": "string" (optional),
        "content": "string" (optional),
        "timestamp": "string" (optional, in-world time)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        title = data.get('title', '').strip()
        summary = data.get('summary', '').strip() or None
        content = data.get('content', '').strip() or None
        timestamp = data.get('timestamp', '').strip() or None

        if not title:
            return jsonify({'error': 'Moment title is required'}), 400

        # Validate summary length if provided
        if summary and len(summary) > 500:
            return jsonify({'error': 'Summary must be 500 characters or less'}), 400

        moment = moment_repo.create(
            user_id=current_user.id,
            title=title,
            summary=summary,
            content=content,
            timestamp=timestamp
        )

        if not moment:
            return jsonify({'error': 'Failed to create moment'}), 500

        return jsonify({
            'message': 'Moment created successfully',
            'moment': moment
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create moment: {str(e)}'}), 500


@moments_bp.route('/get/<moment_id>', methods=['GET'])
@login_required
def get_moment(moment_id):
    """
    Get a specific moment by ID (only if it belongs to the current user)

    Args:
        moment_id: UUID of the moment

    Query Parameters:
        full: If 'true', returns full content. Otherwise returns preview only.
    """
    try:
        # Check if full content is requested
        include_full = request.args.get('full', 'false').lower() == 'true'

        moment = moment_repo.find_by_id(moment_id, current_user.id, include_full_content=include_full)

        if not moment:
            return jsonify({'error': 'Moment not found'}), 404

        return jsonify({'moment': moment}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch moment: {str(e)}'}), 500


@moments_bp.route('/update/<moment_id>', methods=['PUT', 'PATCH'])
@login_required
def update_moment(moment_id):
    """
    Update a moment (only if it belongs to the current user)

    Args:
        moment_id: UUID of the moment

    Expected JSON body:
    {
        "title": "string" (optional),
        "summary": "string" (optional),
        "content": "string" (optional),
        "timestamp": "string" (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        title = data.get('title', '').strip() or None
        summary = data.get('summary', '').strip() or None
        content = data.get('content', '').strip() or None
        timestamp = data.get('timestamp', '').strip() or None

        # Validate summary length if provided
        if summary and len(summary) > 500:
            return jsonify({'error': 'Summary must be 500 characters or less'}), 400

        moment = moment_repo.update(
            moment_id=moment_id,
            user_id=current_user.id,
            title=title,
            summary=summary,
            content=content,
            timestamp=timestamp
        )

        if not moment:
            return jsonify({'error': 'Moment not found'}), 404

        return jsonify({
            'message': 'Moment updated successfully',
            'moment': moment
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to update moment: {str(e)}'}), 500


@moments_bp.route('/delete/<moment_id>', methods=['DELETE'])
@login_required
def delete_moment(moment_id):
    """
    Delete a moment (only if it belongs to the current user)

    Args:
        moment_id: UUID of the moment
    """
    try:
        deleted = moment_repo.delete(moment_id, current_user.id)

        if not deleted:
            return jsonify({'error': 'Moment not found'}), 404

        return jsonify({'message': 'Moment deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete moment: {str(e)}'}), 500
