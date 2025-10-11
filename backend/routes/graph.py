from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from neo4j_db import neo4j_db

graph_bp = Blueprint('graph', __name__)

@graph_bp.route('/characters', methods=['GET'])
@login_required
def get_characters():
    """
    Get all characters for the currently logged-in user

    Returns:
        JSON list of characters belonging to the user
    """
    try:
        # SECURITY: Always filter by current_user.id - never trust user input for this!
        query = """
        MATCH (c:Character {user_id: $user_id})
        RETURN c.id as id, c.name as name, c.description as description,
               c.created_at as created_at
        ORDER BY c.created_at DESC
        """

        results = neo4j_db.execute_query(query, {'user_id': current_user.id})

        return jsonify({
            'characters': results,
            'count': len(results)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch characters: {str(e)}'}), 500


@graph_bp.route('/characters', methods=['POST'])
@login_required
def create_character():
    """
    Create a new character for the currently logged-in user

    Expected JSON body:
    {
        "name": "string",
        "description": "string" (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        name = data.get('name', '').strip()
        description = data.get('description', '').strip()

        if not name:
            return jsonify({'error': 'Character name is required'}), 400

        # SECURITY: Always set user_id from current_user - NEVER from request data!
        query = """
        CREATE (c:Character {
            id: randomUUID(),
            user_id: $user_id,
            name: $name,
            description: $description,
            created_at: datetime()
        })
        RETURN c.id as id, c.name as name, c.description as description,
               c.created_at as created_at
        """

        results = neo4j_db.execute_write(query, {
            'user_id': current_user.id,
            'name': name,
            'description': description
        })

        if not results:
            return jsonify({'error': 'Failed to create character'}), 500

        return jsonify({
            'message': 'Character created successfully',
            'character': results[0]
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create character: {str(e)}'}), 500


@graph_bp.route('/characters/<character_id>', methods=['GET'])
@login_required
def get_character(character_id):
    """
    Get a specific character by ID (only if it belongs to the current user)

    Args:
        character_id: UUID of the character
    """
    try:
        # SECURITY: Always filter by both character_id AND user_id
        query = """
        MATCH (c:Character {id: $character_id, user_id: $user_id})
        RETURN c.id as id, c.name as name, c.description as description,
               c.created_at as created_at
        """

        results = neo4j_db.execute_query(query, {
            'character_id': character_id,
            'user_id': current_user.id
        })

        if not results:
            return jsonify({'error': 'Character not found'}), 404

        return jsonify({'character': results[0]}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch character: {str(e)}'}), 500


@graph_bp.route('/characters/<character_id>', methods=['DELETE'])
@login_required
def delete_character(character_id):
    """
    Delete a character (only if it belongs to the current user)

    Args:
        character_id: UUID of the character
    """
    try:
        # SECURITY: Always filter by both character_id AND user_id
        query = """
        MATCH (c:Character {id: $character_id, user_id: $user_id})
        DELETE c
        RETURN count(c) as deleted_count
        """

        results = neo4j_db.execute_write(query, {
            'character_id': character_id,
            'user_id': current_user.id
        })

        if not results or results[0]['deleted_count'] == 0:
            return jsonify({'error': 'Character not found'}), 404

        return jsonify({'message': 'Character deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete character: {str(e)}'}), 500


@graph_bp.route('/test-connection', methods=['GET'])
@login_required
def test_connection():
    """
    Test Neo4j connection and user isolation

    Creates a test node for the current user and retrieves it
    """
    try:
        user_id = current_user.id

        # Create a test node
        create_query = """
        CREATE (t:TestNode {
            id: randomUUID(),
            user_id: $user_id,
            message: $message,
            created_at: datetime()
        })
        RETURN t.id as id, t.message as message
        """

        create_result = neo4j_db.execute_write(create_query, {
            'user_id': user_id,
            'message': f'Test from user {user_id}'
        })

        # Retrieve test nodes for this user only
        retrieve_query = """
        MATCH (t:TestNode {user_id: $user_id})
        RETURN t.id as id, t.message as message, t.created_at as created_at
        ORDER BY t.created_at DESC
        LIMIT 5
        """

        retrieve_results = neo4j_db.execute_query(retrieve_query, {'user_id': user_id})

        return jsonify({
            'status': 'success',
            'message': 'Neo4j connection working!',
            'created_node': create_result[0] if create_result else None,
            'user_test_nodes': retrieve_results,
            'user_id': user_id
        }), 200

    except Exception as e:
        return jsonify({
            'status': 'error',
            'error': f'Neo4j connection failed: {str(e)}'
        }), 500
