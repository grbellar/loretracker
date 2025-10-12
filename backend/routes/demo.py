"""
Demo Data Routes - Story-agnostic demo data management

These routes allow users to populate their database with demo data from any story
and clean it up when ready to create their own content.
"""

import os
from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user
from neo4j_db import neo4j_db
from services import DemoDataService, LoreGenerationService

demo_bp = Blueprint('demo', __name__)

# Initialize services
demo_service = DemoDataService(neo4j_db)
lore_generation_service = LoreGenerationService()

# Demo data directory
DEMO_DATA_DIR = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    'demo_data'
)

# Available demo collections
DEMO_COLLECTIONS = {
    'lotr': {
        'id': 'lotr',
        'name': 'The Lord of the Rings',
        'file': 'lotr_data.json',
        'description': "J.R.R. Tolkien's epic fantasy trilogy"
    },
    'star_wars': {
        'id': 'star_wars',
        'name': 'Star Wars',
        'file': 'star_wars_data.json',
        'description': "George Lucas's epic space opera saga"
    }
}


@demo_bp.route('/populate', methods=['POST'])
@login_required
def populate_demo_data():
    """
    Populate database with demo data from a selected collection OR AI-generated data.

    Request Body (Collection):
    {
        "collection_id": "lotr" | "star_wars"
    }

    Request Body (AI-Generated):
    {
        "demo_data": {
            "story_name": "...",
            "story_description": "...",
            "characters": [...],
            "locations": [...],
            "items": [...],
            "organizations": [...],
            "moments": [...],
            "relationships": [...]
        }
    }

    Response (201):
    {
        "message": "Demo data populated successfully",
        "story_name": "The Lord of the Rings",
        "summary": {
            "characters": 3,
            "locations": 3,
            "items": 3,
            "organizations": 3,
            "moments": 10,
            "relationships": 26,
            "total_entities": 22
        }
    }
    """
    try:
        # Get request data
        data = request.get_json()

        # Check if demo data already exists
        existing = demo_service.check_demo_data_exists(current_user.id)
        if existing['exists']:
            return jsonify({
                'error': 'Demo data already exists',
                'message': 'Please clear existing demo data before loading new data',
                'existing_count': existing['total']
            }), 400

        # Check if AI-generated demo_data is provided
        if 'demo_data' in data:
            demo_data = data['demo_data']
        # Otherwise, load from collection
        elif 'collection_id' in data:
            collection_id = data['collection_id']

            # Validate collection exists
            if collection_id not in DEMO_COLLECTIONS:
                return jsonify({
                    'error': 'Invalid collection',
                    'message': f'Collection "{collection_id}" not found',
                    'available_collections': list(DEMO_COLLECTIONS.keys())
                }), 400

            # Get file path for selected collection
            collection = DEMO_COLLECTIONS[collection_id]
            demo_data_file = os.path.join(DEMO_DATA_DIR, collection['file'])

            # Load demo data from JSON file
            try:
                demo_data = demo_service.load_demo_data_from_file(demo_data_file)
            except FileNotFoundError:
                return jsonify({
                    'error': 'Demo data file not found',
                    'message': f'The {collection["name"]} data file is missing.'
                }), 500
            except Exception as e:
                return jsonify({
                    'error': 'Failed to load demo data file',
                    'message': str(e)
                }), 500
        else:
            return jsonify({
                'error': 'Missing data',
                'message': 'Please provide either collection_id or demo_data'
            }), 400

        # Populate database with demo data
        result = demo_service.populate_demo_data(current_user.id, demo_data)

        return jsonify({
            'message': 'Demo data populated successfully',
            'story_name': result['story_name'],
            'story_description': result['story_description'],
            'summary': {
                'characters': len(result['characters']),
                'locations': len(result['locations']),
                'items': len(result['items']),
                'organizations': len(result['organizations']),
                'moments': len(result['moments']),
                'relationships': len(result['relationships']),
                'total_entities': result['total_entities']
            }
        }), 201

    except Exception as e:
        return jsonify({
            'error': 'Failed to populate demo data',
            'message': str(e)
        }), 500


@demo_bp.route('/check', methods=['GET'])
@login_required
def check_demo_data():
    """
    Check if demo data exists for the current user.

    Response (200):
    {
        "exists": true,
        "total": 22,
        "breakdown": {
            "Character": 3,
            "Location": 3,
            "Item": 3,
            "Organization": 3,
            "Moment": 10
        }
    }
    """
    try:
        result = demo_service.check_demo_data_exists(current_user.id)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({
            'error': 'Failed to check demo data',
            'message': str(e)
        }), 500


@demo_bp.route('/cleanup', methods=['DELETE'])
@login_required
def cleanup_demo_data():
    """
    Delete all demo data for the current user.

    Response (200):
    {
        "message": "Demo data cleaned up successfully",
        "deleted": {
            "entities": 22,
            "relationships": 26,
            "labels": 48
        }
    }
    """
    try:
        # Check if demo data exists
        existing = demo_service.check_demo_data_exists(current_user.id)
        if not existing['exists']:
            return jsonify({
                'error': 'No demo data found',
                'message': 'There is no demo data to clean up'
            }), 404

        # Cleanup demo data
        deleted = demo_service.cleanup_demo_data(current_user.id)

        return jsonify({
            'message': 'Demo data cleaned up successfully',
            'deleted': deleted
        }), 200

    except Exception as e:
        return jsonify({
            'error': 'Failed to cleanup demo data',
            'message': str(e)
        }), 500


@demo_bp.route('/collections', methods=['GET'])
def get_collections():
    """
    Get information about all available demo collections.
    Public endpoint (no auth required).

    Response (200):
    {
        "collections": [
            {
                "id": "lotr",
                "name": "The Lord of the Rings",
                "description": "J.R.R. Tolkien's epic fantasy trilogy",
                "entity_counts": {
                    "characters": 3,
                    "locations": 3,
                    "items": 3,
                    "organizations": 3,
                    "moments": 10
                }
            },
            ...
        ]
    }
    """
    try:
        collections_info = []

        for collection_id, collection in DEMO_COLLECTIONS.items():
            demo_data_file = os.path.join(DEMO_DATA_DIR, collection['file'])

            try:
                # Load demo data file
                demo_data = demo_service.load_demo_data_from_file(demo_data_file)

                collections_info.append({
                    'id': collection_id,
                    'name': demo_data.get('story_name', collection['name']),
                    'description': demo_data.get('story_description', collection['description']),
                    'entity_counts': {
                        'characters': len(demo_data.get('characters', [])),
                        'locations': len(demo_data.get('locations', [])),
                        'items': len(demo_data.get('items', [])),
                        'organizations': len(demo_data.get('organizations', [])),
                        'moments': len(demo_data.get('moments', []))
                    }
                })
            except Exception as e:
                print(f"Failed to load collection {collection_id}: {str(e)}")
                # Add basic info even if file fails to load
                collections_info.append({
                    'id': collection_id,
                    'name': collection['name'],
                    'description': collection['description'],
                    'error': 'Failed to load collection data'
                })

        return jsonify({
            'collections': collections_info
        }), 200

    except Exception as e:
        return jsonify({
            'error': 'Failed to get collections',
            'message': str(e)
        }), 500


@demo_bp.route('/generate', methods=['POST'])
@login_required
def generate_lore():
    """
    Generate custom lore data using AI based on user's text prompt.

    Request Body:
    {
        "story_description": "A cyberpunk story about hackers in Neo Tokyo"
    }

    Response (200):
    {
        "lore_data": {
            "story_name": "Neo Tokyo Hackers",
            "story_description": "A cyberpunk thriller...",
            "characters": [...],
            "locations": [...],
            "items": [...],
            "organizations": [...],
            "moments": [...],
            "relationships": [...]
        },
        "summary": {
            "characters": 3,
            "locations": 3,
            "items": 3,
            "organizations": 3,
            "moments": 10,
            "relationships": 26
        }
    }
    """
    try:
        # Get story description from request
        data = request.get_json()
        story_description = data.get('story_description', '').strip()

        if not story_description:
            return jsonify({
                'error': 'Missing story description',
                'message': 'Please provide a story_description in the request body'
            }), 400

        if len(story_description) < 10:
            return jsonify({
                'error': 'Story description too short',
                'message': 'Please provide at least 10 characters describing your story'
            }), 400

        # Generate lore using OpenAI
        lore_data = lore_generation_service.generate_lore(story_description)

        # Build summary
        summary = {
            'characters': len(lore_data.get('characters', [])),
            'locations': len(lore_data.get('locations', [])),
            'items': len(lore_data.get('items', [])),
            'organizations': len(lore_data.get('organizations', [])),
            'moments': len(lore_data.get('moments', [])),
            'relationships': len(lore_data.get('relationships', []))
        }

        return jsonify({
            'lore_data': lore_data,
            'summary': summary
        }), 200

    except ValueError as e:
        return jsonify({
            'error': 'Validation error',
            'message': str(e)
        }), 400

    except Exception as e:
        return jsonify({
            'error': 'Failed to generate lore',
            'message': str(e)
        }), 500
