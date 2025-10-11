from flask import Blueprint

# Import blueprints
from .auth import auth_bp
from .health import health_bp
from .graph import graph_bp

# List of all blueprints to register
blueprints = [
    (auth_bp, '/api/auth'),
    (health_bp, '/api'),
    (graph_bp, '/api/graph')
]
