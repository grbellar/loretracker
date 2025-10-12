from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from repositories import LocationRepository
from neo4j_db import neo4j_db

locations_bp = Blueprint('locations', __name__)

# Initialize repository
location_repo = LocationRepository(neo4j_db)

@locations_bp.route('/all', methods=['GET'])
@login_required
def get_locations():
    """
    Get all locations for the currently logged-in user

    Returns:
        JSON list of locations belonging to the user
    """
    try:
        locations = location_repo.find_all_by_user(current_user.id)
        return jsonify({
            'locations': locations,
            'count': len(locations)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch locations: {str(e)}'}), 500


@locations_bp.route('/create', methods=['POST'])
@login_required
def create_location():
    """
    Create a new location for the currently logged-in user

    Expected JSON body:
    {
        "name": "string",
        "description": "string" (optional),
        "attributes": {
            "population": "number" (optional),
            "climate": "string" (optional),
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
            return jsonify({'error': 'Location name is required'}), 400

        # Validate attributes is a dict
        if attributes and not isinstance(attributes, dict):
            return jsonify({'error': 'Attributes must be a dictionary'}), 400

        location = location_repo.create(
            user_id=current_user.id,
            name=name,
            description=description,
            attributes=attributes
        )

        if not location:
            return jsonify({'error': 'Failed to create location'}), 500

        return jsonify({
            'message': 'Location created successfully',
            'location': location
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create location: {str(e)}'}), 500


@locations_bp.route('/get/<location_id>', methods=['GET'])
@login_required
def get_location(location_id):
    """
    Get a specific location by ID (only if it belongs to the current user)

    Args:
        location_id: UUID of the location
    """
    try:
        location = location_repo.find_by_id(location_id, current_user.id)

        if not location:
            return jsonify({'error': 'Location not found'}), 404

        return jsonify({'location': location}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch location: {str(e)}'}), 500


@locations_bp.route('/update/<location_id>', methods=['PUT', 'PATCH'])
@login_required
def update_location(location_id):
    """
    Update a location (only if it belongs to the current user)

    Args:
        location_id: UUID of the location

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

        location = location_repo.update(
            location_id=location_id,
            user_id=current_user.id,
            name=name,
            description=description,
            attributes=attributes
        )

        if not location:
            return jsonify({'error': 'Location not found'}), 404

        return jsonify({
            'message': 'Location updated successfully',
            'location': location
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to update location: {str(e)}'}), 500


@locations_bp.route('/delete/<location_id>', methods=['DELETE'])
@login_required
def delete_location(location_id):
    """
    Delete a location (only if it belongs to the current user)

    Args:
        location_id: UUID of the location
    """
    try:
        deleted = location_repo.delete(location_id, current_user.id)

        if not deleted:
            return jsonify({'error': 'Location not found'}), 404

        return jsonify({'message': 'Location deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete location: {str(e)}'}), 500
