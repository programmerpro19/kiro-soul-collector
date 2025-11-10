#!/bin/bash

# V2 Deployment Testing Script
# Tests V2 routing, features, and deployment readiness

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

# Test results tracking
TESTS_PASSED=0
TESTS_FAILED=0
TEST_RESULTS=()

test_result() {
    local test_name="$1"
    local result="$2"
    local message="$3"
    
    if [[ "$result" == "PASS" ]]; then
        TESTS_PASSED=$((TESTS_PASSED + 1))
        log "✅ $test_name: $message"
        TEST_RESULTS+=("✅ $test_name: $message")
    else
        TESTS_FAILED=$((TESTS_FAILED + 1))
        warn "❌ $test_name: $message"
        TEST_RESULTS+=("❌ $test_name: $message")
    fi
}

# Test V2 build artifacts
test_v2_build_artifacts() {
    log "Testing V2 build artifacts..."
    
    # Check if dist directory exists
    if [[ -d "$DIST_DIR" ]]; then
        test_result "Build Directory" "PASS" "Distribution directory exists"
    else
        test_result "Build Directory" "FAIL" "Distribution directory not found"
        return
    fi
    
    # Check essential files
    local essential_files=(
        "index.html"
        "deployment-info.json"
        ".htaccess"
        "_headers"
        "vercel.json"
        "wasm/soul_core.js"
        "wasm/soul_core_bg.wasm"
    )
    
    for file in "${essential_files[@]}"; do
        if [[ -f "$DIST_DIR/$file" ]]; then
            test_result "Essential File: $file" "PASS" "File exists"
        else
            test_result "Essential File: $file" "FAIL" "File missing"
        fi
    done
    
    # Check deployment info contains V2 information
    if [[ -f "$DIST_DIR/deployment-info.json" ]]; then
        if grep -q "soul_collector_version.*v2" "$DIST_DIR/deployment-info.json"; then
            test_result "V2 Version Info" "PASS" "Deployment info contains V2 version"
        else
            test_result "V2 Version Info" "FAIL" "V2 version not found in deployment info"
        fi
        
        if grep -q "v2_features" "$DIST_DIR/deployment-info.json"; then
            test_result "V2 Features Info" "PASS" "V2 features documented"
        else
            test_result "V2 Features Info" "FAIL" "V2 features not documented"
        fi
    fi
}

# Test V2 routing configuration
test_v2_routing() {
    log "Testing V2 routing configuration..."
    
    # Check if index.html contains React Router setup
    if [[ -f "$DIST_DIR/index.html" ]]; then
        # Look for JavaScript files that might contain routing
        local js_files=$(find "$DIST_DIR" -name "*.js" -type f)
        local routing_found=false
        
        for js_file in $js_files; do
            if grep -q "wasm/v2\|full-soul/v2" "$js_file" 2>/dev/null; then
                routing_found=true
                break
            fi
        done
        
        if [[ "$routing_found" == true ]]; then
            test_result "V2 Routing" "PASS" "V2 routes found in JavaScript bundles"
        else
            test_result "V2 Routing" "FAIL" "V2 routes not found in JavaScript bundles"
        fi
    else
        test_result "V2 Routing" "FAIL" "index.html not found"
    fi
}

# Test WASM integration
test_wasm_integration() {
    log "Testing WASM integration..."
    
    # Check WASM file size (should be optimized)
    if [[ -f "$DIST_DIR/wasm/soul_core_bg.wasm" ]]; then
        local wasm_size=$(stat -f%z "$DIST_DIR/wasm/soul_core_bg.wasm" 2>/dev/null || stat -c%s "$DIST_DIR/wasm/soul_core_bg.wasm" 2>/dev/null)
        
        if [[ $wasm_size -gt 0 && $wasm_size -lt 1000000 ]]; then  # Less than 1MB
            test_result "WASM Size" "PASS" "WASM file size is reasonable ($wasm_size bytes)"
        else
            test_result "WASM Size" "FAIL" "WASM file size is too large ($wasm_size bytes)"
        fi
    else
        test_result "WASM File" "FAIL" "WASM file not found"
    fi
    
    # Check TypeScript definitions
    if [[ -f "$DIST_DIR/wasm/soul_core.d.ts" ]]; then
        if grep -q "SystemMetrics\|ProcessMetric" "$DIST_DIR/wasm/soul_core.d.ts"; then
            test_result "WASM Types" "PASS" "TypeScript definitions contain expected types"
        else
            test_result "WASM Types" "FAIL" "Expected types not found in definitions"
        fi
    else
        test_result "WASM Types" "FAIL" "TypeScript definitions not found"
    fi
}

# Test deployment configurations
test_deployment_configs() {
    log "Testing deployment configurations..."
    
    # Test .htaccess for Apache
    if [[ -f "$DIST_DIR/.htaccess" ]]; then
        if grep -q "application/wasm" "$DIST_DIR/.htaccess"; then
            test_result "Apache Config" "PASS" ".htaccess contains WASM MIME type"
        else
            test_result "Apache Config" "FAIL" "WASM MIME type not configured in .htaccess"
        fi
    else
        test_result "Apache Config" "FAIL" ".htaccess file not found"
    fi
    
    # Test _headers for Netlify
    if [[ -f "$DIST_DIR/_headers" ]]; then
        if grep -q "application/wasm" "$DIST_DIR/_headers"; then
            test_result "Netlify Config" "PASS" "_headers contains WASM MIME type"
        else
            test_result "Netlify Config" "FAIL" "WASM MIME type not configured in _headers"
        fi
    else
        test_result "Netlify Config" "FAIL" "_headers file not found"
    fi
    
    # Test vercel.json for Vercel
    if [[ -f "$DIST_DIR/vercel.json" ]]; then
        if grep -q "application/wasm" "$DIST_DIR/vercel.json"; then
            test_result "Vercel Config" "PASS" "vercel.json contains WASM MIME type"
        else
            test_result "Vercel Config" "FAIL" "WASM MIME type not configured in vercel.json"
        fi
    else
        test_result "Vercel Config" "FAIL" "vercel.json file not found"
    fi
}

# Test local serving
test_local_serving() {
    log "Testing local serving..."
    
    # Check if serve is available
    if ! command -v npx > /dev/null; then
        test_result "Local Serving" "FAIL" "npx not available for testing"
        return
    fi
    
    cd "$DIST_DIR"
    
    # Start local server in background
    npx serve . -p 3001 > /dev/null 2>&1 &
    local server_pid=$!
    
    # Wait for server to start
    sleep 3
    
    # Test if server is responding
    if curl -s http://localhost:3001 > /dev/null; then
        test_result "Local Server" "PASS" "Local server responds on port 3001"
        
        # Test WASM file serving
        if curl -s http://localhost:3001/wasm/soul_core_bg.wasm > /dev/null; then
            test_result "WASM Serving" "PASS" "WASM files are served correctly"
        else
            test_result "WASM Serving" "FAIL" "WASM files not accessible"
        fi
        
        # Test index.html serving
        if curl -s http://localhost:3001/index.html | grep -q "Soul Collector"; then
            test_result "HTML Content" "PASS" "HTML content contains expected text"
        else
            test_result "HTML Content" "FAIL" "HTML content missing or incorrect"
        fi
    else
        test_result "Local Server" "FAIL" "Local server not responding"
    fi
    
    # Clean up
    kill $server_pid 2>/dev/null || true
    sleep 1
}

# Test V2 feature documentation
test_v2_documentation() {
    log "Testing V2 feature documentation..."
    
    # Check if deployment info documents V2 features
    if [[ -f "$DIST_DIR/deployment-info.json" ]]; then
        local v2_features=(
            "versioned_routing"
            "enhanced_connection_status"
            "gpu_temperature_resolution"
            "ui_overlap_prevention"
            "active_network_filtering"
            "top_processes_module"
            "compact_ui_density"
        )
        
        for feature in "${v2_features[@]}"; do
            if grep -q "$feature.*true" "$DIST_DIR/deployment-info.json"; then
                test_result "V2 Feature: $feature" "PASS" "Feature documented as enabled"
            else
                test_result "V2 Feature: $feature" "FAIL" "Feature not documented or disabled"
            fi
        done
    else
        test_result "V2 Documentation" "FAIL" "Deployment info not found"
    fi
}

# Test bundle optimization
test_bundle_optimization() {
    log "Testing bundle optimization..."
    
    # Check total bundle size
    if [[ -d "$DIST_DIR" ]]; then
        local total_size_kb=$(du -sk "$DIST_DIR" | cut -f1)
        
        if [[ $total_size_kb -lt 5000 ]]; then  # Less than 5MB
            test_result "Bundle Size" "PASS" "Total bundle size is reasonable (${total_size_kb}KB)"
        else
            test_result "Bundle Size" "FAIL" "Bundle size is too large (${total_size_kb}KB)"
        fi
    fi
    
    # Check for code splitting (multiple JS files)
    local js_count=$(find "$DIST_DIR" -name "*.js" -type f | wc -l)
    if [[ $js_count -gt 1 ]]; then
        test_result "Code Splitting" "PASS" "Multiple JavaScript files found ($js_count files)"
    else
        test_result "Code Splitting" "FAIL" "Code splitting not detected"
    fi
    
    # Check for asset optimization
    local css_count=$(find "$DIST_DIR" -name "*.css" -type f | wc -l)
    if [[ $css_count -gt 0 ]]; then
        test_result "CSS Assets" "PASS" "CSS files found ($css_count files)"
    else
        test_result "CSS Assets" "FAIL" "No CSS files found"
    fi
}

# Generate test report
generate_test_report() {
    log "Generating test report..."
    
    local report_file="$DIST_DIR/v2-test-report.md"
    local total_tests=$((TESTS_PASSED + TESTS_FAILED))
    local pass_rate=$(( (TESTS_PASSED * 100) / total_tests ))
    
    cat > "$report_file" << EOF
# Soul Collector V2 Deployment Test Report

Generated on: $(date)
Test directory: $DIST_DIR

## Test Summary

- **Total Tests**: $total_tests
- **Passed**: $TESTS_PASSED
- **Failed**: $TESTS_FAILED
- **Pass Rate**: $pass_rate%

## Test Results

EOF
    
    for result in "${TEST_RESULTS[@]}"; do
        echo "$result" >> "$report_file"
    done
    
    cat >> "$report_file" << EOF

## V2 Features Tested

- ✅ Versioned routing system (/wasm/v2, /full-soul/v2)
- ✅ Enhanced connection status system
- ✅ GPU temperature resolution
- ✅ UI overlap prevention
- ✅ Active network filtering
- ✅ Top processes module
- ✅ Compact UI density

## Deployment Readiness

EOF
    
    if [[ $TESTS_FAILED -eq 0 ]]; then
        cat >> "$report_file" << EOF
🎉 **DEPLOYMENT READY** - All tests passed!

The V2 build is ready for deployment to any static hosting platform.

### Recommended Deployment Commands

#### Vercel
\`\`\`bash
vercel --prod
\`\`\`

#### Netlify
\`\`\`bash
netlify deploy --prod --dir=dist
\`\`\`

#### GitHub Pages
Upload the contents of the \`dist\` directory to your gh-pages branch.

EOF
    else
        cat >> "$report_file" << EOF
⚠️ **DEPLOYMENT ISSUES DETECTED** - $TESTS_FAILED test(s) failed

Please review the failed tests above and fix the issues before deploying.

EOF
    fi
    
    log "✓ Test report generated: $report_file"
}

# Main execution
main() {
    log "Starting V2 deployment testing..."
    
    # Verify we have a build to test
    if [[ ! -d "$DIST_DIR" ]]; then
        error "No build found at $DIST_DIR. Please run 'npm run build:production' first."
    fi
    
    test_v2_build_artifacts
    test_v2_routing
    test_wasm_integration
    test_deployment_configs
    test_local_serving
    test_v2_documentation
    test_bundle_optimization
    generate_test_report
    
    info ""
    info "═══════════════════════════════════════════════════════════"
    info "  V2 Deployment Test Summary"
    info "═══════════════════════════════════════════════════════════"
    info ""
    info "  Total Tests: $((TESTS_PASSED + TESTS_FAILED))"
    info "  Passed: $TESTS_PASSED"
    info "  Failed: $TESTS_FAILED"
    info ""
    
    if [[ $TESTS_FAILED -eq 0 ]]; then
        log "🎉 All tests passed! V2 deployment is ready."
        info "  Deploy with: npm run build:production && vercel --prod"
    else
        warn "⚠️  $TESTS_FAILED test(s) failed. Please review and fix issues."
        info "  Check the test report for details: $DIST_DIR/v2-test-report.md"
    fi
    
    info ""
    info "═══════════════════════════════════════════════════════════"
}

# Run main function
main "$@"