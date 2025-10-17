#!/bin/bash
set -e  # Exit on any error

echo "🚀 Setting up Loretracker workspace..."

# Determine the repository root (parent of .conductor directory)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="${CONDUCTOR_ROOT_PATH:-$(cd "$SCRIPT_DIR/../.." && pwd)}"

# Check for required tools
echo "Checking for required tools..."
if ! command -v python3 &> /dev/null; then
    echo "❌ Error: python3 is not installed. Please install Python 3 first."
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ Error: npm is not installed. Please install Node.js and npm first."
    exit 1
fi

# Setup backend
echo "📦 Setting up Python backend..."
cd backend

# Create virtual environment if it doesn't exist
if [ ! -d ".venv" ]; then
    python3 -m venv .venv
fi

# Activate virtual environment and install dependencies
source .venv/bin/activate
pip install -q -r requirements.txt

# Copy .env file from root
if [ -f "$REPO_ROOT/backend/.env" ]; then
    echo "📋 Copying .env file from $REPO_ROOT/backend/.env..."
    cp "$REPO_ROOT/backend/.env" .env
else
    echo "⚠️  Warning: No .env file found at $REPO_ROOT/backend/.env"
    echo "   Please create one based on .env.example"
    if [ ! -f ".env" ]; then
        echo "❌ Error: No .env file in workspace. Backend requires environment variables."
        echo "   Copy .env.example to .env and configure your settings."
        exit 1
    fi
fi

cd ..

# Setup frontend
echo "📦 Setting up React frontend..."
cd frontend
npm install

cd ..

echo "✅ Workspace setup complete!"
echo ""
echo "Next steps:"
echo "  1. Ensure your .env file has valid database credentials"
echo "  2. Make sure PostgreSQL and Neo4j are running"
echo "  3. Click 'Run' to start both backend and frontend servers"
