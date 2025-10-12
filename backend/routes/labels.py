from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from neo4j_db import neo4j_db
from repositories import LabelRepository

labels_bp = Blueprint('labels', __name__)

# Initialize repository
label_repo = LabelRepository(neo4j_db)

@labels_bp.route('/create-on-node', methods=['POST'])
@login_required
def create_label_on_node():
    """
    Create a label on a node (Character, Location, Item, Organization, Moment)

    Expected JSON body:
    {
        "node_id": "uuid",
        "node_type": "Character|Location|Item|Organization|Moment",
        "label_text": "string",
        "color": "#hex" (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        node_id = data.get('node_id', '').strip()
        node_type = data.get('node_type', '').strip()
        label_text = data.get('label_text', '').strip()
        color = data.get('color', '').strip() or None

        if not all([node_id, node_type, label_text]):
            return jsonify({'error': 'Missing required fields: node_id, node_type, label_text'}), 400

        # Validate node type
        valid_types = ['Character', 'Location', 'Item', 'Organization', 'Moment']
        if node_type not in valid_types:
            return jsonify({'error': f'Invalid node type. Must be one of: {", ".join(valid_types)}'}), 400

        label = label_repo.create_label_on_node(
            user_id=current_user.id,
            node_id=node_id,
            node_type=node_type,
            label_text=label_text,
            color=color
        )

        if not label:
            return jsonify({'error': 'Failed to create label. Verify the node exists.'}), 400

        return jsonify({
            'message': 'Label created successfully',
            'label': label
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create label: {str(e)}'}), 500


@labels_bp.route('/create-on-relationship', methods=['POST'])
@login_required
def create_label_on_relationship():
    """
    Create a label on a relationship

    Expected JSON body:
    {
        "relationship_id": "uuid",
        "label_text": "string",
        "color": "#hex" (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        relationship_id = data.get('relationship_id', '').strip()
        label_text = data.get('label_text', '').strip()
        color = data.get('color', '').strip() or None

        if not all([relationship_id, label_text]):
            return jsonify({'error': 'Missing required fields: relationship_id, label_text'}), 400

        label = label_repo.create_label_on_relationship(
            user_id=current_user.id,
            relationship_id=relationship_id,
            label_text=label_text,
            color=color
        )

        if not label:
            return jsonify({'error': 'Failed to create label. Verify the relationship exists.'}), 400

        return jsonify({
            'message': 'Label created successfully',
            'label': label
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create label: {str(e)}'}), 500


@labels_bp.route('/for-node/<node_id>', methods=['GET'])
@login_required
def get_labels_for_node(node_id):
    """
    Get all labels for a specific node

    Query Parameters:
        node_type: Type of node (Character, Location, Item, Organization, Moment) - required
    """
    try:
        node_type = request.args.get('node_type')

        if not node_type:
            return jsonify({'error': 'node_type query parameter is required'}), 400

        node_type = node_type.capitalize()
        valid_types = ['Character', 'Location', 'Item', 'Organization', 'Moment']

        if node_type not in valid_types:
            return jsonify({'error': f'Invalid node type. Must be one of: {", ".join(valid_types)}'}), 400

        labels = label_repo.find_labels_for_node(
            user_id=current_user.id,
            node_id=node_id,
            node_type=node_type
        )

        return jsonify({
            'labels': labels,
            'count': len(labels)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch labels: {str(e)}'}), 500


@labels_bp.route('/for-relationship/<relationship_id>', methods=['GET'])
@login_required
def get_labels_for_relationship(relationship_id):
    """
    Get all labels for a specific relationship
    """
    try:
        labels = label_repo.find_labels_for_relationship(
            user_id=current_user.id,
            relationship_id=relationship_id
        )

        return jsonify({
            'labels': labels,
            'count': len(labels)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch labels: {str(e)}'}), 500


@labels_bp.route('/all', methods=['GET'])
@login_required
def get_all_labels():
    """
    Get all labels created by the current user

    Query Parameters:
        text: Optional filter by label text (exact match)
    """
    try:
        label_text = request.args.get('text')

        labels = label_repo.find_all_labels_by_user(
            user_id=current_user.id,
            label_text=label_text
        )

        return jsonify({
            'labels': labels,
            'count': len(labels)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch labels: {str(e)}'}), 500


@labels_bp.route('/nodes-with-label', methods=['GET'])
@login_required
def get_nodes_with_label():
    """
    Find all nodes that have a specific label

    Query Parameters:
        text: Label text to search for (required)
        node_type: Optional filter by node type (Character, Location, Item, Organization, Moment)
    """
    try:
        label_text = request.args.get('text')
        node_type = request.args.get('node_type')

        if not label_text:
            return jsonify({'error': 'text query parameter is required'}), 400

        if node_type:
            node_type = node_type.capitalize()
            valid_types = ['Character', 'Location', 'Item', 'Organization', 'Moment']
            if node_type not in valid_types:
                return jsonify({'error': f'Invalid node type. Must be one of: {", ".join(valid_types)}'}), 400

        nodes = label_repo.find_nodes_with_label(
            user_id=current_user.id,
            label_text=label_text,
            node_type=node_type
        )

        return jsonify({
            'nodes': nodes,
            'count': len(nodes)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch nodes: {str(e)}'}), 500


@labels_bp.route('/update/<label_id>', methods=['PUT'])
@login_required
def update_label(label_id):
    """
    Update a label's text or color

    Expected JSON body:
    {
        "label_text": "string" (optional),
        "color": "#hex" (optional)
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        label_text = data.get('label_text', '').strip() or None
        color = data.get('color', '').strip() or None

        if label_text is None and color is None:
            return jsonify({'error': 'At least one field (label_text or color) must be provided'}), 400

        label = label_repo.update_label(
            user_id=current_user.id,
            label_id=label_id,
            label_text=label_text,
            color=color
        )

        if not label:
            return jsonify({'error': 'Label not found'}), 404

        return jsonify({
            'message': 'Label updated successfully',
            'label': label
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to update label: {str(e)}'}), 500


@labels_bp.route('/delete/<label_id>', methods=['DELETE'])
@login_required
def delete_label(label_id):
    """
    Delete a label

    Args:
        label_id: UUID of the label
    """
    try:
        deleted = label_repo.delete_label(
            user_id=current_user.id,
            label_id=label_id
        )

        if not deleted:
            return jsonify({'error': 'Label not found'}), 404

        return jsonify({'message': 'Label deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete label: {str(e)}'}), 500
