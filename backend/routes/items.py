from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from repositories import ItemRepository
from neo4j_db import neo4j_db

items_bp = Blueprint('items', __name__)

# Initialize repository
item_repo = ItemRepository(neo4j_db)

@items_bp.route('/all', methods=['GET'])
@login_required
def get_items():
    """
    Get all items for the currently logged-in user

    Returns:
        JSON list of items belonging to the user
    """
    try:
        items = item_repo.find_all_by_user(current_user.id)
        return jsonify({
            'items': items,
            'count': len(items)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch items: {str(e)}'}), 500


@items_bp.route('/create', methods=['POST'])
@login_required
def create_item():
    """
    Create a new item for the currently logged-in user

    Expected JSON body:
    {
        "name": "string",
        "description": "string" (optional),
        "attributes": {
            "power": "string" (optional),
            "rarity": "string" (optional),
            ...other flexible attributes
        } (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        name = data.get('name', '').strip()
        description = data.get('description', '').strip() or None
        attributes = data.get('attributes', {})

        if not name:
            return jsonify({'error': 'Item name is required'}), 400

        # Validate attributes is a dict
        if attributes and not isinstance(attributes, dict):
            return jsonify({'error': 'Attributes must be a dictionary'}), 400

        item = item_repo.create(
            user_id=current_user.id,
            name=name,
            description=description,
            attributes=attributes
        )

        if not item:
            return jsonify({'error': 'Failed to create item'}), 500

        return jsonify({
            'message': 'Item created successfully',
            'item': item
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create item: {str(e)}'}), 500


@items_bp.route('/get/<item_id>', methods=['GET'])
@login_required
def get_item(item_id):
    """
    Get a specific item by ID (only if it belongs to the current user)

    Args:
        item_id: UUID of the item
    """
    try:
        item = item_repo.find_by_id(item_id, current_user.id)

        if not item:
            return jsonify({'error': 'Item not found'}), 404

        return jsonify({'item': item}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch item: {str(e)}'}), 500


@items_bp.route('/update/<item_id>', methods=['PUT', 'PATCH'])
@login_required
def update_item(item_id):
    """
    Update an item (only if it belongs to the current user)

    Args:
        item_id: UUID of the item

    Expected JSON body:
    {
        "name": "string" (optional),
        "description": "string" (optional),
        "attributes": {
            ...flexible attributes
        } (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        name = data.get('name', '').strip() or None
        description = data.get('description', '').strip() or None
        attributes = data.get('attributes')

        # Validate attributes is a dict if provided
        if attributes is not None and not isinstance(attributes, dict):
            return jsonify({'error': 'Attributes must be a dictionary'}), 400

        item = item_repo.update(
            item_id=item_id,
            user_id=current_user.id,
            name=name,
            description=description,
            attributes=attributes
        )

        if not item:
            return jsonify({'error': 'Item not found'}), 404

        return jsonify({
            'message': 'Item updated successfully',
            'item': item
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to update item: {str(e)}'}), 500


@items_bp.route('/delete/<item_id>', methods=['DELETE'])
@login_required
def delete_item(item_id):
    """
    Delete an item (only if it belongs to the current user)

    Args:
        item_id: UUID of the item
    """
    try:
        deleted = item_repo.delete(item_id, current_user.id)

        if not deleted:
            return jsonify({'error': 'Item not found'}), 404

        return jsonify({'message': 'Item deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete item: {str(e)}'}), 500
