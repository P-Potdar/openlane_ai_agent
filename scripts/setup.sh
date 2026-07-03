#!/bin/bash
# Setup script for OpenLane AI Agent development

set -e

echo "Setting up OpenLane AI Agent development environment..."

# Check Python version
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "✓ Python $python_version detected"

# Create virtual environment
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Upgrade pip
echo "Upgrading pip..."
pip install --upgrade pip setuptools wheel

# Install dependencies
echo "Installing dependencies..."
pip install -r requirements.txt

# Install dev dependencies
echo "Installing development dependencies..."
pip install -e ".[dev]"

# Check Docker
echo "Checking Docker installation..."
if command -v docker &> /dev/null; then
    docker_version=$(docker --version)
    echo "✓ $docker_version detected"
else
    echo "⚠ Docker not found. Please install Docker to run OpenLane flow."
fi

# Pull OpenLane image
echo "Pulling OpenLane Docker image..."
docker pull efabless/openlane2:latest || true

# Setup environment file
if [ ! -f ".env" ]; then
    echo "Creating .env file..."
    cp .env.example .env
    echo "⚠ Please update .env with your OpenAI API key"
fi

# Run tests
echo ""
echo "Running tests..."
pytest tests/ -v --tb=short || true

echo ""
echo "✓ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env with your OPENAI_API_KEY"
echo "2. Activate environment: source venv/bin/activate"
echo "3. Run example: python -m src.cli --design '8-bit counter' --output ./test_design"
