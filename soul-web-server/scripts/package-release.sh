#!/bin/bash

# Package Release Script
# Creates distributable packages for soul-web-server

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
    echo -e "${CYAN}[$(date +'%Y-%m-%d %H:%M:%S')] 📦 $1${NC}"
}

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(dirname "$SCRIPT_DIR")"
ROOT_DIR="$(dirname "$SERVER_DIR")"

# Version and package info
VERSION="${VERSION:-0.1.0}"
PACKAGE_NAME="soul-web-server"
BUILD_DATE=$(date -u +%Y%m%d)
PLATFORM=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)

# Normalize architecture names
case "$ARCH" in
    x86_64)
        ARCH="x86_64"
        ;;
    aarch64|arm64)
        ARCH="aarch64"
        ;;
    *)
        warn "Unknown architecture: $ARCH"
        ;;
esac

# Package directory
RELEASE_DIR="$SERVER_DIR/release"
PACKAGE_DIR="$RELEASE_DIR/${PACKAGE_NAME}-${VERSION}-${PLATFORM}-${ARCH}"

# Parse arguments
INCLUDE_SOURCE=false
CREATE_TARBALL=true
CREATE_ZIP=false
SKIP_BUILD=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --version)
            VERSION="$2"
            shift 2
            ;;
        --include-source)
            INCLUDE_SOURCE=true
            shift
            ;;
        --no-tarball)
            CREATE_TARBALL=false
            shift
            ;;
        --zip)
            CREATE_ZIP=true
            shift
            ;;
        --skip-build)
            SKIP_BUILD=true
            shift
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --version VERSION     Set package version (default: 0.1.0)"
            echo "  --include-source      Include source code in package"
            echo "  --no-tarball          Don't create .tar.gz archive"
            echo "  --zip                 Create .zip archive"
            echo "  --skip-build          Skip building (use existing binaries)"
            echo "  --help, -h            Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0                              # Create release package"
            echo "  $0 --version 1.0.0              # Set version"
            echo "  $0 --include-source --zip       # Include source and create zip"
            exit 0
            ;;
        *)
            error "Unknown option: $1. Use --help for usage information."
            ;;
    esac
done

# Build if not skipped
build_release() {
    if [ "$SKIP_BUILD" = true ]; then
        log "Skipping build (using existing binaries)"
        return
    fi
    
    step "Building release binaries..."
    
    if bash "$SCRIPT_DIR/build-all.sh" --release; then
        log "✓ Release build completed"
    else
        error "Release build failed"
    fi
}

# Prepare package directory
prepare_package_dir() {
    step "Preparing package directory..."
    
    # Clean and create release directory
    rm -rf "$RELEASE_DIR"
    mkdir -p "$PACKAGE_DIR"
    
    log "✓ Package directory created: $PACKAGE_DIR"
}

# Copy binary
copy_binary() {
    step "Copying binary..."
    
    local binary_path="$SERVER_DIR/target/release/soul-web-server"
    
    if [ ! -f "$binary_path" ]; then
        error "Binary not found: $binary_path. Run without --skip-build to build first."
    fi
    
    # Copy binary
    cp "$binary_path" "$PACKAGE_DIR/"
    
    # Make executable
    chmod +x "$PACKAGE_DIR/soul-web-server"
    
    # Get binary size
    local binary_size=$(stat -f%z "$binary_path" 2>/dev/null || stat -c%s "$binary_path" 2>/dev/null)
    local binary_size_mb=$(echo "scale=2; $binary_size / 1024 / 1024" | bc)
    
    info "Binary size: ${binary_size_mb} MB"
    log "✓ Binary copied"
}

# Copy static files
copy_static_files() {
    step "Copying static files..."
    
    if [ ! -d "$SERVER_DIR/static" ]; then
        error "Static directory not found. Run without --skip-build to build frontend first."
    fi
    
    # Copy static directory
    cp -r "$SERVER_DIR/static" "$PACKAGE_DIR/"
    
    # Get static size
    local static_size=$(du -sh "$PACKAGE_DIR/static" | cut -f1)
    info "Static files size: $static_size"
    
    log "✓ Static files copied"
}

# Copy documentation
copy_documentation() {
    step "Copying documentation..."
    
    # Copy main docs
    cp "$SERVER_DIR/README.md" "$PACKAGE_DIR/"
    cp "$SERVER_DIR/CONFIG.md" "$PACKAGE_DIR/"
    cp "$SERVER_DIR/DEPLOYMENT.md" "$PACKAGE_DIR/"
    cp "$SERVER_DIR/BUILD.md" "$PACKAGE_DIR/"
    
    # Copy example config
    if [ -f "$SERVER_DIR/server.toml.example" ]; then
        cp "$SERVER_DIR/server.toml.example" "$PACKAGE_DIR/"
    fi
    
    # Copy systemd service file
    if [ -f "$SERVER_DIR/soul-web-server.service" ]; then
        cp "$SERVER_DIR/soul-web-server.service" "$PACKAGE_DIR/"
    fi
    
    # Copy license
    if [ -f "$ROOT_DIR/LICENSE" ]; then
        cp "$ROOT_DIR/LICENSE" "$PACKAGE_DIR/"
    fi
    
    log "✓ Documentation copied"
}

# Create installation script
create_install_script() {
    step "Creating installation script..."
    
    cat > "$PACKAGE_DIR/install.sh" << 'EOF'
#!/bin/bash

# Soul Web Server Installation Script

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}$1${NC}"; }
info() { echo -e "${BLUE}$1${NC}"; }
error() { echo -e "${RED}$1${NC}"; exit 1; }

# Default installation directory
INSTALL_DIR="${INSTALL_DIR:-/usr/local/bin}"
CONFIG_DIR="${CONFIG_DIR:-$HOME/.soul-collector}"
SYSTEMD_DIR="/etc/systemd/system"

# Parse arguments
INSTALL_SYSTEMD=false
CREATE_USER=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --systemd)
            INSTALL_SYSTEMD=true
            shift
            ;;
        --create-user)
            CREATE_USER=true
            shift
            ;;
        --install-dir)
            INSTALL_DIR="$2"
            shift 2
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --systemd           Install systemd service"
            echo "  --create-user       Create dedicated system user"
            echo "  --install-dir DIR   Installation directory (default: /usr/local/bin)"
            echo "  --help, -h          Show this help"
            exit 0
            ;;
        *)
            error "Unknown option: $1"
            ;;
    esac
done

log "Installing Soul Web Server..."

# Check if running as root for system-wide install
if [ "$INSTALL_DIR" = "/usr/local/bin" ] && [ "$EUID" -ne 0 ]; then
    error "Please run as root for system-wide installation (or use --install-dir for user install)"
fi

# Create installation directory
mkdir -p "$INSTALL_DIR"

# Copy binary
info "Installing binary to $INSTALL_DIR..."
cp soul-web-server "$INSTALL_DIR/"
chmod +x "$INSTALL_DIR/soul-web-server"

# Create config directory
info "Creating config directory at $CONFIG_DIR..."
mkdir -p "$CONFIG_DIR"

# Copy example config if it doesn't exist
if [ -f "server.toml.example" ] && [ ! -f "$CONFIG_DIR/server.toml" ]; then
    cp server.toml.example "$CONFIG_DIR/server.toml"
    info "Example config copied to $CONFIG_DIR/server.toml"
fi

# Create user if requested
if [ "$CREATE_USER" = true ]; then
    if id "soul-collector" &>/dev/null; then
        info "User soul-collector already exists"
    else
        info "Creating system user soul-collector..."
        useradd --system --no-create-home --shell /bin/false soul-collector
    fi
fi

# Install systemd service if requested
if [ "$INSTALL_SYSTEMD" = true ]; then
    if [ ! -f "soul-web-server.service" ]; then
        error "systemd service file not found"
    fi
    
    info "Installing systemd service..."
    cp soul-web-server.service "$SYSTEMD_DIR/"
    systemctl daemon-reload
    
    log "✓ Systemd service installed"
    info "Enable with: systemctl enable soul-web-server"
    info "Start with: systemctl start soul-web-server"
fi

log "✓ Installation completed!"
echo ""
info "Run the server:"
echo "  $INSTALL_DIR/soul-web-server"
echo ""
info "With custom config:"
echo "  $INSTALL_DIR/soul-web-server --config $CONFIG_DIR/server.toml"
echo ""
info "For more options:"
echo "  $INSTALL_DIR/soul-web-server --help"
EOF
    
    chmod +x "$PACKAGE_DIR/install.sh"
    
    log "✓ Installation script created"
}

# Create README for package
create_package_readme() {
    step "Creating package README..."
    
    cat > "$PACKAGE_DIR/PACKAGE_README.md" << EOF
# Soul Web Server - Release Package

Version: $VERSION
Build Date: $BUILD_DATE
Platform: $PLATFORM-$ARCH

## Contents

- \`soul-web-server\` - Server binary
- \`static/\` - Frontend web application
- \`install.sh\` - Installation script
- \`README.md\` - Full documentation
- \`CONFIG.md\` - Configuration guide
- \`DEPLOYMENT.md\` - Deployment guide
- \`server.toml.example\` - Example configuration
- \`soul-web-server.service\` - Systemd service file

## Quick Start

### 1. Run Directly

\`\`\`bash
./soul-web-server
\`\`\`

The server will start on http://localhost:8080

### 2. Install System-Wide

\`\`\`bash
sudo ./install.sh
soul-web-server
\`\`\`

### 3. Install with Systemd

\`\`\`bash
sudo ./install.sh --systemd --create-user
sudo systemctl enable soul-web-server
sudo systemctl start soul-web-server
\`\`\`

## Configuration

Create a config file at \`~/.soul-collector/server.toml\`:

\`\`\`toml
[server]
host = "0.0.0.0"
port = 8080
metrics_interval = 1000
log_level = "info"
enable_cors = true
\`\`\`

Or use command-line arguments:

\`\`\`bash
./soul-web-server --port 3000 --interval 500
\`\`\`

## Access the Interface

- **WASM Mode**: http://localhost:8080/
  - Browser-only metrics
  - Works offline
  
- **Backend Mode**: http://localhost:8080/full-soul
  - Native system metrics
  - Real network interfaces
  - WebSocket updates

## API Endpoints

- \`GET /api/health\` - Health check
- \`GET /api/metrics\` - All metrics
- \`GET /api/metrics/cpu\` - CPU metrics
- \`GET /api/metrics/memory\` - Memory metrics
- \`GET /api/metrics/network\` - Network metrics
- \`GET /api/metrics/disk\` - Disk metrics
- \`GET /ws\` - WebSocket endpoint

## Documentation

See the included documentation files for detailed information:

- \`README.md\` - Complete documentation
- \`CONFIG.md\` - Configuration options
- \`DEPLOYMENT.md\` - Deployment guides
- \`BUILD.md\` - Build instructions

## Support

For issues and questions, visit:
https://github.com/yourusername/soul-collector

## License

See LICENSE file for details.
EOF
    
    log "✓ Package README created"
}

# Copy source code if requested
copy_source() {
    if [ "$INCLUDE_SOURCE" = false ]; then
        return
    fi
    
    step "Copying source code..."
    
    mkdir -p "$PACKAGE_DIR/src"
    
    # Copy server source
    cp -r "$SERVER_DIR/src" "$PACKAGE_DIR/"
    cp "$SERVER_DIR/Cargo.toml" "$PACKAGE_DIR/"
    
    # Copy build scripts
    mkdir -p "$PACKAGE_DIR/scripts"
    cp -r "$SCRIPT_DIR"/* "$PACKAGE_DIR/scripts/"
    
    log "✓ Source code copied"
}

# Create archives
create_archives() {
    step "Creating release archives..."
    
    cd "$RELEASE_DIR"
    
    local package_basename="${PACKAGE_NAME}-${VERSION}-${PLATFORM}-${ARCH}"
    
    # Create tarball
    if [ "$CREATE_TARBALL" = true ]; then
        info "Creating tarball..."
        tar -czf "${package_basename}.tar.gz" "${package_basename}"
        
        local tarball_size=$(du -sh "${package_basename}.tar.gz" | cut -f1)
        info "Tarball: ${package_basename}.tar.gz ($tarball_size)"
    fi
    
    # Create zip
    if [ "$CREATE_ZIP" = true ]; then
        info "Creating zip archive..."
        zip -r -q "${package_basename}.zip" "${package_basename}"
        
        local zip_size=$(du -sh "${package_basename}.zip" | cut -f1)
        info "Zip: ${package_basename}.zip ($zip_size)"
    fi
    
    cd "$SERVER_DIR"
    
    log "✓ Archives created"
}

# Generate checksums
generate_checksums() {
    step "Generating checksums..."
    
    cd "$RELEASE_DIR"
    
    # Generate SHA256 checksums
    if command -v sha256sum &> /dev/null; then
        sha256sum *.tar.gz *.zip 2>/dev/null > checksums.txt || true
    elif command -v shasum &> /dev/null; then
        shasum -a 256 *.tar.gz *.zip 2>/dev/null > checksums.txt || true
    else
        warn "No checksum tool available"
        cd "$SERVER_DIR"
        return
    fi
    
    if [ -f "checksums.txt" ]; then
        info "Checksums saved to checksums.txt"
    fi
    
    cd "$SERVER_DIR"
    
    log "✓ Checksums generated"
}

# Create release notes
create_release_notes() {
    step "Creating release notes..."
    
    cat > "$RELEASE_DIR/RELEASE_NOTES.md" << EOF
# Soul Web Server v${VERSION}

Release Date: $(date -u +%Y-%m-%d)
Build Date: $BUILD_DATE

## Package Information

- **Version**: $VERSION
- **Platform**: $PLATFORM
- **Architecture**: $ARCH

## What's Included

- Native Rust backend server with full system metrics access
- React frontend with dual-mode support (WASM and Backend)
- WebSocket real-time metrics streaming
- REST API for metrics access
- Complete documentation and deployment guides

## Installation

### Quick Start

\`\`\`bash
# Extract the archive
tar -xzf ${PACKAGE_NAME}-${VERSION}-${PLATFORM}-${ARCH}.tar.gz
cd ${PACKAGE_NAME}-${VERSION}-${PLATFORM}-${ARCH}

# Run the server
./soul-web-server
\`\`\`

### System-Wide Installation

\`\`\`bash
sudo ./install.sh
\`\`\`

### With Systemd

\`\`\`bash
sudo ./install.sh --systemd --create-user
sudo systemctl enable soul-web-server
sudo systemctl start soul-web-server
\`\`\`

## Features

- **Dual-Mode Frontend**:
  - WASM Mode (/) - Browser-only metrics
  - Backend Mode (/full-soul) - Native system access
  
- **Real-Time Metrics**:
  - CPU usage per core
  - Memory usage and swap
  - Disk usage for all volumes
  - Network statistics with real interface names
  - GPU metrics (if available)
  - Process information
  
- **REST API**:
  - Health check endpoint
  - Full metrics endpoint
  - Individual metric endpoints
  - CORS support
  
- **WebSocket Streaming**:
  - Real-time metric updates
  - Configurable update interval
  - Multiple client support

## Configuration

The server can be configured via:

1. Command-line arguments
2. Environment variables
3. Config file (~/.soul-collector/server.toml)

See CONFIG.md for detailed configuration options.

## System Requirements

- **Operating System**: Linux, macOS, or Windows
- **Memory**: 50MB minimum
- **Disk Space**: 100MB for installation
- **Network**: Port 8080 (configurable)

## Documentation

- \`README.md\` - Complete documentation
- \`CONFIG.md\` - Configuration guide
- \`DEPLOYMENT.md\` - Deployment options
- \`BUILD.md\` - Build from source

## Checksums

See \`checksums.txt\` for SHA256 checksums of release archives.

## Support

For issues, questions, or contributions:
- GitHub: https://github.com/yourusername/soul-collector
- Documentation: See included docs

## License

See LICENSE file for license information.
EOF
    
    log "✓ Release notes created"
}

# Display summary
show_summary() {
    echo ""
    echo "════════════════════════════════════════════════════════════════"
    log "🎉 Release package created successfully!"
    echo "════════════════════════════════════════════════════════════════"
    echo ""
    
    info "Package details:"
    echo "  • Version: $VERSION"
    echo "  • Platform: $PLATFORM-$ARCH"
    echo "  • Build date: $BUILD_DATE"
    echo ""
    
    info "Package location:"
    echo "  • Directory: $PACKAGE_DIR"
    
    if [ "$CREATE_TARBALL" = true ]; then
        echo "  • Tarball: $RELEASE_DIR/${PACKAGE_NAME}-${VERSION}-${PLATFORM}-${ARCH}.tar.gz"
    fi
    
    if [ "$CREATE_ZIP" = true ]; then
        echo "  • Zip: $RELEASE_DIR/${PACKAGE_NAME}-${VERSION}-${PLATFORM}-${ARCH}.zip"
    fi
    
    echo ""
    info "Package contents:"
    echo "  • Binary: soul-web-server"
    echo "  • Static files: static/"
    echo "  • Documentation: *.md files"
    echo "  • Installation script: install.sh"
    echo "  • Example config: server.toml.example"
    
    if [ "$INCLUDE_SOURCE" = true ]; then
        echo "  • Source code: src/, Cargo.toml, scripts/"
    fi
    
    echo ""
    info "Total package size:"
    du -sh "$PACKAGE_DIR" | cut -f1
    
    echo ""
    info "Next steps:"
    echo "  1. Test the package: cd $PACKAGE_DIR && ./soul-web-server"
    echo "  2. Review release notes: cat $RELEASE_DIR/RELEASE_NOTES.md"
    echo "  3. Verify checksums: cat $RELEASE_DIR/checksums.txt"
    echo "  4. Distribute the archive files"
}

# Main execution
main() {
    local start_time=$(date +%s)
    
    echo "════════════════════════════════════════════════════════════════"
    echo "  Soul Web Server - Release Packaging"
    echo "════════════════════════════════════════════════════════════════"
    echo ""
    info "Version: $VERSION"
    info "Platform: $PLATFORM-$ARCH"
    echo ""
    
    build_release
    prepare_package_dir
    copy_binary
    copy_static_files
    copy_documentation
    create_install_script
    create_package_readme
    copy_source
    create_archives
    generate_checksums
    create_release_notes
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    show_summary
    
    echo ""
    info "Packaging completed in ${duration}s"
}

# Run main function
main
