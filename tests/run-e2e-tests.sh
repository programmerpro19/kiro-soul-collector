#!/bin/bash

# End-to-End Test Runner for Frankenstein Soul Collector
# Comprehensive testing script that validates CLI, web interface, and integration

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test configuration
CLI_PATH="../soul-core-cli"
WEB_PATH="../soul-collector-web"
TEST_TIMEOUT=300  # 5 minutes
WEB_SERVER_PID=""
CLI_MONITOR_PID=""

# Logging function
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Cleanup function
cleanup() {
    log "Cleaning up test environment..."
    
    if [ ! -z "$WEB_SERVER_PID" ]; then
        kill $WEB_SERVER_PID 2>/dev/null || true
        log "Stopped web server (PID: $WEB_SERVER_PID)"
    fi
    
    if [ ! -z "$CLI_MONITOR_PID" ]; then
        kill $CLI_MONITOR_PID 2>/dev/null || true
        log "Stopped CLI monitor (PID: $CLI_MONITOR_PID)"
    fi
    
    # Kill any remaining soul-collector processes
    pkill -f "soul-collector" 2>/dev/null || true
    
    # Kill any remaining npm/node processes from our test
    pkill -f "vite.*5173" 2>/dev/null || true
    
    log "Cleanup complete"
}

# Set up cleanup trap
trap cleanup EXIT INT TERM

# Check system requirements
check_requirements() {
    log "Checking system requirements..."
    
    local missing_requirements=0
    
    # Check for Rust/Cargo
    if ! command -v cargo &> /dev/null; then
        error "Cargo not found. Please install Rust: https://rustup.rs/"
        missing_requirements=$((missing_requirements + 1))
    else
        success "Cargo found: $(cargo --version)"
    fi
    
    # Check for Node.js/npm
    if ! command -v npm &> /dev/null; then
        error "npm not found. Please install Node.js: https://nodejs.org/"
        missing_requirements=$((missing_requirements + 1))
    else
        success "npm found: $(npm --version)"
    fi
    
    # Check for wasm-pack (optional but recommended)
    if ! command -v wasm-pack &> /dev/null; then
        warning "wasm-pack not found. WASM tests may fail. Install: https://rustwasm.github.io/wasm-pack/"
    else
        success "wasm-pack found: $(wasm-pack --version)"
    fi
    
    if [ $missing_requirements -gt 0 ]; then
        error "Missing $missing_requirements required dependencies. Exiting."
        exit 1
    fi
    
    success "All system requirements satisfied"
}

# Build CLI project
build_cli() {
    log "Building CLI project..."
    
    if [ ! -d "$CLI_PATH" ]; then
        error "CLI path not found: $CLI_PATH"
        return 1
    fi
    
    cd "$CLI_PATH"
    
    # Build release version
    if cargo build --release; then
        success "CLI build successful"
    else
        error "CLI build failed"
        return 1
    fi
    
    # Test basic CLI functionality
    if ./target/release/soul-collector --version; then
        success "CLI binary works correctly"
    else
        error "CLI binary test failed"
        return 1
    fi
    
    cd - > /dev/null
}

# Setup web project
setup_web() {
    log "Setting up web project..."
    
    if [ ! -d "$WEB_PATH" ]; then
        error "Web path not found: $WEB_PATH"
        return 1
    fi
    
    cd "$WEB_PATH"
    
    # Install dependencies
    if npm install; then
        success "Web dependencies installed"
    else
        error "Web dependency installation failed"
        return 1
    fi
    
    # Build WASM module
    if npm run build:wasm; then
        success "WASM build successful"
    else
        warning "WASM build failed - some tests may not work"
    fi
    
    cd - > /dev/null
}

# Start web development server
start_web_server() {
    log "Starting web development server..."
    
    cd "$WEB_PATH"
    
    # Start server in background
    npm run dev > /tmp/web-server.log 2>&1 &
    WEB_SERVER_PID=$!
    
    cd - > /dev/null
    
    # Wait for server to start
    log "Waiting for web server to start..."
    local attempts=0
    local max_attempts=30
    
    while [ $attempts -lt $max_attempts ]; do
        if curl -s http://localhost:5173 > /dev/null 2>&1; then
            success "Web server started successfully (PID: $WEB_SERVER_PID)"
            return 0
        fi
        
        sleep 1
        attempts=$((attempts + 1))
        
        if [ $((attempts % 5)) -eq 0 ]; then
            log "Still waiting for web server... (attempt $attempts/$max_attempts)"
        fi
    done
    
    error "Web server failed to start within $max_attempts seconds"
    if [ ! -z "$WEB_SERVER_PID" ]; then
        log "Web server log:"
        cat /tmp/web-server.log || true
    fi
    return 1
}

# Setup test environment
setup_test_env() {
    log "Setting up test environment..."
    
    # Create test directories
    mkdir -p output screenshots coverage
    
    # Install test dependencies
    if [ -f "package.json" ]; then
        if npm install; then
            success "Test dependencies installed"
        else
            error "Test dependency installation failed"
            return 1
        fi
    fi
    
    success "Test environment ready"
}

# Run specific test suite
run_test_suite() {
    local test_name=$1
    local test_file=$2
    
    log "Running $test_name tests..."
    
    if npm test -- "$test_file"; then
        success "$test_name tests passed"
        return 0
    else
        error "$test_name tests failed"
        return 1
    fi
}

# Run all test suites
run_all_tests() {
    log "Starting comprehensive E2E test suite..."
    
    local failed_tests=0
    local total_tests=4
    
    # Test 1: CLI Validation
    if run_test_suite "CLI Validation" "e2e/cli-validation.test.ts"; then
        success "✅ CLI validation tests passed"
    else
        error "❌ CLI validation tests failed"
        failed_tests=$((failed_tests + 1))
    fi
    
    # Test 2: Browser Automation (requires web server)
    if run_test_suite "Browser Automation" "e2e/browser-automation.test.ts"; then
        success "✅ Browser automation tests passed"
    else
        error "❌ Browser automation tests failed"
        failed_tests=$((failed_tests + 1))
    fi
    
    # Test 3: Integrated System Testing
    if run_test_suite "Integrated System" "e2e/integrated-system.test.ts"; then
        success "✅ Integrated system tests passed"
    else
        error "❌ Integrated system tests failed"
        failed_tests=$((failed_tests + 1))
    fi
    
    # Test 4: Cross-Platform and Error Scenarios
    if run_test_suite "Cross-Platform & Error Handling" "e2e/cross-platform-error.test.ts"; then
        success "✅ Cross-platform and error handling tests passed"
    else
        error "❌ Cross-platform and error handling tests failed"
        failed_tests=$((failed_tests + 1))
    fi
    
    # Summary
    log "Test Results Summary:"
    log "===================="
    log "Total test suites: $total_tests"
    log "Passed: $((total_tests - failed_tests))"
    log "Failed: $failed_tests"
    
    if [ $failed_tests -eq 0 ]; then
        success "🎉 All E2E tests passed!"
        return 0
    else
        error "💥 $failed_tests test suite(s) failed"
        return 1
    fi
}

# Generate test report
generate_report() {
    log "Generating test report..."
    
    local report_file="test-report-$(date +%Y%m%d-%H%M%S).md"
    
    cat > "$report_file" << EOF
# Soul Collector E2E Test Report

**Generated:** $(date)
**Environment:** $(uname -a)
**Node Version:** $(node --version 2>/dev/null || echo "Not available")
**Rust Version:** $(rustc --version 2>/dev/null || echo "Not available")

## Test Configuration

- CLI Path: $CLI_PATH
- Web Path: $WEB_PATH
- Test Timeout: ${TEST_TIMEOUT}s
- Web Server: http://localhost:5173

## Test Results

EOF
    
    if [ -f "coverage/coverage-summary.json" ]; then
        echo "## Coverage Report" >> "$report_file"
        echo "" >> "$report_file"
        echo "\`\`\`json" >> "$report_file"
        cat "coverage/coverage-summary.json" >> "$report_file"
        echo "\`\`\`" >> "$report_file"
        echo "" >> "$report_file"
    fi
    
    if [ -d "screenshots" ] && [ "$(ls -A screenshots)" ]; then
        echo "## Screenshots" >> "$report_file"
        echo "" >> "$report_file"
        for screenshot in screenshots/*.png; do
            if [ -f "$screenshot" ]; then
                echo "- ![$(basename "$screenshot")]($screenshot)" >> "$report_file"
            fi
        done
        echo "" >> "$report_file"
    fi
    
    success "Test report generated: $report_file"
}

# Main execution
main() {
    log "🚀 Starting Frankenstein Soul Collector E2E Test Suite"
    log "======================================================"
    
    # Parse command line arguments
    local test_type="all"
    if [ $# -gt 0 ]; then
        test_type=$1
    fi
    
    case $test_type in
        "cli")
            log "Running CLI tests only"
            check_requirements
            build_cli
            setup_test_env
            run_test_suite "CLI Validation" "e2e/cli-validation.test.ts"
            ;;
        "web")
            log "Running web tests only"
            check_requirements
            build_cli
            setup_web
            start_web_server
            setup_test_env
            run_test_suite "Browser Automation" "e2e/browser-automation.test.ts"
            ;;
        "integration")
            log "Running integration tests only"
            check_requirements
            build_cli
            setup_web
            start_web_server
            setup_test_env
            run_test_suite "Integrated System" "e2e/integrated-system.test.ts"
            ;;
        "error")
            log "Running error scenario tests only"
            check_requirements
            build_cli
            setup_test_env
            run_test_suite "Cross-Platform & Error Handling" "e2e/cross-platform-error.test.ts"
            ;;
        "all"|*)
            log "Running all E2E tests"
            check_requirements
            build_cli
            setup_web
            start_web_server
            setup_test_env
            
            if run_all_tests; then
                generate_report
                success "🎉 All tests completed successfully!"
                exit 0
            else
                generate_report
                error "💥 Some tests failed. Check the report for details."
                exit 1
            fi
            ;;
    esac
}

# Show usage information
show_usage() {
    echo "Usage: $0 [test_type]"
    echo ""
    echo "Test types:"
    echo "  all         - Run all E2E tests (default)"
    echo "  cli         - Run CLI validation tests only"
    echo "  web         - Run browser automation tests only"
    echo "  integration - Run integrated system tests only"
    echo "  error       - Run error scenario tests only"
    echo ""
    echo "Examples:"
    echo "  $0              # Run all tests"
    echo "  $0 cli          # Run only CLI tests"
    echo "  $0 web          # Run only web tests"
}

# Handle help flag
if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
    show_usage
    exit 0
fi

# Run main function
main "$@"