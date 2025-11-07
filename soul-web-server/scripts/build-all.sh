#!/bin/bash

# Build All Script
# Builds both frontend and backend for soul-web-server

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

info() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

step() {
    echo -e "${CYAN}[$(date +'%Y-%m-%d %H:%M:%S')] 📋 $1${NC}"
}

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(dirname "$SCRIPT_DIR")"

# Parse arguments
BUILD_MODE="release"
RUN_TESTS=false
SKIP_FRONTEND=false
SKIP_BACKEND=false
VERBOSE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --dev|--debug)
            BUILD_MODE="debug"
            shift
            ;;
        --release)
            BUILD_MODE="release"
            shift
            ;;
        --test)
            RUN_TESTS=true
            shift
            ;;
        --skip-frontend)
            SKIP_FRONTEND=true
            shift
            ;;
        --skip-backend)
            SKIP_BACKEND=true
            shift
            ;;
        --verbose|-v)
            VERBOSE=true
            shift
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --dev, --debug      Build in debug mode"
            echo "  --release           Build in release mode (default)"
            echo "  --test              Run tests before building"
            echo "  --skip-frontend     Skip frontend build"
            echo "  --skip-backend      Skip backend build"
            echo "  --verbose, -v       Enable verbose output"
            echo "  --help, -h          Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0                        # Build everything in release mode"
            echo "  $0 --dev                  # Build everything in debug mode"
            echo "  $0 --release --test       # Build with tests"
            echo "  $0 --skip-backend         # Build frontend only"
            exit 0
            ;;
        *)
            error "Unknown option: $1. Use --help for usage information."
            ;;
    esac
done

# Build frontend
build_frontend() {
    if [ "$SKIP_FRONTEND" = true ]; then
        log "Skipping frontend build"
        return
    fi
    
    step "Building frontend..."
    
    local frontend_args=""
    if [ "$VERBOSE" = true ]; then
        frontend_args="$frontend_args --verbose"
    fi
    
    if bash "$SCRIPT_DIR/build-frontend.sh" $frontend_args; then
        log "✓ Frontend build completed"
    else
        error "Frontend build failed"
    fi
}

# Build backend
build_backend() {
    if [ "$SKIP_BACKEND" = true ]; then
        log "Skipping backend build"
        return
    fi
    
    step "Building backend..."
    
    local backend_args="--$BUILD_MODE"
    if [ "$RUN_TESTS" = true ]; then
        backend_args="$backend_args --test"
    fi
    if [ "$VERBOSE" = true ]; then
        backend_args="$backend_args --verbose"
    fi
    
    if bash "$SCRIPT_DIR/build-backend.sh" $backend_args; then
        log "✓ Backend build completed"
    else
        error "Backend build failed"
    fi
}

# Display summary
show_summary() {
    echo ""
    echo "════════════════════════════════════════════════════════════════"
    log "🎉 Complete build finished successfully!"
    echo "════════════════════════════════════════════════════════════════"
    echo ""
    
    if [ "$SKIP_FRONTEND" = false ]; then
        info "Frontend artifacts:"
        echo "  • Static files: $SERVER_DIR/static/"
        echo ""
    fi
    
    if [ "$SKIP_BACKEND" = false ]; then
        info "Backend artifacts:"
        echo "  • Binary: $SERVER_DIR/target/$BUILD_MODE/soul-web-server"
        echo ""
    fi
    
    info "To run the server:"
    if [ "$BUILD_MODE" = "release" ]; then
        echo "  cd $SERVER_DIR"
        echo "  ./target/release/soul-web-server"
        echo ""
        echo "  # or"
        echo "  cargo run --release"
    else
        echo "  cd $SERVER_DIR"
        echo "  ./target/debug/soul-web-server"
        echo ""
        echo "  # or"
        echo "  cargo run"
    fi
    
    echo ""
    info "Access the web interface:"
    echo "  • WASM Mode:    http://localhost:8080/"
    echo "  • Backend Mode: http://localhost:8080/full-soul"
    echo ""
    info "For configuration options:"
    echo "  ./target/$BUILD_MODE/soul-web-server --help"
    echo ""
}

# Main execution
main() {
    local start_time=$(date +%s)
    
    echo "════════════════════════════════════════════════════════════════"
    echo "  Soul Web Server - Complete Build"
    echo "════════════════════════════════════════════════════════════════"
    echo ""
    info "Build mode: $BUILD_MODE"
    info "Run tests: $RUN_TESTS"
    echo ""
    
    build_frontend
    build_backend
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    show_summary
    
    info "Total build time: ${duration}s"
}

# Run main function
main
