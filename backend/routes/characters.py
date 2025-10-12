from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from neo4j_db import neo4j_db
from repositories import CharacterRepository

characters_bp = Blueprint('characters', __name__)

# Initialize repository
character_repo = CharacterRepository(neo4j_db)

@characters_bp.route('/all', methods=['GET'])
@login_required
def get_characters():
    """
    Get all characters for the currently logged-in user

    Returns:
        JSON list of characters belonging to the user
    """
    try:
        characters = character_repo.find_all_by_user(current_user.id)
        return jsonify({
            'characters': characters,
            'count': len(characters)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch characters: {str(e)}'}), 500


@characters_bp.route('/create', methods=['POST'])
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
        description = data.get('description', '').strip() or None

        if not name:
            return jsonify({'error': 'Character name is required'}), 400

        character = character_repo.create(
            user_id=current_user.id,
            name=name,
            description=description
        )

        if not character:
            return jsonify({'error': 'Failed to create character'}), 500

        return jsonify({
            'message': 'Character created successfully',
            'character': character
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create character: {str(e)}'}), 500


@characters_bp.route('/get/<character_id>', methods=['GET'])
@login_required
def get_character(character_id):
    """
    Get a specific character by ID (only if it belongs to the current user)

    Args:
        character_id: UUID of the character
    """
    try:
        character = character_repo.find_by_id(character_id, current_user.id)

        if not character:
            return jsonify({'error': 'Character not found'}), 404

        return jsonify({'character': character}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch character: {str(e)}'}), 500


@characters_bp.route('/update/<character_id>', methods=['PUT'])
@login_required
def update_character(character_id):
    """
    Update a character (only if it belongs to the current user)

    Args:
        character_id: UUID of the character

    Expected JSON body:
    {
        "name": "string" (optional),
        "description": "string" (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        name = data.get('name', '').strip() or None
        description = data.get('description', '').strip() or None

        if not name and description is None:
            return jsonify({'error': 'At least one field must be provided'}), 400

        character = character_repo.update(
            character_id=character_id,
            user_id=current_user.id,
            name=name,
            description=description
        )

        if not character:
            return jsonify({'error': 'Character not found'}), 404

        return jsonify({
            'message': 'Character updated successfully',
            'character': character
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to update character: {str(e)}'}), 500


@characters_bp.route('/delete/<character_id>', methods=['DELETE'])
@login_required
def delete_character(character_id):
    """
    Delete a character (only if it belongs to the current user)

    Args:
        character_id: UUID of the character
    """
    try:
        deleted = character_repo.delete(character_id, current_user.id)

        if not deleted:
            return jsonify({'error': 'Character not found'}), 404

        return jsonify({'message': 'Character deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete character: {str(e)}'}), 500
