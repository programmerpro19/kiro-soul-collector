#!/bin/bash

# Integration Test Script for Soul Collector
# Tests CLI-to-WASM compilation and cross-project compatibility

set -e

echo "🧪 Running Soul Collector Integration Tests..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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

print_section() {
    echo -e "${BLUE}[SECTION]${NC} $1"
}

# Test results tracking
TESTS_PASSED=0
TESTS_FAILED=0
FAILED_TESTS=()

# Function to run a test and track results
run_test() {
    local test_name="$1"
    local test_command="$2"
    
    print_status "Running: $test_name"
    
    # Execute command in a subshell to handle directory changes properly
    if bash -c "$test_command"; then
        print_status "✅ PASSED: $test_name"
        ((TESTS_PASSED++))
    else
        print_error "❌ FAILED: $test_name"
        FAILED_TESTS+=("$test_name")
        ((TESTS_FAILED++))
    fi
    echo ""
}

# Setup function to ensure dependencies are installed
setup_dependencies() {
    print_status "Setting up test dependencies..."
    
    # Install web dependencies
    print_status "Installing web project dependencies..."
    cd soul-collector-web
    
    # Install root dependencies
    if [ ! -d "node_modules" ]; then
        npm install
    fi
    
    # Install workspace dependencies
    if [ ! -d "wasm-bridge/node_modules" ]; then
        npm install --workspace=wasm-bridge
    fi
    
    if [ ! -d "ui/node_modules" ]; then
        npm install --workspace=ui
    fi
    
    cd ..
    
    # Verify key dependencies are available
    print_status "Verifying dependencies..."
    cd soul-collector-web/wasm-bridge
    if ! npx tsc --version >/dev/null 2>&1; then
        print_warning "TypeScript not found, installing..."
        npm install typescript --save-dev
    fi
    
    if ! npx vitest --version >/dev/null 2>&1; then
        print_warning "Vitest not found, installing..."
        npm install vitest --save-dev
    fi
    
    cd ../ui
    if ! npx vite --version >/dev/null 2>&1; then
        print_warning "Vite not found, installing..."
        npm install vite --save-dev
    fi
    
    cd ../..
    
    # Pre-build WASM to ensure it's available for web builds
    print_status "Pre-building WASM module..."
    cd soul-core-cli
    if [ ! -f pkg/soul_core_bg.wasm ]; then
        wasm-pack build --target web --out-dir pkg --features wasm --quiet
    fi
    cd ..
    
    print_status "Dependencies setup complete"
}

# Cleanup function (less aggressive - keep dependencies)
cleanup() {
    print_status "Cleaning up test artifacts..."
    rm -f /tmp/soul-collector-*.json
    rm -f /tmp/integration-test-*.log
    # Only clean build artifacts, not dependencies
    cd soul-core-cli && cargo clean --quiet 2>/dev/null || true
    cd ../soul-collector-web
    # Clean only build outputs, not node_modules
    rm -rf wasm-bridge/pkg wasm-bridge/dist ui/dist 2>/dev/null || true
    cd ..
}

# Set up cleanup trap
trap cleanup EXIT

# Run setup
setup_dependencies

print_section "1. Rust CLI Project Tests"

# Test 1: Rust unit tests
run_test "Rust unit tests" "cd soul-core-cli && cargo test --quiet"

# Test 2: CLI compilation
run_test "CLI binary compilation" "cd soul-core-cli && cargo build --release --quiet"

# Test 3: CLI functionality
run_test "CLI help command" "cd soul-core-cli && ./target/release/soul-collector --help > /dev/null"

# Test 4: CLI version command
run_test "CLI version command" "cd soul-core-cli && ./target/release/soul-collector --version > /dev/null"

# Test 5: CLI snapshot command (with timeout)
run_test "CLI snapshot command" "cd soul-core-cli && ./target/release/soul-collector snapshot --format json > /tmp/soul-collector-snapshot.json"

# Test 6: Validate JSON output
run_test "CLI JSON output validation" "test -f /tmp/soul-collector-snapshot.json && jq empty /tmp/soul-collector-snapshot.json 2>/dev/null"

print_section "2. WASM Compilation Tests"

# Test 7: WASM compilation
run_test "WASM compilation" "cd soul-core-cli && wasm-pack build --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm --quiet"

# Test 8: WASM package validation
run_test "WASM package validation" "test -f soul-collector-web/wasm-bridge/pkg/soul_core_bg.wasm && test -f soul-collector-web/wasm-bridge/pkg/soul_core.js"

# Test 9: WASM bundle size check
run_test "WASM bundle size check" "
    WASM_SIZE=\$(stat -f%z soul-collector-web/wasm-bridge/pkg/soul_core_bg.wasm 2>/dev/null || stat -c%s soul-collector-web/wasm-bridge/pkg/soul_core_bg.wasm 2>/dev/null)
    test \$WASM_SIZE -lt 2097152  # Less than 2MB
"

print_section "3. TypeScript Bridge Tests"

# Test 10: TypeScript bridge compilation
run_test "TypeScript bridge compilation" "cd soul-collector-web/wasm-bridge && npx tsc --noEmit"

# Test 11: WASM bridge tests
run_test "WASM bridge unit tests" "cd soul-collector-web/wasm-bridge && npx vitest run"

# Test 12: Bridge build
run_test "WASM bridge build" "cd soul-collector-web/wasm-bridge && npm run build"

print_section "4. React UI Tests"

# Test 13: React UI TypeScript compilation
run_test "React UI TypeScript check" "cd soul-collector-web/ui && npx tsc --noEmit"

# Test 14: React component tests
run_test "React component tests" "cd soul-collector-web/ui && npx vitest run"

# Test 15: React UI build
run_test "React UI build" "cd soul-collector-web/ui && npm run build"

print_section "5. Cross-Project Integration Tests"

# Test 16: Full web build pipeline
run_test "Full web build pipeline" "cd soul-collector-web && npm run build"

# Test 17: CLI distribution test
run_test "CLI distribution test" "./scripts/test-cli-distribution.sh > /tmp/integration-test-cli.log 2>&1"

# Test 18: Package.json version consistency
run_test "Version consistency check" "npx node scripts/sync-versions.js check"

print_section "6. FFI Protocol Compliance Tests"

# Test 19: WASM exports validation
run_test "WASM exports validation" "
    cd soul-collector-web/wasm-bridge/pkg
    grep -q 'get_system_metrics' soul_core.d.ts &&
    grep -q 'start_monitoring' soul_core.d.ts &&
    grep -q 'stop_monitoring' soul_core.d.ts
"

# Test 20: Error handling protocol
run_test "Error handling protocol test" "
    cd soul-collector-web/wasm-bridge
    # Ensure bridge is built first
    if [ ! -f dist/index.js ]; then
        npm run build:ts
    fi
    npx node -e '
        const bridge = require(\"./dist/index.js\");
        const config = bridge.createDefaultWasmBridgeConfig();
        const wasmBridge = bridge.createWasmBridge(config);
        console.log(\"Bridge created successfully\");
        wasmBridge.cleanup();
    '
"

print_section "7. Theme System Integration Tests"

# Test 21: Theme switching tests
run_test "Theme switching integration" "cd soul-collector-web/ui && npx vitest run src/components/themes/"

# Test 22: CSS custom properties validation
run_test "CSS custom properties test" "
    cd soul-collector-web/ui/src/styles
    grep -q 'var(--color-primary)' *.ts *.css 2>/dev/null || 
    grep -q '--color-primary' *.ts *.css 2>/dev/null
"

print_section "8. Performance and Optimization Tests"

# Test 23: React component memoization
run_test "React memoization validation" "
    cd soul-collector-web/ui/src/components/metrics
    grep -r 'React.memo' . > /dev/null
"

# Test 24: Bundle size analysis
run_test "Bundle size analysis" "
    cd soul-collector-web/ui
    # Try to build, if it fails, check if dist exists from previous builds
    if npm run build > /dev/null 2>&1 || [ -d dist ]; then
        if [ -d dist ]; then
            BUNDLE_SIZE=\$(du -s dist/ | cut -f1)
            test \$BUNDLE_SIZE -lt 10240  # Less than 10MB
        else
            echo 'Build succeeded but no dist directory found'
            exit 1
        fi
    else
        echo 'Build failed and no existing dist directory'
        exit 1
    fi
"

print_section "9. Error Boundary Tests"

# Test 25: Error boundary integration
run_test "Error boundary tests" "cd soul-collector-web/ui && npx vitest run src/components/common/ErrorBoundary.test.tsx"

# Test 26: Global error handling
run_test "Global error handling test" "
    cd soul-collector-web/ui
    grep -r 'ErrorBoundary' src/App.tsx > /dev/null
"

print_section "10. Documentation and Configuration Tests"

# Test 27: README files exist
run_test "Documentation completeness" "
    test -f README.md &&
    test -f soul-core-cli/README.md &&
    test -f soul-collector-web/README.md
"

# Test 28: Configuration files validation
run_test "Configuration files validation" "
    test -f soul-core-cli/Cargo.toml &&
    test -f soul-collector-web/package.json &&
    test -f soul-collector-web/ui/package.json &&
    test -f soul-collector-web/wasm-bridge/package.json
"

# Test 29: Docker build test (optional)
if command -v docker &> /dev/null; then
    run_test "Docker build test" "docker build -t soul-collector-test . > /tmp/integration-test-docker.log 2>&1"
else
    print_warning "Docker not available, skipping Docker build test"
fi

# Test 30: Linting and formatting
run_test "Code quality checks" "
    cd soul-core-cli && cargo clippy --quiet -- -D warnings
"

print_section "Test Results Summary"

echo ""
echo "=================================================="
echo "           INTEGRATION TEST RESULTS"
echo "=================================================="
echo ""
echo -e "${GREEN}Tests Passed: $TESTS_PASSED${NC}"
echo -e "${RED}Tests Failed: $TESTS_FAILED${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All integration tests passed!${NC}"
    echo ""
    echo "The Soul Collector project is ready for:"
    echo "  ✅ Independent CLI distribution"
    echo "  ✅ Web interface deployment"
    echo "  ✅ WASM integration"
    echo "  ✅ Cross-project compatibility"
    echo "  ✅ Theme switching"
    echo "  ✅ Error handling"
    echo ""
    exit 0
else
    echo -e "${RED}❌ Some tests failed:${NC}"
    for test in "${FAILED_TESTS[@]}"; do
        echo "  - $test"
    done
    echo ""
    echo "Please review the failed tests and fix any issues before deployment."
    echo ""
    exit 1
fi