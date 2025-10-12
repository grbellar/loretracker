from flask import Blueprint

# Import blueprints
from .auth import auth_bp
from .health import health_bp
from .characters import characters_bp
from .moments import moments_bp

# List of all blueprints to register
blueprints = [
    (auth_bp, '/api/auth'),
    (health_bp, '/api'),
    (characters_bp, '/api/characters'),
    (moments_bp, '/api/moments')
]
