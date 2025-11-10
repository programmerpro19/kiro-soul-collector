#!/bin/bash

# Production Build Script for Soul Collector Web Interface
# Builds WASM and React components for production deployment

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ROOT_DIR="$(dirname "$PROJECT_DIR")"
DIST_DIR="$PROJECT_DIR/dist"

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

# Clean previous builds
clean_builds() {
    log "Cleaning previous builds..."
    
    # Clean CLI WASM build
    if [[ -d "$ROOT_DIR/soul-core-cli/pkg" ]]; then
        rm -rf "$ROOT_DIR/soul-core-cli/pkg"
        log "✓ Cleaned CLI WASM build"
    fi
    
    # Clean wasm-bridge build
    if [[ -d "$PROJECT_DIR/wasm-bridge/dist" ]]; then
        rm -rf "$PROJECT_DIR/wasm-bridge/dist"
        log "✓ Cleaned wasm-bridge build"
    fi
    
    # Clean UI build
    if [[ -d "$PROJECT_DIR/ui/dist" ]]; then
        rm -rf "$PROJECT_DIR/ui/dist"
        log "✓ Cleaned UI build"
    fi
    
    # Clean final dist
    if [[ -d "$DIST_DIR" ]]; then
        rm -rf "$DIST_DIR"
        log "✓ Cleaned distribution directory"
    fi
    
    mkdir -p "$DIST_DIR"
}

# Build WASM from CLI project
build_wasm() {
    log "Building WASM from CLI project..."
    
    cd "$ROOT_DIR/soul-core-cli"
    
    # Check if wasm-pack is available
    if ! command -v wasm-pack > /dev/null; then
        error "wasm-pack not found. Please install it: curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh"
    fi
    
    # Build WASM with production optimizations
    if ! wasm-pack build --target web --out-dir pkg --features wasm; then
        error "WASM build failed"
    fi
    
    # Verify WASM files were created
    if [[ ! -f "pkg/soul_core.js" ]] || [[ ! -f "pkg/soul_core_bg.wasm" ]]; then
        error "WASM build did not produce expected files"
    fi
    
    local wasm_size=$(stat -f%z "pkg/soul_core_bg.wasm" 2>/dev/null || stat -c%s "pkg/soul_core_bg.wasm" 2>/dev/null)
    log "✓ WASM build completed (size: $wasm_size bytes)"
}

# Build wasm-bridge
build_wasm_bridge() {
    log "Building WASM bridge..."
    
    cd "$PROJECT_DIR/wasm-bridge"
    
    # Install dependencies if needed
    if [[ ! -d "node_modules" ]]; then
        log "Installing wasm-bridge dependencies..."
        npm ci
    fi
    
    # Copy WASM files from CLI project
    log "Copying WASM files to bridge..."
    mkdir -p "pkg"
    cp "$ROOT_DIR/soul-core-cli/pkg/"* "pkg/"
    
    # Build TypeScript bridge
    if ! npm run build; then
        error "WASM bridge build failed"
    fi
    
    log "✓ WASM bridge build completed"
}

# Build UI
build_ui() {
    log "Building React UI..."
    
    cd "$PROJECT_DIR/ui"
    
    # Install dependencies if needed
    if [[ ! -d "node_modules" ]]; then
        log "Installing UI dependencies..."
        npm ci
    fi
    
    # Build production UI
    if ! npm run build; then
        error "UI build failed"
    fi
    
    # Verify build output
    if [[ ! -d "dist" ]]; then
        error "UI build did not produce dist directory"
    fi
    
    local ui_files=$(find dist -type f | wc -l)
    log "✓ UI build completed ($ui_files files generated)"
}

# Create production distribution
create_distribution() {
    log "Creating production distribution..."
    
    # Copy UI build to dist
    cp -r "$PROJECT_DIR/ui/dist/"* "$DIST_DIR/"
    
    # Copy WASM files to dist
    mkdir -p "$DIST_DIR/wasm"
    cp "$ROOT_DIR/soul-core-cli/pkg/soul_core.js" "$DIST_DIR/wasm/"
    cp "$ROOT_DIR/soul-core-cli/pkg/soul_core_bg.wasm" "$DIST_DIR/wasm/"
    cp "$ROOT_DIR/soul-core-cli/pkg/soul_core.d.ts" "$DIST_DIR/wasm/"
    
    # Create deployment info with V2 information
    cat > "$DIST_DIR/deployment-info.json" << EOF
{
  "build_timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "version": "0.1.0",
  "soul_collector_version": "v2",
  "components": {
    "wasm_core": "soul-core-cli",
    "ui_framework": "React + Vite",
    "bridge": "TypeScript WASM Bridge"
  },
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
    "v2_default": {
      "/": "Redirects to /wasm/v2",
      "/wasm/v2": "Enhanced WASM mode with V2 features",
      "/full-soul": "Redirects to /full-soul/v2",
      "/full-soul/v2": "Enhanced backend mode with V2 features"
    },
    "v1_preserved": {
      "/wasm/v1": "Original WASM mode (preserved)",
      "/full-soul/v1": "Original backend mode (preserved)"
    }
  },
  "deployment_ready": true
}
EOF
    
    # Create .htaccess for Apache servers
    cat > "$DIST_DIR/.htaccess" << 'EOF'
# Enable WASM MIME type
AddType application/wasm .wasm

# Enable compression for WASM files
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE application/wasm
</IfModule>

# Cache static assets
<IfModule mod_expires.c>
    ExpiresActive on
    ExpiresByType application/wasm "access plus 1 month"
    ExpiresByType application/javascript "access plus 1 month"
    ExpiresByType text/css "access plus 1 month"
</IfModule>

# Handle client-side routing
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /
    RewriteRule ^index\.html$ - [L]
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule . /index.html [L]
</IfModule>
EOF
    
    # Create _headers file for Netlify
    cat > "$DIST_DIR/_headers" << 'EOF'
# WASM MIME type and caching
/*.wasm
  Content-Type: application/wasm
  Cache-Control: public, max-age=31536000

# JavaScript and CSS caching
/*.js
  Cache-Control: public, max-age=31536000
/*.css
  Cache-Control: public, max-age=31536000

# Security headers
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
EOF
    
    # Create vercel.json for Vercel deployment
    cat > "$DIST_DIR/vercel.json" << 'EOF'
{
  "version": 2,
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*\\.wasm)",
      "headers": [
        {
          "key": "Content-Type",
          "value": "application/wasm"
        },
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000"
        }
      ]
    }
  ]
}
EOF
    
    log "✓ Production distribution created"
}

# Generate deployment report
generate_report() {
    log "Generating deployment report..."
    
    local report_file="$DIST_DIR/deployment-report.md"
    local total_size=$(du -sh "$DIST_DIR" | cut -f1)
    local wasm_size=$(stat -f%z "$DIST_DIR/wasm/soul_core_bg.wasm" 2>/dev/null || stat -c%s "$DIST_DIR/wasm/soul_core_bg.wasm" 2>/dev/null)
    local file_count=$(find "$DIST_DIR" -type f | wc -l)
    
    cat > "$report_file" << EOF
# Soul Collector Web - Deployment Report

Generated on: $(date)
Build directory: $DIST_DIR

## Build Summary

- **Total Size**: $total_size
- **WASM Core Size**: $wasm_size bytes
- **Total Files**: $file_count
- **Build Status**: ✅ Ready for deployment

## Deployment Options

### Static Hosting (Recommended)

#### Vercel
1. Install Vercel CLI: \`npm i -g vercel\`
2. Deploy: \`vercel --prod\`
3. WASM files will be served with correct MIME types

#### Netlify
1. Drag and drop the \`dist\` folder to Netlify dashboard
2. Or use Netlify CLI: \`netlify deploy --prod --dir=dist\`
3. _headers file configures WASM serving

#### GitHub Pages
1. Upload dist contents to gh-pages branch
2. Enable GitHub Pages in repository settings
3. May require additional WASM MIME type configuration

### Traditional Web Servers

#### Apache
- .htaccess file included for proper WASM serving
- Enables compression and caching
- Handles client-side routing

#### Nginx
Add to nginx.conf:
\`\`\`nginx
location ~* \\.wasm$ {
    add_header Content-Type application/wasm;
    expires 1M;
    add_header Cache-Control "public, immutable";
}
\`\`\`

## Testing Deployment

1. Serve locally: \`npx serve dist\`
2. Open browser to test functionality
3. Check browser console for WASM loading
4. Verify theme switching works
5. Test system metrics display

## Performance Optimizations

- WASM files are optimized for size
- Static assets are compressed
- Long-term caching enabled
- Client-side routing configured

## Security Headers

- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Referrer-Policy: strict-origin-when-cross-origin

## Troubleshooting

### WASM Loading Issues
- Ensure server serves .wasm files with application/wasm MIME type
- Check browser console for CORS errors
- Verify WASM files are not corrupted

### Theme Not Loading
- Check if CSS files are being served correctly
- Verify localStorage is available
- Check for JavaScript errors in console

### Metrics Not Displaying
- Verify WASM module initialization
- Check browser compatibility (requires WASM support)
- Ensure no ad blockers are interfering

EOF
    
    log "✓ Deployment report generated: $report_file"
}

# Test deployment locally
test_deployment() {
    log "Testing deployment locally..."
    
    # Check if serve is available
    if ! command -v npx > /dev/null; then
        warn "npx not available, skipping local test"
        return
    fi
    
    cd "$DIST_DIR"
    
    # Start local server in background
    log "Starting local server on port 3000..."
    npx serve . -p 3000 > /dev/null 2>&1 &
    local server_pid=$!
    
    # Wait for server to start
    sleep 3
    
    # Test if server is responding
    if curl -s http://localhost:3000 > /dev/null; then
        log "✅ Local deployment test successful"
        log "Visit http://localhost:3000 to test the application"
        
        # Keep server running for a moment
        sleep 2
    else
        warn "Local server test failed"
    fi
    
    # Clean up
    kill $server_pid 2>/dev/null || true
}

# Main execution
main() {
    log "Starting production build for Soul Collector Web Interface..."
    
    # Verify we're in the right directory
    if [[ ! -f "$PROJECT_DIR/package.json" ]]; then
        error "package.json not found. Please run from the soul-collector-web directory."
    fi
    
    clean_builds
    build_wasm
    build_wasm_bridge
    build_ui
    create_distribution
    generate_report
    test_deployment
    
    log "🎉 Production build completed successfully!"
    log "Distribution ready at: $DIST_DIR"
    log "Total size: $(du -sh "$DIST_DIR" | cut -f1)"
    log "Deploy using any static hosting service (Vercel, Netlify, GitHub Pages)"
}

# Run main function
main "$@"