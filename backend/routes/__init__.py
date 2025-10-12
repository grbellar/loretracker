from flask import Blueprint

# Import blueprints
from .auth import auth_bp
from .health import health_bp
from .characters import characters_bp
from .moments import moments_bp
from .locations import locations_bp
from .items import items_bp
from .organizations import organizations_bp
from .relationships import relationships_bp
from .labels import labels_bp
from .demo import demo_bp

# List of all blueprints to register
blueprints = [
    (auth_bp, '/api/auth'),
    (health_bp, '/api'),
    (characters_bp, '/api/characters'),
    (moments_bp, '/api/moments'),
    (locations_bp, '/api/locations'),
    (items_bp, '/api/items'),
    (organizations_bp, '/api/organizations'),
    (relationships_bp, '/api/relationships'),
    (labels_bp, '/api/labels'),
    (demo_bp, '/api/demo')
]
