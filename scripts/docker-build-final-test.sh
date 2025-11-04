#!/bin/bash

# Final Docker build test - focus on build success
set -e

echo "🐳 Running final Docker build test..."

if ! command -v docker &> /dev/null; then
    echo "❌ Docker not available"
    exit 1
fi

if ! docker info &> /dev/null; then
    echo "❌ Docker daemon not running"
    exit 1
fi

echo "Building Docker image..."
if docker build -t soul-collector-test . > /tmp/docker-final-test.log 2>&1; then
    echo "✅ Docker build completed successfully!"
    
    # Check if the image was created
    if docker images soul-collector-test | grep -q soul-collector-test; then
        echo "✅ Docker image created successfully"
        
        # Try to inspect the image
        echo "Image details:"
        docker inspect soul-collector-test --format='{{.Config.Cmd}}' || true
        
        # Clean up
        docker rmi soul-collector-test 2>/dev/null || true
        
        echo "🎉 Docker build test PASSED"
        exit 0
    else
        echo "❌ Docker image was not created"
        exit 1
    fi
else
    echo "❌ Docker build failed"
    echo "Last 20 lines of build log:"
    tail -20 /tmp/docker-final-test.log
    exit 1
fi