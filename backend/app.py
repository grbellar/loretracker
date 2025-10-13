import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_login import LoginManager
from config import config_by_name
from models import db, User
from neo4j_db import neo4j_db
from routes import blueprints

def create_app(config_name=None):
    """Application factory pattern"""
    if config_name is None:
        config_name = os.environ.get('FLASK_ENV', 'development')

    app = Flask(__name__)
    app.config.from_object(config_by_name[config_name])

    # Initialize extensions
    db.init_app(app)
    neo4j_db.init_app(app)

    # Configure CORS with explicit settings
    # Support multiple frontend URLs (Render URL + custom domain)
    frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:5173')
    custom_domain = os.environ.get('CUSTOM_DOMAIN', '')  # e.g., 'https://app.loretracker.com'

    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Add production frontend URL from Render
    if frontend_url and frontend_url not in allowed_origins:
        # Render provides URLs without https://, so we need to add it
        if not frontend_url.startswith('http'):
            allowed_origins.append(f'https://{frontend_url}')
        else:
            allowed_origins.append(frontend_url)

    # Add custom domain if configured
    if custom_domain:
        if not custom_domain.startswith('http'):
            allowed_origins.append(f'https://{custom_domain}')
        else:
            allowed_origins.append(custom_domain)

    # Log allowed origins for debugging
    print(f"[CORS] Allowed origins: {allowed_origins}")

    CORS(app, resources={
        r"/api/*": {
            "origins": allowed_origins,
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True,
            "expose_headers": ["Content-Type"]
        }
    })

    # Initialize Flask-Login
    login_manager = LoginManager()
    login_manager.init_app(app)
    login_manager.login_view = 'auth.login'

    @login_manager.user_loader
    def load_user(user_id):
        return db.session.get(User, user_id)

    @login_manager.unauthorized_handler
    def unauthorized():
        return jsonify({'error': 'Unauthorized access'}), 401

    # Register blueprints
    for blueprint, url_prefix in blueprints:
        app.register_blueprint(blueprint, url_prefix=url_prefix)

    # Create database tables
    with app.app_context():
        db.create_all()

    return app

app = create_app()

if __name__ == '__main__':
    app.run(debug=True, port=5001)
