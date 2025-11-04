#!/bin/bash

# Docker build test with timeout and progress monitoring
set -e

echo "🐳 Running Docker build test..."

# Check Docker availability
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not available"
    exit 1
fi

if ! docker info &> /dev/null; then
    echo "❌ Docker daemon not running"
    exit 1
fi

# Start Docker build in background
echo "Starting Docker build..."
docker build -t soul-collector-test . > /tmp/docker-build.log 2>&1 &
BUILD_PID=$!

# Monitor build progress
TIMEOUT=600  # 10 minutes
ELAPSED=0
INTERVAL=30

while [ $ELAPSED -lt $TIMEOUT ]; do
    if ! kill -0 $BUILD_PID 2>/dev/null; then
        # Build finished
        wait $BUILD_PID
        BUILD_EXIT_CODE=$?
        
        if [ $BUILD_EXIT_CODE -eq 0 ]; then
            echo "✅ Docker build completed successfully!"
            
            # Test the image
            echo "Testing built image..."
            if docker run --rm soul-collector-test --version; then
                echo "✅ Docker image runs successfully"
                docker rmi soul-collector-test 2>/dev/null || true
                exit 0
            else
                echo "❌ Docker image failed to run"
                exit 1
            fi
        else
            echo "❌ Docker build failed"
            echo "Last 30 lines of build log:"
            tail -30 /tmp/docker-build.log
            exit 1
        fi
    fi
    
    sleep $INTERVAL
    ELAPSED=$((ELAPSED + INTERVAL))
    echo "  ... build in progress (${ELAPSED}s elapsed)"
    
    # Show last few lines of log for progress
    if [ -f /tmp/docker-build.log ]; then
        echo "  Latest: $(tail -1 /tmp/docker-build.log | cut -c1-80)..."
    fi
done

# Timeout reached
echo "⏰ Docker build timed out after ${TIMEOUT}s"
kill $BUILD_PID 2>/dev/null || true
echo "Build log (last 50 lines):"
tail -50 /tmp/docker-build.log
exit 1