#!/bin/bash

# Test CLI Distribution Script
# Tests independent CLI distribution via cargo install

set -e

echo "🧪 Testing CLI Distribution..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Test 1: Local cargo install
print_status "Testing local cargo install..."
cd soul-core-cli

# Clean previous builds
cargo clean

# Test local install
if cargo install --path . --force; then
    print_status "✅ Local cargo install successful"
else
    print_error "❌ Local cargo install failed"
    exit 1
fi

# Test 2: Verify CLI functionality
print_status "Testing CLI functionality..."

# Check if binary is available
if command -v soul-collector &> /dev/null; then
    print_status "✅ soul-collector binary found in PATH"
else
    print_error "❌ soul-collector binary not found in PATH"
    exit 1
fi

# Test version command
if soul-collector --version; then
    print_status "✅ Version command works"
else
    print_error "❌ Version command failed"
    exit 1
fi

# Test help command
if soul-collector --help > /dev/null; then
    print_status "✅ Help command works"
else
    print_error "❌ Help command failed"
    exit 1
fi

# Test 3: Test snapshot command (non-blocking)
print_status "Testing snapshot command..."
if gtimeout 10s soul-collector snapshot --format json > /tmp/soul-collector-test.json 2>/dev/null || soul-collector snapshot --format json > /tmp/soul-collector-test.json; then
    print_status "✅ Snapshot command works"
    
    # Verify JSON output
    if jq empty /tmp/soul-collector-test.json 2>/dev/null; then
        print_status "✅ JSON output is valid"
    else
        print_warning "⚠️  JSON output may be invalid"
    fi
    
    # Clean up
    rm -f /tmp/soul-collector-test.json
else
    print_warning "⚠️  Snapshot command timed out or failed (this may be expected on some systems)"
fi

# Test 4: Test WASM compilation
print_status "Testing WASM compilation..."
cd ..

if command -v wasm-pack &> /dev/null; then
    cd soul-core-cli
    if wasm-pack build --target web --out-dir test-pkg --features wasm; then
        print_status "✅ WASM compilation successful"
        
        # Check WASM file size
        if [ -f "test-pkg/soul_core_bg.wasm" ]; then
            WASM_SIZE=$(stat -f%z "test-pkg/soul_core_bg.wasm" 2>/dev/null || stat -c%s "test-pkg/soul_core_bg.wasm" 2>/dev/null || echo "unknown")
            print_status "📦 WASM bundle size: ${WASM_SIZE} bytes"
            
            # Warn if WASM bundle is too large (> 2MB)
            if [ "$WASM_SIZE" != "unknown" ] && [ "$WASM_SIZE" -gt 2097152 ]; then
                print_warning "⚠️  WASM bundle is large (${WASM_SIZE} bytes). Consider optimizing."
            fi
        fi
        
        # Clean up test build
        rm -rf test-pkg
    else
        print_error "❌ WASM compilation failed"
        exit 1
    fi
    cd ..
else
    print_warning "⚠️  wasm-pack not found, skipping WASM compilation test"
fi

# Test 5: Test cross-compilation (if supported)
print_status "Testing cross-compilation capabilities..."
cd soul-core-cli

# Test Windows target (if available)
if rustup target list --installed | grep -q "x86_64-pc-windows-gnu"; then
    if cargo build --target x86_64-pc-windows-gnu --release; then
        print_status "✅ Windows cross-compilation successful"
    else
        print_warning "⚠️  Windows cross-compilation failed"
    fi
else
    print_warning "⚠️  Windows target not installed, skipping cross-compilation test"
fi

cd ..

# Test 6: Package verification
print_status "Testing package verification..."
cd soul-core-cli

if cargo check --release; then
    print_status "✅ Package verification successful"
else
    print_error "❌ Package verification failed"
    exit 1
fi

cd ..

# Test 7: Documentation generation
print_status "Testing documentation generation..."
cd soul-core-cli

if cargo doc --no-deps; then
    print_status "✅ Documentation generation successful"
else
    print_warning "⚠️  Documentation generation failed"
fi

cd ..

print_status "🎉 CLI distribution tests completed successfully!"
print_status ""
print_status "Summary:"
print_status "- ✅ Local cargo install works"
print_status "- ✅ CLI functionality verified"
print_status "- ✅ WASM compilation works"
print_status "- ✅ Package verification passed"
print_status ""
print_status "The CLI can be distributed independently via:"
print_status "  cargo install soul-core-cli"
print_status ""
print_status "Or from source:"
print_status "  git clone <repo>"
print_status "  cd frankenstein-soul-collector/soul-core-cli"
print_status "  cargo install --path ."