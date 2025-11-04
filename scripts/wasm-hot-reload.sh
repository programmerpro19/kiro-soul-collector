#!/bin/bash

# Soul Collector - WASM Hot Reload Script
# Monitors Rust source changes and rebuilds WASM module automatically

set -e  # Exit on any error

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
WATCH_INTERVAL=1  # seconds
MAX_RETRIES=3
RETRY_DELAY=1
DEBOUNCE_TIME=2  # seconds to wait after last change before rebuilding

# Directories to watch
RUST_SRC_DIR="soul-core-cli/src"
CARGO_TOML="soul-core-cli/Cargo.toml"
WASM_OUTPUT_DIR="soul-collector-web/wasm-bridge/pkg"
BRIDGE_TRIGGER_FILE="soul-collector-web/wasm-bridge/src/index.ts"

# Function to print status
print_status() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ $1${NC}"
        return 0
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

# Function to get file modification times
get_latest_rust_mtime() {
    local latest=0
    
    # Check Cargo.toml
    if [ -f "$CARGO_TOML" ]; then
        local mtime=$(stat -f%m "$CARGO_TOML" 2>/dev/null || stat -c%Y "$CARGO_TOML" 2>/dev/null)
        if [ "$mtime" -gt "$latest" ]; then
            latest=$mtime
        fi
    fi
    
    # Check all .rs files
    while IFS= read -r -d '' file; do
        local mtime=$(stat -f%m "$file" 2>/dev/null || stat -c%Y "$file" 2>/dev/null)
        if [ "$mtime" -gt "$latest" ]; then
            latest=$mtime
        fi
    done < <(find "$RUST_SRC_DIR" -name "*.rs" -print0 2>/dev/null)
    
    echo $latest
}

# Function to get WASM output modification time
get_wasm_mtime() {
    local wasm_file="$WASM_OUTPUT_DIR/soul_core_bg.wasm"
    if [ -f "$wasm_file" ]; then
        stat -f%m "$wasm_file" 2>/dev/null || stat -c%Y "$wasm_file" 2>/dev/null
    else
        echo 0
    fi
}

# Function to build WASM with retry logic
build_wasm() {
    local mode=$1
    local retries=0
    
    print_info "Building WASM module..."
    
    while [ $retries -lt $MAX_RETRIES ]; do
        cd soul-core-cli
        
        local build_cmd
        if [ "$mode" = "dev" ]; then
            build_cmd="wasm-pack build --dev --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm"
        else
            build_cmd="wasm-pack build --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm"
        fi
        
        if $build_cmd >/dev/null 2>&1; then
            cd ..
            print_status "WASM build completed"
            return 0
        fi
        
        cd ..
        retries=$((retries + 1))
        
        if [ $retries -lt $MAX_RETRIES ]; then
            print_warning "WASM build failed, retrying in ${RETRY_DELAY}s... (attempt $retries/$MAX_RETRIES)"
            sleep $RETRY_DELAY
        fi
    done
    
    print_error "WASM build failed after $MAX_RETRIES attempts"
    return 1
}

# Function to trigger browser refresh
trigger_browser_refresh() {
    if [ -f "$BRIDGE_TRIGGER_FILE" ]; then
        # Touch the bridge index file to trigger Vite hot reload
        touch "$BRIDGE_TRIGGER_FILE"
        print_info "Triggered browser refresh"
    fi
}

# Function to validate WASM build
validate_wasm_build() {
    local expected_files=(
        "$WASM_OUTPUT_DIR/soul_core.js"
        "$WASM_OUTPUT_DIR/soul_core_bg.wasm"
        "$WASM_OUTPUT_DIR/soul_core.d.ts"
    )
    
    for file in "${expected_files[@]}"; do
        if [ ! -f "$file" ]; then
            print_error "Missing WASM file: $file"
            return 1
        fi
    done
    
    # Check WASM file size
    local wasm_size=$(stat -f%z "$WASM_OUTPUT_DIR/soul_core_bg.wasm" 2>/dev/null || stat -c%s "$WASM_OUTPUT_DIR/soul_core_bg.wasm" 2>/dev/null)
    if [ "$wasm_size" -eq 0 ]; then
        print_error "WASM file is empty"
        return 1
    fi
    
    return 0
}

# Function to start hot reload monitoring
start_hot_reload() {
    local mode=${1:-"dev"}
    
    echo "🔮 SOUL COLLECTOR - WASM Hot Reload Monitor"
    echo "════════════════════════════════════════════════════════════════"
    print_info "Monitoring Rust source files for changes..."
    print_info "Watch interval: ${WATCH_INTERVAL}s"
    print_info "Debounce time: ${DEBOUNCE_TIME}s"
    print_info "Build mode: $mode"
    echo ""
    
    # Initial build
    print_info "Performing initial WASM build..."
    if build_wasm "$mode" && validate_wasm_build; then
        print_status "Initial build completed"
        trigger_browser_refresh
    else
        print_error "Initial build failed"
        exit 1
    fi
    
    echo ""
    print_info "Starting file watcher... (Press Ctrl+C to stop)"
    echo ""
    
    local last_rust_mtime=$(get_latest_rust_mtime)
    local last_change_time=0
    local build_pending=false
    
    while true; do
        local current_rust_mtime=$(get_latest_rust_mtime)
        local current_time=$(date +%s)
        
        # Check if files have changed
        if [ "$current_rust_mtime" -gt "$last_rust_mtime" ]; then
            if [ "$build_pending" = false ]; then
                print_info "Rust source changes detected, scheduling rebuild..."
                build_pending=true
            fi
            last_change_time=$current_time
            last_rust_mtime=$current_rust_mtime
        fi
        
        # Check if we should trigger a build (debounce)
        if [ "$build_pending" = true ] && [ $((current_time - last_change_time)) -ge $DEBOUNCE_TIME ]; then
            echo ""
            print_info "Rebuilding WASM module..."
            
            if build_wasm "$mode" && validate_wasm_build; then
                print_status "Hot reload completed successfully"
                trigger_browser_refresh
            else
                print_error "Hot reload build failed"
            fi
            
            build_pending=false
            echo ""
            print_info "Watching for changes..."
        fi
        
        sleep $WATCH_INTERVAL
    done
}

# Function to perform one-time build
build_once() {
    local mode=${1:-"dev"}
    
    echo "🔮 SOUL COLLECTOR - WASM Build"
    echo "════════════════════════════════════════════════════════════════"
    
    if build_wasm "$mode" && validate_wasm_build; then
        local wasm_size=$(stat -f%z "$WASM_OUTPUT_DIR/soul_core_bg.wasm" 2>/dev/null || stat -c%s "$WASM_OUTPUT_DIR/soul_core_bg.wasm" 2>/dev/null)
        print_status "WASM build completed (${wasm_size} bytes)"
        return 0
    else
        print_error "WASM build failed"
        return 1
    fi
}

# Function to check if rebuild is needed
check_rebuild_needed() {
    local rust_mtime=$(get_latest_rust_mtime)
    local wasm_mtime=$(get_wasm_mtime)
    
    if [ "$rust_mtime" -gt "$wasm_mtime" ]; then
        echo "Rebuild needed: Rust sources are newer than WASM output"
        return 0
    else
        echo "No rebuild needed: WASM output is up to date"
        return 1
    fi
}

# Cleanup function
cleanup() {
    print_info "Shutting down WASM hot reload monitor..."
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Main command handling
case "$1" in
    "watch"|"")
        start_hot_reload "dev"
        ;;
    "watch:prod")
        start_hot_reload "prod"
        ;;
    "build")
        build_once "dev"
        ;;
    "build:prod")
        build_once "prod"
        ;;
    "check")
        check_rebuild_needed
        ;;
    *)
        echo "🔮 Soul Collector WASM Hot Reload"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  watch        - Start hot reload monitoring (development mode, default)"
        echo "  watch:prod   - Start hot reload monitoring (production mode)"
        echo "  build        - Build WASM once (development mode)"
        echo "  build:prod   - Build WASM once (production mode)"
        echo "  check        - Check if rebuild is needed"
        echo ""
        echo "Examples:"
        echo "  $0              # Start hot reload monitoring"
        echo "  $0 watch        # Start hot reload monitoring"
        echo "  $0 build        # Build WASM once"
        echo "  $0 check        # Check if rebuild needed"
        echo ""
        echo "Hot reload features:"
        echo "  • Monitors all .rs files and Cargo.toml"
        echo "  • Debounced rebuilds (waits for changes to settle)"
        echo "  • Automatic browser refresh via Vite"
        echo "  • Retry logic for failed builds"
        echo "  • Build validation and error reporting"
        ;;
esac