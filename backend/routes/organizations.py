from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from repositories import OrganizationRepository
from neo4j_db import neo4j_db

organizations_bp = Blueprint('organizations', __name__)

# Initialize repository
organization_repo = OrganizationRepository(neo4j_db)

@organizations_bp.route('/all', methods=['GET'])
@login_required
def get_organizations():
    """
    Get all organizations for the currently logged-in user

    Returns:
        JSON list of organizations belonging to the user
    """
    try:
        organizations = organization_repo.find_all_by_user(current_user.id)
        return jsonify({
            'organizations': organizations,
            'count': len(organizations)
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch organizations: {str(e)}'}), 500


@organizations_bp.route('/create', methods=['POST'])
@login_required
def create_organization():
    """
    Create a new organization for the currently logged-in user

    Expected JSON body:
    {
        "name": "string",
        "description": "string" (optional),
        "attributes": {
            "alignment": "string" (optional),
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
            return jsonify({'error': 'Organization name is required'}), 400

        # Validate attributes is a dict
        if attributes and not isinstance(attributes, dict):
            return jsonify({'error': 'Attributes must be a dictionary'}), 400

        organization = organization_repo.create(
            user_id=current_user.id,
            name=name,
            description=description,
            attributes=attributes
        )

        if not organization:
            return jsonify({'error': 'Failed to create organization'}), 500

        return jsonify({
            'message': 'Organization created successfully',
            'organization': organization
        }), 201

    except Exception as e:
        return jsonify({'error': f'Failed to create organization: {str(e)}'}), 500


@organizations_bp.route('/get/<organization_id>', methods=['GET'])
@login_required
def get_organization(organization_id):
    """
    Get a specific organization by ID (only if it belongs to the current user)

    Args:
        organization_id: UUID of the organization
    """
    try:
        organization = organization_repo.find_by_id(organization_id, current_user.id)

        if not organization:
            return jsonify({'error': 'Organization not found'}), 404

        return jsonify({'organization': organization}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to fetch organization: {str(e)}'}), 500


@organizations_bp.route('/update/<organization_id>', methods=['PUT', 'PATCH'])
@login_required
def update_organization(organization_id):
    """
    Update an organization (only if it belongs to the current user)

    Args:
        organization_id: UUID of the organization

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

        organization = organization_repo.update(
            organization_id=organization_id,
            user_id=current_user.id,
            name=name,
            description=description,
            attributes=attributes
        )

        if not organization:
            return jsonify({'error': 'Organization not found'}), 404

        return jsonify({
            'message': 'Organization updated successfully',
            'organization': organization
        }), 200

    except Exception as e:
        return jsonify({'error': f'Failed to update organization: {str(e)}'}), 500


@organizations_bp.route('/delete/<organization_id>', methods=['DELETE'])
@login_required
def delete_organization(organization_id):
    """
    Delete an organization (only if it belongs to the current user)

    Args:
        organization_id: UUID of the organization
    """
    try:
        deleted = organization_repo.delete(organization_id, current_user.id)

        if not deleted:
            return jsonify({'error': 'Organization not found'}), 404

        return jsonify({'message': 'Organization deleted successfully'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to delete organization: {str(e)}'}), 500
