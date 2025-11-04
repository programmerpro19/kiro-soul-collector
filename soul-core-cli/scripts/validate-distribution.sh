#!/bin/bash

# Distribution Validation Script for Soul Core CLI
# Tests cargo install process, cross-compilation, and production scenarios

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
TEMP_DIR=$(mktemp -d)
LOG_FILE="$PROJECT_DIR/distribution-validation.log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}" | tee -a "$LOG_FILE"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}" | tee -a "$LOG_FILE"
    exit 1
}

cleanup() {
    log "Cleaning up temporary directory: $TEMP_DIR"
    rm -rf "$TEMP_DIR"
}

trap cleanup EXIT

# Test 1: Validate package metadata for publishing
test_package_metadata() {
    log "Testing package metadata for crates.io publishing..."
    
    cd "$PROJECT_DIR"
    
    # Check if all required fields are present
    if ! cargo metadata --format-version 1 --no-deps | jq -e '.packages[0].description' > /dev/null; then
        error "Package description is missing"
    fi
    
    if ! cargo metadata --format-version 1 --no-deps | jq -e '.packages[0].license' > /dev/null; then
        error "Package license is missing"
    fi
    
    if ! cargo metadata --format-version 1 --no-deps | jq -e '.packages[0].repository' > /dev/null; then
        error "Package repository is missing"
    fi
    
    # Test dry-run publish
    log "Testing dry-run publish to crates.io..."
    if ! cargo publish --dry-run --allow-dirty; then
        error "Dry-run publish failed"
    fi
    
    log "✓ Package metadata validation passed"
}

# Test 2: Test local cargo install
test_local_install() {
    log "Testing local cargo install process..."
    
    cd "$PROJECT_DIR"
    
    # Create a temporary cargo home
    export CARGO_HOME="$TEMP_DIR/cargo_home"
    export PATH="$CARGO_HOME/bin:$PATH"
    
    # Install from local path
    log "Installing from local path..."
    if ! cargo install --path . --root "$TEMP_DIR/install"; then
        error "Local cargo install failed"
    fi
    
    # Test installed binary
    INSTALLED_BINARY="$TEMP_DIR/install/bin/soul-collector"
    if [[ ! -f "$INSTALLED_BINARY" ]]; then
        error "Installed binary not found at $INSTALLED_BINARY"
    fi
    
    # Test basic functionality
    log "Testing installed binary functionality..."
    if ! "$INSTALLED_BINARY" --version; then
        error "Installed binary --version failed"
    fi
    
    if ! "$INSTALLED_BINARY" --help; then
        error "Installed binary --help failed"
    fi
    
    # Test snapshot command (should work without project dependencies)
    log "Testing snapshot command..."
    if ! timeout 10s "$INSTALLED_BINARY" snapshot --format json > "$TEMP_DIR/snapshot.json"; then
        warn "Snapshot command failed or timed out"
    else
        # Validate JSON output
        if ! jq . "$TEMP_DIR/snapshot.json" > /dev/null; then
            error "Snapshot output is not valid JSON"
        fi
        log "✓ Snapshot command produced valid JSON output"
    fi
    
    log "✓ Local install validation passed"
}

# Test 3: Cross-compilation for different platforms
test_cross_compilation() {
    log "Testing cross-compilation for different target platforms..."
    
    cd "$PROJECT_DIR"
    
    # Define target platforms
    TARGETS=(
        "x86_64-unknown-linux-gnu"
        "x86_64-pc-windows-gnu"
        "x86_64-apple-darwin"
        "aarch64-unknown-linux-gnu"
        "aarch64-apple-darwin"
    )
    
    for target in "${TARGETS[@]}"; do
        log "Testing cross-compilation for $target..."
        
        # Add target if not already installed
        if ! rustup target list --installed | grep -q "$target"; then
            log "Adding target $target..."
            if ! rustup target add "$target"; then
                warn "Failed to add target $target, skipping..."
                continue
            fi
        fi
        
        # Attempt cross-compilation
        if cargo build --release --target "$target" --features cli; then
            log "✓ Cross-compilation successful for $target"
            
            # Check if binary was created
            BINARY_PATH="target/$target/release/soul-collector"
            if [[ "$target" == *"windows"* ]]; then
                BINARY_PATH="${BINARY_PATH}.exe"
            fi
            
            if [[ -f "$BINARY_PATH" ]]; then
                BINARY_SIZE=$(stat -f%z "$BINARY_PATH" 2>/dev/null || stat -c%s "$BINARY_PATH" 2>/dev/null || echo "unknown")
                log "Binary size for $target: $BINARY_SIZE bytes"
            else
                warn "Binary not found at expected path: $BINARY_PATH"
            fi
        else
            warn "Cross-compilation failed for $target"
        fi
    done
    
    log "✓ Cross-compilation testing completed"
}

# Test 4: Performance and resource usage validation
test_performance() {
    log "Testing CLI tool performance and resource usage..."
    
    cd "$PROJECT_DIR"
    
    # Build optimized release version
    log "Building optimized release version..."
    if ! cargo build --release --features cli; then
        error "Release build failed"
    fi
    
    BINARY_PATH="target/release/soul-collector"
    if [[ ! -f "$BINARY_PATH" ]]; then
        error "Release binary not found"
    fi
    
    # Test startup time
    log "Measuring startup time..."
    START_TIME=$(date +%s%N)
    if ! "$BINARY_PATH" --version > /dev/null; then
        error "Binary execution failed"
    fi
    END_TIME=$(date +%s%N)
    STARTUP_TIME=$(( (END_TIME - START_TIME) / 1000000 )) # Convert to milliseconds
    
    log "Startup time: ${STARTUP_TIME}ms"
    
    # Test memory usage during snapshot
    log "Testing memory usage during snapshot..."
    if command -v /usr/bin/time > /dev/null; then
        # Use GNU time if available
        /usr/bin/time -v "$BINARY_PATH" snapshot --format json > "$TEMP_DIR/perf_snapshot.json" 2> "$TEMP_DIR/time_output.txt" || true
        
        if [[ -f "$TEMP_DIR/time_output.txt" ]]; then
            MAX_MEMORY=$(grep "Maximum resident set size" "$TEMP_DIR/time_output.txt" | awk '{print $6}' || echo "unknown")
            log "Maximum memory usage: ${MAX_MEMORY}KB"
        fi
    else
        # Fallback for systems without GNU time
        log "GNU time not available, skipping detailed memory measurement"
        if ! "$BINARY_PATH" snapshot --format json > "$TEMP_DIR/perf_snapshot.json"; then
            warn "Performance snapshot failed"
        fi
    fi
    
    # Test continuous monitoring performance
    log "Testing continuous monitoring performance (5 seconds)..."
    timeout 5s "$BINARY_PATH" monitor --interval 1000 --format json > "$TEMP_DIR/monitor_output.json" 2>&1 || true
    
    if [[ -f "$TEMP_DIR/monitor_output.json" ]]; then
        LINE_COUNT=$(wc -l < "$TEMP_DIR/monitor_output.json")
        log "Monitor output lines in 5 seconds: $LINE_COUNT"
    fi
    
    log "✓ Performance validation completed"
}

# Test 5: Validate binary dependencies
test_binary_dependencies() {
    log "Testing binary dependencies and portability..."
    
    cd "$PROJECT_DIR"
    BINARY_PATH="target/release/soul-collector"
    
    if [[ ! -f "$BINARY_PATH" ]]; then
        warn "Release binary not found, building..."
        if ! cargo build --release --features cli; then
            error "Release build failed"
        fi
    fi
    
    # Check dynamic library dependencies
    if command -v ldd > /dev/null; then
        log "Checking dynamic library dependencies (Linux):"
        ldd "$BINARY_PATH" | tee -a "$LOG_FILE" || true
    elif command -v otool > /dev/null; then
        log "Checking dynamic library dependencies (macOS):"
        otool -L "$BINARY_PATH" | tee -a "$LOG_FILE" || true
    else
        log "No dependency checking tool available (ldd/otool)"
    fi
    
    # Check binary size
    BINARY_SIZE=$(stat -f%z "$BINARY_PATH" 2>/dev/null || stat -c%s "$BINARY_PATH" 2>/dev/null || echo "unknown")
    log "Final binary size: $BINARY_SIZE bytes"
    
    # Test in clean environment (no project dependencies)
    log "Testing binary in clean environment..."
    cd "$TEMP_DIR"
    if ! "$BINARY_PATH" --version; then
        error "Binary failed to run in clean environment"
    fi
    
    log "✓ Binary dependency validation completed"
}

# Main execution
main() {
    log "Starting Soul Core CLI distribution validation..."
    log "Project directory: $PROJECT_DIR"
    log "Temporary directory: $TEMP_DIR"
    log "Log file: $LOG_FILE"
    
    # Clear previous log
    > "$LOG_FILE"
    
    test_package_metadata
    test_local_install
    test_cross_compilation
    test_performance
    test_binary_dependencies
    
    log "🎉 All distribution validation tests completed successfully!"
    log "Check $LOG_FILE for detailed output"
}

# Run main function
main "$@"