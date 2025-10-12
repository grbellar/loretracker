from flask import Blueprint, jsonify
from flask_login import login_required, current_user
from neo4j_db import neo4j_db

health_bp = Blueprint('health', __name__)

@health_bp.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'success',
        'message': 'Flask backend is running!',
        'version': '1.0.0'
    })

@health_bp.route('/test', methods=['GET'])
def test():
    """Test endpoint for frontend communication"""
    return jsonify({
        'status': 'success',
        'data': {
            'message': 'Connection successful!',
            'timestamp': '2025-10-11'
        }
    })

@health_bp.route('/test-connection', methods=['GET'])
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
