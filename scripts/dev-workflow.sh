#!/bin/bash

# Soul Collector - Enhanced Development Workflow Script
# Provides coordinated build pipeline with hot reload and error handling

set -e  # Exit on any error

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
WASM_WATCH_INTERVAL=2  # seconds
MAX_RETRIES=3
RETRY_DELAY=1

# Function to print status
print_status() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ $1${NC}"
    else
        echo -e "${RED}❌ $1${NC}"
        return 1
    fi
}

print_info() {
    echo -e "${BLUE}🔍 $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}💥 $1${NC}"
}

# Function to build WASM with retry logic
build_wasm() {
    local mode=$1
    local retries=0
    
    while [ $retries -lt $MAX_RETRIES ]; do
        print_info "Building WASM module (attempt $((retries + 1))/$MAX_RETRIES)..."
        
        cd soul-core-cli
        
        if [ "$mode" = "dev" ]; then
            if wasm-pack build --dev --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm 2>/dev/null; then
                cd ..
                print_status "WASM development build"
                return 0
            fi
        else
            if wasm-pack build --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm 2>/dev/null; then
                cd ..
                print_status "WASM production build"
                return 0
            fi
        fi
        
        cd ..
        retries=$((retries + 1))
        
        if [ $retries -lt $MAX_RETRIES ]; then
            print_warning "WASM build failed, retrying in ${RETRY_DELAY}s..."
            sleep $RETRY_DELAY
        fi
    done
    
    print_error "WASM build failed after $MAX_RETRIES attempts"
    return 1
}

# Function to validate WASM build
validate_wasm() {
    local expected_files=(
        "soul-collector-web/wasm-bridge/pkg/soul_core.js"
        "soul-collector-web/wasm-bridge/pkg/soul_core_bg.wasm"
        "soul-collector-web/wasm-bridge/pkg/soul_core.d.ts"
        "soul-collector-web/wasm-bridge/pkg/package.json"
    )
    
    for file in "${expected_files[@]}"; do
        if [ ! -f "$file" ]; then
            print_error "Missing WASM file: $file"
            return 1
        fi
    done
    
    print_status "WASM validation"
    return 0
}

# Function to check if WASM needs rebuild
wasm_needs_rebuild() {
    local wasm_pkg="soul-collector-web/wasm-bridge/pkg/soul_core_bg.wasm"
    local rust_src_dir="soul-core-cli/src"
    local cargo_toml="soul-core-cli/Cargo.toml"
    
    # If WASM package doesn't exist, rebuild needed
    if [ ! -f "$wasm_pkg" ]; then
        return 0
    fi
    
    # Check if any Rust source files are newer than WASM package
    if [ "$cargo_toml" -nt "$wasm_pkg" ]; then
        return 0
    fi
    
    if find "$rust_src_dir" -name "*.rs" -newer "$wasm_pkg" | grep -q .; then
        return 0
    fi
    
    return 1
}

# Function to start development servers with coordination
start_dev_servers() {
    print_info "Starting coordinated development servers..."
    
    # Ensure dependencies are installed
    cd soul-collector-web
    if [ ! -d "node_modules" ] || [ ! -d "wasm-bridge/node_modules" ] || [ ! -d "ui/node_modules" ]; then
        print_info "Installing dependencies..."
        npm run install:all
        print_status "Dependencies installation"
    fi
    cd ..
    
    # Build WASM first
    if ! build_wasm "dev"; then
        print_error "Failed to build WASM module"
        exit 1
    fi
    
    if ! validate_wasm; then
        print_error "WASM validation failed"
        exit 1
    fi
    
    # Start development servers
    cd soul-collector-web
    print_info "Starting development servers with hot reload..."
    
    # Use concurrently to run bridge and UI development servers
    npx concurrently \
        --names "BRIDGE,UI" \
        --prefix-colors "cyan,magenta" \
        "npm run dev:bridge" \
        "npm run dev:ui"
}

# Function to watch for WASM changes and rebuild
watch_wasm() {
    print_info "Starting WASM file watcher..."
    
    local last_check=$(date +%s)
    
    while true; do
        if wasm_needs_rebuild; then
            print_info "Rust source changes detected, rebuilding WASM..."
            
            if build_wasm "dev"; then
                if validate_wasm; then
                    print_status "WASM hot reload completed"
                    
                    # Trigger browser refresh by touching a file that Vite watches
                    touch soul-collector-web/wasm-bridge/src/index.ts
                else
                    print_error "WASM validation failed after rebuild"
                fi
            else
                print_error "WASM rebuild failed"
            fi
        fi
        
        sleep $WASM_WATCH_INTERVAL
    done
}

# Function to run full development workflow
dev_full() {
    echo "🔮 SOUL COLLECTOR - Enhanced Development Workflow"
    echo "════════════════════════════════════════════════════════════════"
    
    # Check prerequisites
    print_info "Checking prerequisites..."
    command -v cargo >/dev/null 2>&1 || { print_error "Rust/Cargo not found. Please install Rust."; exit 1; }
    command -v node >/dev/null 2>&1 || { print_error "Node.js not found. Please install Node.js 18.17.0+."; exit 1; }
    command -v npm >/dev/null 2>&1 || { print_error "npm not found. Please install npm."; exit 1; }
    command -v wasm-pack >/dev/null 2>&1 || { print_error "wasm-pack not found. Please install wasm-pack."; exit 1; }
    print_status "Prerequisites check"
    
    # Start development with hot reload
    if [ "$1" = "--watch-wasm" ]; then
        print_info "Starting development with WASM hot reload..."
        
        # Start WASM watcher in background
        watch_wasm &
        WASM_WATCHER_PID=$!
        
        # Cleanup function
        cleanup() {
            print_info "Shutting down development servers..."
            kill $WASM_WATCHER_PID 2>/dev/null || true
            exit 0
        }
        
        # Set up signal handlers
        trap cleanup SIGINT SIGTERM
        
        # Start development servers
        start_dev_servers
    else
        # Standard development without WASM watching
        start_dev_servers
    fi
}

# Function to run quick development setup
dev_quick() {
    print_info "Quick development setup (no WASM rebuild)..."
    
    cd soul-collector-web
    
    # Check if WASM exists
    if [ ! -f "wasm-bridge/pkg/soul_core_bg.wasm" ]; then
        print_warning "WASM package not found, building..."
        cd ..
        build_wasm "dev"
        validate_wasm
        cd soul-collector-web
    fi
    
    # Start servers directly
    npx concurrently \
        --names "BRIDGE,UI" \
        --prefix-colors "cyan,magenta" \
        "npm run dev:bridge" \
        "npm run dev:ui"
}

# Function to build for production with validation
build_production() {
    echo "🔮 SOUL COLLECTOR - Production Build"
    echo "════════════════════════════════════════════════════════════════"
    
    print_info "Building for production..."
    
    # Clean previous builds
    print_info "Cleaning previous builds..."
    cd soul-collector-web
    npm run clean
    cd ..
    
    # Build WASM for production
    if ! build_wasm "production"; then
        print_error "Production WASM build failed"
        exit 1
    fi
    
    if ! validate_wasm; then
        print_error "WASM validation failed"
        exit 1
    fi
    
    # Build web components
    cd soul-collector-web
    print_info "Installing dependencies..."
    npm run install:all
    print_status "Dependencies installation"
    
    print_info "Building web components..."
    npm run build
    print_status "Web components build"
    
    cd ..
    
    # Run comprehensive validation
    print_info "Running build validation..."
    ./scripts/validate-build.sh
    
    print_status "Production build completed"
}

# Main command handling
case "$1" in
    "full"|"")
        dev_full
        ;;
    "watch")
        dev_full --watch-wasm
        ;;
    "quick")
        dev_quick
        ;;
    "build")
        build_production
        ;;
    "wasm")
        build_wasm "dev"
        validate_wasm
        ;;
    "wasm:prod")
        build_wasm "production"
        validate_wasm
        ;;
    *)
        echo "🔮 Soul Collector Development Workflow"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  full     - Full development setup with coordinated build (default)"
        echo "  watch    - Development with WASM hot reload monitoring"
        echo "  quick    - Quick start (skip WASM rebuild if exists)"
        echo "  build    - Production build with validation"
        echo "  wasm     - Build WASM module only (development)"
        echo "  wasm:prod - Build WASM module only (production)"
        echo ""
        echo "Examples:"
        echo "  $0              # Start full development"
        echo "  $0 watch        # Start with WASM hot reload"
        echo "  $0 quick        # Quick start for UI changes only"
        echo "  $0 build        # Production build"
        ;;
esac