#!/bin/bash

# Copy Frontend to Soul Web Server Script
# Copies the built React UI to the soul-web-server static directory

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ROOT_DIR="$(dirname "$PROJECT_DIR")"
UI_DIST="$PROJECT_DIR/ui/dist"
SERVER_STATIC="$ROOT_DIR/soul-web-server/static"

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

# Verify UI build exists
verify_ui_build() {
    log "Verifying UI build..."
    
    if [[ ! -d "$UI_DIST" ]]; then
        error "UI build not found at $UI_DIST. Please run 'npm run build' first."
    fi
    
    if [[ ! -f "$UI_DIST/index.html" ]]; then
        error "index.html not found in UI build. Build may be incomplete."
    fi
    
    local file_count=$(find "$UI_DIST" -type f | wc -l)
    log "✓ UI build verified ($file_count files found)"
}

# Verify server static directory exists
verify_server_directory() {
    log "Verifying server static directory..."
    
    if [[ ! -d "$ROOT_DIR/soul-web-server" ]]; then
        error "soul-web-server directory not found at $ROOT_DIR/soul-web-server"
    fi
    
    # Create static directory if it doesn't exist
    if [[ ! -d "$SERVER_STATIC" ]]; then
        log "Creating static directory..."
        mkdir -p "$SERVER_STATIC"
    fi
    
    log "✓ Server static directory ready"
}

# Clean existing static files
clean_static_directory() {
    log "Cleaning existing static files..."
    
    # Remove all files except .gitkeep if it exists
    if [[ -d "$SERVER_STATIC" ]]; then
        find "$SERVER_STATIC" -mindepth 1 ! -name '.gitkeep' -delete
        log "✓ Static directory cleaned"
    fi
}

# Copy UI build to server
copy_ui_to_server() {
    log "Copying UI build to server static directory..."
    
    # Copy all files from UI dist to server static
    cp -r "$UI_DIST/"* "$SERVER_STATIC/"
    
    # Verify copy was successful
    if [[ ! -f "$SERVER_STATIC/index.html" ]]; then
        error "Copy failed - index.html not found in server static directory"
    fi
    
    local copied_files=$(find "$SERVER_STATIC" -type f | wc -l)
    log "✓ UI files copied successfully ($copied_files files)"
}

# Create deployment info
create_deployment_info() {
    log "Creating deployment info..."
    
    cat > "$SERVER_STATIC/deployment-info.json" << EOF
{
  "deployment_timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "source": "soul-collector-web/ui/dist",
  "target": "soul-web-server/static",
  "version": "0.1.0",
  "soul_collector_version": "v2",
  "deployment_type": "backend-server",
  "v2_features": {
    "versioned_routing": true,
    "enhanced_connection_status": true,
    "gpu_temperature_resolution": true,
    "ui_overlap_prevention": true,
    "active_network_filtering": true,
    "top_processes_module": true,
    "compact_ui_density": true
  },
  "routes": {
    "v2_enhanced": {
      "/": "Redirects to /wasm/v2 (Enhanced WASM mode)",
      "/wasm/v2": "Enhanced WASM mode with active filtering and GPU improvements",
      "/full-soul": "Redirects to /full-soul/v2 (Enhanced backend mode)",
      "/full-soul/v2": "Enhanced backend mode with top processes and connection status"
    },
    "v1_preserved": {
      "/wasm/v1": "Original WASM mode (preserved functionality)",
      "/full-soul/v1": "Original backend mode (preserved functionality)"
    }
  }
}
EOF
    
    log "✓ Deployment info created"
}

# Generate summary
generate_summary() {
    log "Generating deployment summary..."
    
    local total_size=$(du -sh "$SERVER_STATIC" | cut -f1)
    local file_count=$(find "$SERVER_STATIC" -type f | wc -l)
    
    info ""
    info "═══════════════════════════════════════════════════════════"
    info "  Frontend Deployment Summary"
    info "═══════════════════════════════════════════════════════════"
    info ""
    info "  Source:      $UI_DIST"
    info "  Destination: $SERVER_STATIC"
    info "  Total Size:  $total_size"
    info "  File Count:  $file_count"
    info ""
    info "  V2 Enhanced Routes (Default):"
    info "    /          → Redirects to /wasm/v2 (Enhanced WASM)"
    info "    /wasm/v2   → Enhanced WASM with active filtering"
    info "    /full-soul → Redirects to /full-soul/v2 (Enhanced backend)"
    info "    /full-soul/v2 → Enhanced backend with top processes"
    info ""
    info "  V1 Preserved Routes:"
    info "    /wasm/v1      → Original WASM mode (preserved)"
    info "    /full-soul/v1 → Original backend mode (preserved)"
    info ""
    info "═══════════════════════════════════════════════════════════"
    info ""
}

# Main execution
main() {
    log "Starting frontend deployment to soul-web-server..."
    
    verify_ui_build
    verify_server_directory
    clean_static_directory
    copy_ui_to_server
    create_deployment_info
    generate_summary
    
    log "🎉 Frontend successfully deployed to soul-web-server!"
    log "You can now start the server with: cd soul-web-server && cargo run"
}

# Run main function
main "$@"
