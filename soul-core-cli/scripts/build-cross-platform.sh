#!/bin/bash

# Cross-platform build script for Soul Core CLI
# Builds binaries for multiple target platforms

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BUILD_DIR="$PROJECT_DIR/dist"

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

# Target platforms with their descriptions
declare -A TARGETS=(
    ["x86_64-unknown-linux-gnu"]="Linux x86_64"
    ["x86_64-pc-windows-gnu"]="Windows x86_64"
    ["x86_64-apple-darwin"]="macOS x86_64 (Intel)"
    ["aarch64-unknown-linux-gnu"]="Linux ARM64"
    ["aarch64-apple-darwin"]="macOS ARM64 (Apple Silicon)"
    ["x86_64-unknown-linux-musl"]="Linux x86_64 (static)"
    ["aarch64-unknown-linux-musl"]="Linux ARM64 (static)"
)

# Create build directory
create_build_dir() {
    log "Creating build directory: $BUILD_DIR"
    rm -rf "$BUILD_DIR"
    mkdir -p "$BUILD_DIR"
}

# Install required targets
install_targets() {
    log "Installing required Rust targets..."
    
    for target in "${!TARGETS[@]}"; do
        info "Adding target: $target (${TARGETS[$target]})"
        if rustup target add "$target"; then
            log "✓ Target $target added successfully"
        else
            warn "Failed to add target $target"
        fi
    done
}

# Build for a specific target
build_target() {
    local target=$1
    local description=${TARGETS[$target]}
    
    log "Building for $target ($description)..."
    
    cd "$PROJECT_DIR"
    
    # Set target-specific environment variables
    case $target in
        *windows*)
            export CC_x86_64_pc_windows_gnu=x86_64-w64-mingw32-gcc
            export CXX_x86_64_pc_windows_gnu=x86_64-w64-mingw32-g++
            export AR_x86_64_pc_windows_gnu=x86_64-w64-mingw32-ar
            ;;
        *musl*)
            # For musl targets, we might need musl-gcc
            if command -v musl-gcc > /dev/null; then
                export CC_x86_64_unknown_linux_musl=musl-gcc
            fi
            ;;
    esac
    
    # Build the binary
    if cargo build --release --target "$target" --features cli; then
        log "✓ Build successful for $target"
        
        # Determine binary name and extension
        local binary_name="soul-collector"
        local binary_ext=""
        if [[ $target == *windows* ]]; then
            binary_ext=".exe"
        fi
        
        local source_path="target/$target/release/$binary_name$binary_ext"
        local dest_name="soul-collector-$target$binary_ext"
        local dest_path="$BUILD_DIR/$dest_name"
        
        # Copy binary to dist directory
        if [[ -f "$source_path" ]]; then
            cp "$source_path" "$dest_path"
            
            # Get binary size
            local size=$(stat -f%z "$dest_path" 2>/dev/null || stat -c%s "$dest_path" 2>/dev/null || echo "unknown")
            log "Binary size: $size bytes"
            
            # Create checksum
            if command -v sha256sum > /dev/null; then
                sha256sum "$dest_path" > "$dest_path.sha256"
            elif command -v shasum > /dev/null; then
                shasum -a 256 "$dest_path" > "$dest_path.sha256"
            fi
            
            log "✓ Binary copied to $dest_path"
        else
            error "Binary not found at $source_path"
        fi
    else
        warn "Build failed for $target"
        return 1
    fi
}

# Create release archive
create_archives() {
    log "Creating release archives..."
    
    cd "$BUILD_DIR"
    
    for target in "${!TARGETS[@]}"; do
        local binary_name="soul-collector-$target"
        local binary_ext=""
        if [[ $target == *windows* ]]; then
            binary_ext=".exe"
        fi
        
        local binary_file="$binary_name$binary_ext"
        
        if [[ -f "$binary_file" ]]; then
            log "Creating archive for $target..."
            
            # Create directory for archive contents
            local archive_dir="soul-collector-$target"
            mkdir -p "$archive_dir"
            
            # Copy binary
            cp "$binary_file" "$archive_dir/"
            cp "$binary_file.sha256" "$archive_dir/" 2>/dev/null || true
            
            # Copy documentation
            cp "$PROJECT_DIR/README.md" "$archive_dir/" 2>/dev/null || true
            cp "$PROJECT_DIR/LICENSE" "$archive_dir/" 2>/dev/null || true
            
            # Create archive
            if [[ $target == *windows* ]]; then
                # Create ZIP for Windows
                if command -v zip > /dev/null; then
                    zip -r "$archive_dir.zip" "$archive_dir"
                    log "✓ Created $archive_dir.zip"
                fi
            else
                # Create tar.gz for Unix-like systems
                tar -czf "$archive_dir.tar.gz" "$archive_dir"
                log "✓ Created $archive_dir.tar.gz"
            fi
            
            # Clean up directory
            rm -rf "$archive_dir"
        fi
    done
}

# Generate build report
generate_report() {
    log "Generating build report..."
    
    local report_file="$BUILD_DIR/build-report.md"
    
    cat > "$report_file" << EOF
# Soul Core CLI - Cross-Platform Build Report

Generated on: $(date)
Build directory: $BUILD_DIR

## Built Targets

| Target | Description | Status | Binary Size | Archive |
|--------|-------------|--------|-------------|---------|
EOF
    
    for target in "${!TARGETS[@]}"; do
        local description=${TARGETS[$target]}
        local binary_name="soul-collector-$target"
        local binary_ext=""
        local archive_ext=".tar.gz"
        
        if [[ $target == *windows* ]]; then
            binary_ext=".exe"
            archive_ext=".zip"
        fi
        
        local binary_file="$BUILD_DIR/$binary_name$binary_ext"
        local archive_file="$BUILD_DIR/soul-collector-$target$archive_ext"
        
        local status="❌ Failed"
        local size="N/A"
        local archive_status="❌"
        
        if [[ -f "$binary_file" ]]; then
            status="✅ Success"
            size=$(stat -f%z "$binary_file" 2>/dev/null || stat -c%s "$binary_file" 2>/dev/null || echo "unknown")
            size="$size bytes"
        fi
        
        if [[ -f "$archive_file" ]]; then
            archive_status="✅"
        fi
        
        echo "| $target | $description | $status | $size | $archive_status |" >> "$report_file"
    done
    
    cat >> "$report_file" << EOF

## Installation Instructions

### From Binary
1. Download the appropriate binary for your platform
2. Extract the archive
3. Move the binary to a directory in your PATH
4. Make it executable (Unix-like systems): \`chmod +x soul-collector\`

### From Source
\`\`\`bash
cargo install --git https://github.com/your-org/frankenstein-soul-collector soul-core-cli
\`\`\`

### Usage
\`\`\`bash
# Show version
soul-collector --version

# Show help
soul-collector --help

# Take a system snapshot
soul-collector snapshot

# Start monitoring
soul-collector monitor --interval 1000
\`\`\`

## Checksums

All binaries include SHA256 checksums for verification.
EOF
    
    log "✓ Build report generated: $report_file"
}

# Main execution
main() {
    log "Starting cross-platform build for Soul Core CLI..."
    
    cd "$PROJECT_DIR"
    
    # Verify we're in the right directory
    if [[ ! -f "Cargo.toml" ]]; then
        error "Cargo.toml not found. Please run from the soul-core-cli directory."
    fi
    
    create_build_dir
    install_targets
    
    local success_count=0
    local total_count=${#TARGETS[@]}
    
    # Build for each target
    for target in "${!TARGETS[@]}"; do
        if build_target "$target"; then
            ((success_count++))
        fi
    done
    
    create_archives
    generate_report
    
    log "Cross-platform build completed!"
    log "Successfully built $success_count out of $total_count targets"
    log "Build artifacts available in: $BUILD_DIR"
    
    if [[ $success_count -eq $total_count ]]; then
        log "🎉 All targets built successfully!"
    else
        warn "Some targets failed to build. Check the output above for details."
    fi
}

# Run main function
main "$@"