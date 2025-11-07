#!/bin/bash

# Build Backend Server Script
# Builds the soul-web-server Rust backend with optimizations

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(dirname "$SCRIPT_DIR")"

# Parse arguments
BUILD_MODE="release"
RUN_TESTS=false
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
        --verbose|-v)
            VERBOSE=true
            shift
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --dev, --debug    Build in debug mode (faster, larger binary)"
            echo "  --release         Build in release mode (slower, optimized binary)"
            echo "  --test            Run tests before building"
            echo "  --verbose, -v     Enable verbose output"
            echo "  --help, -h        Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0                    # Build in release mode"
            echo "  $0 --dev              # Build in debug mode"
            echo "  $0 --release --test   # Build release with tests"
            exit 0
            ;;
        *)
            error "Unknown option: $1. Use --help for usage information."
            ;;
    esac
done

# Validate environment
validate_environment() {
    log "Validating build environment..."
    
    # Check for Rust
    if ! command -v cargo &> /dev/null; then
        error "Cargo not found. Please install Rust: https://rustup.rs/"
    fi
    
    # Check for required dependencies
    if ! command -v rustc &> /dev/null; then
        error "rustc not found. Please install Rust toolchain."
    fi
    
    # Display versions
    info "Rust version: $(rustc --version)"
    info "Cargo version: $(cargo --version)"
    
    log "✓ Environment validation passed"
}

# Run tests
run_tests() {
    log "Running tests..."
    
    cd "$SERVER_DIR"
    
    if [ "$VERBOSE" = true ]; then
        cargo test --verbose
    else
        cargo test
    fi
    
    if [ $? -eq 0 ]; then
        log "✓ All tests passed"
    else
        error "Tests failed"
    fi
}

# Build backend
build_backend() {
    log "Building backend server in $BUILD_MODE mode..."
    
    cd "$SERVER_DIR"
    
    # Build command
    local build_cmd="cargo build"
    
    if [ "$BUILD_MODE" = "release" ]; then
        build_cmd="$build_cmd --release"
    fi
    
    if [ "$VERBOSE" = true ]; then
        build_cmd="$build_cmd --verbose"
    fi
    
    # Execute build
    info "Running: $build_cmd"
    
    if $build_cmd; then
        log "✓ Backend build completed"
    else
        error "Backend build failed"
    fi
    
    # Get binary path and size
    local binary_path
    if [ "$BUILD_MODE" = "release" ]; then
        binary_path="$SERVER_DIR/target/release/soul-web-server"
    else
        binary_path="$SERVER_DIR/target/debug/soul-web-server"
    fi
    
    if [ -f "$binary_path" ]; then
        local binary_size=$(stat -f%z "$binary_path" 2>/dev/null || stat -c%s "$binary_path" 2>/dev/null)
        local binary_size_mb=$(echo "scale=2; $binary_size / 1024 / 1024" | bc)
        info "Binary location: $binary_path"
        info "Binary size: ${binary_size_mb} MB"
    else
        error "Binary not found at expected location: $binary_path"
    fi
}

# Display usage instructions
show_usage() {
    log "Build completed successfully!"
    echo ""
    info "To run the server:"
    
    if [ "$BUILD_MODE" = "release" ]; then
        echo "  ./target/release/soul-web-server"
        echo "  # or"
        echo "  cargo run --release"
    else
        echo "  ./target/debug/soul-web-server"
        echo "  # or"
        echo "  cargo run"
    fi
    
    echo ""
    info "With custom configuration:"
    echo "  ./target/$BUILD_MODE/soul-web-server --port 3000 --interval 500"
    echo ""
    info "For more options:"
    echo "  ./target/$BUILD_MODE/soul-web-server --help"
}

# Main execution
main() {
    log "Starting backend build process..."
    
    validate_environment
    
    if [ "$RUN_TESTS" = true ]; then
        run_tests
    fi
    
    build_backend
    show_usage
    
    log "🎉 Backend build process completed!"
}

# Run main function
main
