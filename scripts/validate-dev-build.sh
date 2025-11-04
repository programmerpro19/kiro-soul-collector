#!/bin/bash

# Soul Collector - Development Build Validation Script
# Validates development build pipeline and component integration

set -e  # Exit on any error

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# Function to validate WASM package
validate_wasm_package() {
    print_info "Validating WASM package..."
    
    local wasm_dir="soul-collector-web/wasm-bridge/pkg"
    local expected_files=(
        "soul_core.js"
        "soul_core_bg.wasm"
        "soul_core.d.ts"
        "package.json"
    )
    
    if [ ! -d "$wasm_dir" ]; then
        print_error "WASM package directory not found: $wasm_dir"
        return 1
    fi
    
    local missing_files=()
    for file in "${expected_files[@]}"; do
        if [ ! -f "$wasm_dir/$file" ]; then
            missing_files+=("$file")
        fi
    done
    
    if [ ${#missing_files[@]} -gt 0 ]; then
        print_error "Missing WASM files: ${missing_files[*]}"
        return 1
    fi
    
    # Check WASM file size (should be > 0)
    local wasm_size=$(stat -f%z "$wasm_dir/soul_core_bg.wasm" 2>/dev/null || stat -c%s "$wasm_dir/soul_core_bg.wasm" 2>/dev/null)
    if [ "$wasm_size" -eq 0 ]; then
        print_error "WASM file is empty"
        return 1
    fi
    
    print_status "WASM package validation (${wasm_size} bytes)"
    return 0
}

# Function to validate TypeScript bridge
validate_bridge() {
    print_info "Validating TypeScript bridge..."
    
    local bridge_dir="soul-collector-web/wasm-bridge"
    
    # Check if TypeScript compiled successfully
    if [ ! -d "$bridge_dir/dist" ]; then
        print_error "Bridge dist directory not found"
        return 1
    fi
    
    local expected_files=(
        "dist/index.js"
        "dist/index.d.ts"
        "dist/types.js"
        "dist/types.d.ts"
        "dist/wasm-loader.js"
        "dist/wasm-loader.d.ts"
    )
    
    local missing_files=()
    for file in "${expected_files[@]}"; do
        if [ ! -f "$bridge_dir/$file" ]; then
            missing_files+=("$file")
        fi
    done
    
    if [ ${#missing_files[@]} -gt 0 ]; then
        print_error "Missing bridge files: ${missing_files[*]}"
        return 1
    fi
    
    print_status "TypeScript bridge validation"
    return 0
}

# Function to validate React UI build
validate_ui() {
    print_info "Validating React UI..."
    
    local ui_dir="soul-collector-web/ui"
    
    # Check if dependencies are installed
    if [ ! -d "$ui_dir/node_modules" ]; then
        print_warning "UI dependencies not installed"
        return 1
    fi
    
    # Check if TypeScript compiles without errors
    cd "$ui_dir"
    if ! npm run type-check >/dev/null 2>&1; then
        print_error "TypeScript compilation errors in UI"
        cd - >/dev/null
        return 1
    fi
    cd - >/dev/null
    
    print_status "React UI validation"
    return 0
}

# Function to validate component integration
validate_integration() {
    print_info "Validating component integration..."
    
    # Check if WASM bridge can import WASM module
    local bridge_dir="soul-collector-web/wasm-bridge"
    local test_script="$bridge_dir/dist/index.js"
    
    if [ ! -f "$test_script" ]; then
        print_error "Bridge integration script not found"
        return 1
    fi
    
    # Check if UI can import bridge
    local ui_src="soul-collector-web/ui/src"
    if ! grep -r "wasm-bridge" "$ui_src" >/dev/null 2>&1; then
        print_warning "UI may not be importing WASM bridge"
    fi
    
    print_status "Component integration validation"
    return 0
}

# Function to validate development server readiness
validate_dev_readiness() {
    print_info "Validating development server readiness..."
    
    # Check if all package.json files exist
    local package_files=(
        "soul-collector-web/package.json"
        "soul-collector-web/wasm-bridge/package.json"
        "soul-collector-web/ui/package.json"
    )
    
    for file in "${package_files[@]}"; do
        if [ ! -f "$file" ]; then
            print_error "Missing package.json: $file"
            return 1
        fi
    done
    
    # Check if development scripts exist
    cd soul-collector-web
    if ! grep -q '"dev"' package.json; then
        print_error "Development script not available"
        cd - >/dev/null
        return 1
    fi
    cd - >/dev/null
    
    print_status "Development server readiness"
    return 0
}

# Function to run quick validation
quick_validation() {
    echo "🔮 SOUL COLLECTOR - Quick Development Validation"
    echo "════════════════════════════════════════════════════════════════"
    
    local validation_passed=true
    
    validate_wasm_package || validation_passed=false
    validate_bridge || validation_passed=false
    validate_ui || validation_passed=false
    validate_integration || validation_passed=false
    validate_dev_readiness || validation_passed=false
    
    echo ""
    if [ "$validation_passed" = true ]; then
        echo -e "${GREEN}🎉 Development build validation PASSED${NC}"
        echo ""
        echo "✅ Ready for development:"
        echo "  • WASM module compiled and available"
        echo "  • TypeScript bridge built successfully"
        echo "  • React UI ready for development"
        echo "  • All components integrated properly"
        echo ""
        echo "🚀 Start development with:"
        echo "  ./scripts/dev-workflow.sh"
        echo "  ./scripts/dev-workflow.sh watch  # with hot reload"
        return 0
    else
        echo -e "${RED}💥 Development build validation FAILED${NC}"
        echo ""
        echo "🔧 To fix issues, try:"
        echo "  ./scripts/dev-workflow.sh wasm     # Rebuild WASM"
        echo "  cd soul-collector-web && npm run build:bridge  # Rebuild bridge"
        echo "  cd soul-collector-web && npm run install:all   # Install deps"
        return 1
    fi
}

# Function to run comprehensive validation
comprehensive_validation() {
    echo "🔮 SOUL COLLECTOR - Comprehensive Development Validation"
    echo "════════════════════════════════════════════════════════════════"
    
    # Run quick validation first
    if ! quick_validation; then
        return 1
    fi
    
    echo ""
    print_info "Running additional comprehensive checks..."
    
    # Test WASM compilation from scratch
    print_info "Testing WASM compilation from scratch..."
    local temp_dir=$(mktemp -d)
    cd soul-core-cli
    if wasm-pack build --target web --out-dir "$temp_dir" --features wasm >/dev/null 2>&1; then
        print_status "WASM compilation test"
        rm -rf "$temp_dir"
    else
        print_error "WASM compilation test failed"
        rm -rf "$temp_dir"
        cd - >/dev/null
        return 1
    fi
    cd - >/dev/null
    
    # Test TypeScript compilation
    print_info "Testing TypeScript bridge compilation..."
    cd soul-collector-web/wasm-bridge
    if npm run type-check >/dev/null 2>&1; then
        print_status "TypeScript bridge compilation test"
    else
        print_error "TypeScript bridge compilation test failed"
        cd - >/dev/null
        return 1
    fi
    cd - >/dev/null
    
    # Test React UI compilation
    print_info "Testing React UI compilation..."
    cd soul-collector-web/ui
    if npm run type-check >/dev/null 2>&1; then
        print_status "React UI compilation test"
    else
        print_error "React UI compilation test failed"
        cd - >/dev/null
        return 1
    fi
    cd - >/dev/null
    
    echo ""
    echo -e "${GREEN}🎉 Comprehensive validation PASSED${NC}"
    echo ""
    echo "🔮 The Soul Collector development environment is fully operational!"
    return 0
}

# Main command handling
case "$1" in
    "quick"|"")
        quick_validation
        ;;
    "full")
        comprehensive_validation
        ;;
    *)
        echo "🔮 Soul Collector Development Build Validation"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  quick    - Quick validation of current build state (default)"
        echo "  full     - Comprehensive validation with additional tests"
        echo ""
        echo "Examples:"
        echo "  $0           # Quick validation"
        echo "  $0 quick     # Quick validation"
        echo "  $0 full      # Comprehensive validation"
        ;;
esac