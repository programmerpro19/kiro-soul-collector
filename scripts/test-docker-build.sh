#!/bin/bash

# Test Docker build without actually building
# This script validates the Dockerfile and build context

set -e

echo "🐳 Testing Docker build configuration..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

# Check if Docker is available
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed"
    exit 1
fi

# Check if Docker daemon is running
if ! docker info &> /dev/null; then
    print_warning "Docker daemon is not running, will validate Dockerfile syntax only"
    DOCKER_AVAILABLE=false
else
    print_status "Docker daemon is running"
    DOCKER_AVAILABLE=true
fi

# Validate Dockerfile syntax
print_status "Validating Dockerfile syntax..."
if docker build --dry-run . &> /dev/null; then
    print_status "✅ Dockerfile syntax is valid"
else
    print_error "❌ Dockerfile syntax validation failed"
    exit 1
fi

# Check required files exist
print_status "Checking required files for Docker build..."

REQUIRED_FILES=(
    "Dockerfile"
    ".dockerignore"
    "soul-core-cli/Cargo.toml"
    "soul-core-cli/Cargo.lock"
    "soul-core-cli/src/main.rs"
    "soul-collector-web/package.json"
    "soul-collector-web/wasm-bridge/package.json"
    "soul-collector-web/ui/package.json"
)

MISSING_FILES=()

for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        MISSING_FILES+=("$file")
    fi
done

if [ ${#MISSING_FILES[@]} -eq 0 ]; then
    print_status "✅ All required files are present"
else
    print_error "❌ Missing required files:"
    for file in "${MISSING_FILES[@]}"; do
        echo "  - $file"
    done
    exit 1
fi

# Check build context size
print_status "Checking Docker build context size..."
BUILD_CONTEXT_SIZE=$(du -sh . | cut -f1)
print_status "Build context size: $BUILD_CONTEXT_SIZE"

# Estimate build context files (excluding .dockerignore patterns)
CONTEXT_FILES=$(find . -type f | grep -v -E '\.(git|DS_Store|log)$' | grep -v target/ | grep -v node_modules/ | grep -v dist/ | wc -l)
print_status "Estimated files in build context: $CONTEXT_FILES"

if [ "$DOCKER_AVAILABLE" = true ]; then
    print_status "Attempting Docker build..."
    
    # Try to build with a timeout
    timeout 300 docker build -t soul-collector-test . || {
        EXIT_CODE=$?
        if [ $EXIT_CODE -eq 124 ]; then
            print_warning "Docker build timed out after 5 minutes"
            print_status "This might be due to slow network or large dependencies"
        else
            print_error "Docker build failed with exit code $EXIT_CODE"
            
            # Show last few lines of build output for debugging
            print_status "Checking build logs..."
            docker build -t soul-collector-test . 2>&1 | tail -20
        fi
        exit $EXIT_CODE
    }
    
    print_status "✅ Docker build completed successfully"
    
    # Test the built image
    print_status "Testing built Docker image..."
    if docker run --rm soul-collector-test --version &> /dev/null; then
        print_status "✅ Docker image runs successfully"
    else
        print_error "❌ Docker image failed to run"
        exit 1
    fi
    
    # Clean up test image
    docker rmi soul-collector-test &> /dev/null || true
    
else
    print_status "✅ Dockerfile validation completed (Docker daemon not available for full build test)"
fi

print_status "🎉 Docker build configuration test completed successfully"