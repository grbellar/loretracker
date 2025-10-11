from flask import Blueprint, jsonify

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
