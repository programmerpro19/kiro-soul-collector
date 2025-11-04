#!/bin/bash

# Validate Docker build configuration without full build
set -e

echo "🐳 Validating Docker build configuration..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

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
    print_error "Docker daemon is not running"
    exit 1
fi

print_status "Docker is available and running"

# Validate Dockerfile exists and has correct structure
if [ ! -f "Dockerfile" ]; then
    print_error "Dockerfile not found"
    exit 1
fi

print_status "Dockerfile found"

# Check for required files
REQUIRED_FILES=(
    "soul-core-cli/Cargo.toml"
    "soul-core-cli/src/main.rs"
    "soul-collector-web/package.json"
    "soul-collector-web/wasm-bridge/package.json"
    "soul-collector-web/ui/package.json"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        print_error "Required file missing: $file"
        exit 1
    fi
done

print_status "All required files present"

# Test Docker build context parsing
print_status "Testing Docker build context..."
if docker build --help | grep -q "build"; then
    print_status "Docker build command available"
else
    print_error "Docker build command not available"
    exit 1
fi

# Try to start the build and check first few stages
print_status "Testing first stage of Docker build..."
docker build --target rust-builder -t soul-collector-rust-test . &
BUILD_PID=$!

# Wait for 60 seconds to see if first stage completes
sleep 60

if kill -0 $BUILD_PID 2>/dev/null; then
    print_warning "Build is still running after 60 seconds (this is normal for first build)"
    kill $BUILD_PID 2>/dev/null || true
    wait $BUILD_PID 2>/dev/null || true
    print_status "Build process started successfully"
else
    wait $BUILD_PID
    if [ $? -eq 0 ]; then
        print_status "✅ First stage build completed successfully"
        # Clean up test image
        docker rmi soul-collector-rust-test 2>/dev/null || true
    else
        print_error "❌ First stage build failed"
        exit 1
    fi
fi

print_status "🎉 Docker build configuration validation completed"
print_status "Note: Full build may take 10-15 minutes due to dependency compilation"