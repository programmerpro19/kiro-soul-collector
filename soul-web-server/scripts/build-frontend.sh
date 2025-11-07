#!/bin/bash

# Build Frontend Script
# Builds the React frontend and copies it to the server's static directory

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
ROOT_DIR="$(dirname "$SERVER_DIR")"
WEB_DIR="$ROOT_DIR/soul-collector-web"
STATIC_DIR="$SERVER_DIR/static"

# Parse arguments
SKIP_INSTALL=false
SKIP_COPY=false
VERBOSE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-install)
            SKIP_INSTALL=true
            shift
            ;;
        --skip-copy)
            SKIP_COPY=true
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
            echo "  --skip-install    Skip npm install step"
            echo "  --skip-copy       Skip copying to server static directory"
            echo "  --verbose, -v     Enable verbose output"
            echo "  --help, -h        Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0                      # Full build and copy"
            echo "  $0 --skip-install       # Build without reinstalling deps"
            echo "  $0 --skip-copy          # Build but don't copy to server"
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
    
    # Check for Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js not found. Please install Node.js 18.17.0 or later."
    fi
    
    # Check for npm
    if ! command -v npm &> /dev/null; then
        error "npm not found. Please install npm."
    fi
    
    # Check if web directory exists
    if [ ! -d "$WEB_DIR" ]; then
        error "Web directory not found: $WEB_DIR"
    fi
    
    # Display versions
    info "Node.js version: $(node --version)"
    info "npm version: $(npm --version)"
    
    log "✓ Environment validation passed"
}

# Install dependencies
install_dependencies() {
    if [ "$SKIP_INSTALL" = true ]; then
        log "Skipping dependency installation"
        return
    fi
    
    log "Installing dependencies..."
    
    cd "$WEB_DIR"
    
    # Check if node_modules exists
    if [ ! -d "node_modules" ]; then
        info "Installing root dependencies..."
        npm install
    else
        info "Root dependencies already installed"
    fi
    
    # Install all workspace dependencies
    info "Installing workspace dependencies..."
    npm run install:all
    
    log "✓ Dependencies installed"
}

# Build WASM module
build_wasm() {
    log "Building WASM module..."
    
    cd "$ROOT_DIR/soul-core-cli"
    
    # Check if wasm-pack is available
    if ! command -v wasm-pack &> /dev/null; then
        error "wasm-pack not found. Install it: curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh"
    fi
    
    # Build WASM
    info "Compiling Rust to WASM..."
    if [ "$VERBOSE" = true ]; then
        wasm-pack build --target web --out-dir pkg --features wasm --release
    else
        wasm-pack build --target web --out-dir pkg --features wasm --release > /dev/null 2>&1
    fi
    
    # Verify WASM files
    if [ ! -f "pkg/soul_core.js" ] || [ ! -f "pkg/soul_core_bg.wasm" ]; then
        error "WASM build did not produce expected files"
    fi
    
    local wasm_size=$(stat -f%z "pkg/soul_core_bg.wasm" 2>/dev/null || stat -c%s "pkg/soul_core_bg.wasm" 2>/dev/null)
    local wasm_size_kb=$(echo "scale=2; $wasm_size / 1024" | bc)
    info "WASM module size: ${wasm_size_kb} KB"
    
    log "✓ WASM module built"
}

# Build React UI
build_ui() {
    log "Building React UI..."
    
    cd "$WEB_DIR"
    
    # Run build script
    info "Running build script..."
    if [ "$VERBOSE" = true ]; then
        npm run build
    else
        npm run build > /dev/null 2>&1
    fi
    
    # Verify build output
    if [ ! -d "ui/dist" ]; then
        error "UI build did not produce dist directory"
    fi
    
    if [ ! -f "ui/dist/index.html" ]; then
        error "UI build did not produce index.html"
    fi
    
    local ui_files=$(find ui/dist -type f | wc -l)
    local ui_size=$(du -sh ui/dist | cut -f1)
    info "UI build: $ui_files files, $ui_size total"
    
    log "✓ React UI built"
}

# Copy to server static directory
copy_to_server() {
    if [ "$SKIP_COPY" = true ]; then
        log "Skipping copy to server"
        return
    fi
    
    log "Copying frontend to server static directory..."
    
    # Clean static directory
    if [ -d "$STATIC_DIR" ]; then
        info "Cleaning existing static directory..."
        rm -rf "$STATIC_DIR"/*
    else
        mkdir -p "$STATIC_DIR"
    fi
    
    # Copy UI build
    info "Copying UI files..."
    cp -r "$WEB_DIR/ui/dist/"* "$STATIC_DIR/"
    
    # Copy WASM files
    info "Copying WASM files..."
    mkdir -p "$STATIC_DIR/wasm"
    cp "$ROOT_DIR/soul-core-cli/pkg/soul_core.js" "$STATIC_DIR/wasm/"
    cp "$ROOT_DIR/soul-core-cli/pkg/soul_core_bg.wasm" "$STATIC_DIR/wasm/"
    cp "$ROOT_DIR/soul-core-cli/pkg/soul_core.d.ts" "$STATIC_DIR/wasm/"
    cp "$ROOT_DIR/soul-core-cli/pkg/soul_core_bg.wasm.d.ts" "$STATIC_DIR/wasm/"
    cp "$ROOT_DIR/soul-core-cli/pkg/package.json" "$STATIC_DIR/wasm/"
    
    # Copy additional files if they exist
    if [ -f "$ROOT_DIR/soul-core-cli/pkg/LICENSE" ]; then
        cp "$ROOT_DIR/soul-core-cli/pkg/LICENSE" "$STATIC_DIR/wasm/"
    fi
    
    if [ -f "$ROOT_DIR/soul-core-cli/pkg/README.md" ]; then
        cp "$ROOT_DIR/soul-core-cli/pkg/README.md" "$STATIC_DIR/wasm/"
    fi
    
    # Create deployment info
    cat > "$STATIC_DIR/deployment-info.json" << EOF
{
  "build_timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "version": "0.1.0",
  "components": {
    "wasm_core": "soul-core-cli",
    "ui_framework": "React + Vite",
    "backend": "soul-web-server"
  },
  "deployment_ready": true
}
EOF
    
    # Verify copy
    local static_files=$(find "$STATIC_DIR" -type f | wc -l)
    local static_size=$(du -sh "$STATIC_DIR" | cut -f1)
    info "Static directory: $static_files files, $static_size total"
    
    log "✓ Frontend copied to server"
}

# Display summary
show_summary() {
    log "Build completed successfully!"
    echo ""
    info "Build artifacts:"
    echo "  • WASM module: $ROOT_DIR/soul-core-cli/pkg/"
    echo "  • UI build: $WEB_DIR/ui/dist/"
    
    if [ "$SKIP_COPY" = false ]; then
        echo "  • Server static: $STATIC_DIR/"
        echo ""
        info "The frontend is ready to be served by the backend server."
        echo "  Start the server with: cd $SERVER_DIR && cargo run --release"
    else
        echo ""
        info "To copy to server, run:"
        echo "  $0 --skip-install"
    fi
}

# Main execution
main() {
    log "Starting frontend build process..."
    
    validate_environment
    install_dependencies
    build_wasm
    build_ui
    copy_to_server
    show_summary
    
    log "🎉 Frontend build process completed!"
}

# Run main function
main
