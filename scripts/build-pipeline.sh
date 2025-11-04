#!/bin/bash

# Soul Collector - Build Pipeline Coordination Script
# Orchestrates the complete build process with proper error handling and validation

set -e  # Exit on any error

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
BUILD_TIMEOUT=300  # 5 minutes
PARALLEL_JOBS=4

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

print_success() {
    echo -e "${GREEN}🎉 $1${NC}"
}

print_step() {
    echo -e "${CYAN}📋 $1${NC}"
}

# Function to run command with timeout
run_with_timeout() {
    local timeout=$1
    shift
    local cmd="$@"
    
    # Check if timeout command is available (Linux) or use gtimeout (macOS with coreutils)
    if command -v timeout >/dev/null 2>&1; then
        if timeout "$timeout" bash -c "$cmd"; then
            return 0
        else
            local exit_code=$?
            if [ $exit_code -eq 124 ]; then
                print_error "Command timed out after ${timeout}s: $cmd"
            else
                print_error "Command failed with exit code $exit_code: $cmd"
            fi
            return $exit_code
        fi
    elif command -v gtimeout >/dev/null 2>&1; then
        if gtimeout "$timeout" bash -c "$cmd"; then
            return 0
        else
            local exit_code=$?
            if [ $exit_code -eq 124 ]; then
                print_error "Command timed out after ${timeout}s: $cmd"
            else
                print_error "Command failed with exit code $exit_code: $cmd"
            fi
            return $exit_code
        fi
    else
        # Fallback: run without timeout on macOS
        print_warning "timeout command not available, running without timeout"
        if bash -c "$cmd"; then
            return 0
        else
            local exit_code=$?
            print_error "Command failed with exit code $exit_code: $cmd"
            return $exit_code
        fi
    fi
}

# Function to validate environment
validate_environment() {
    print_step "Validating build environment..."
    
    # Check required tools
    local required_tools=("cargo" "rustc" "wasm-pack" "node" "npm")
    local missing_tools=()
    
    for tool in "${required_tools[@]}"; do
        if ! command -v "$tool" >/dev/null 2>&1; then
            missing_tools+=("$tool")
        fi
    done
    
    if [ ${#missing_tools[@]} -gt 0 ]; then
        print_error "Missing required tools: ${missing_tools[*]}"
        return 1
    fi
    
    # Check versions
    print_info "Tool versions:"
    echo "  • Rust: $(rustc --version)"
    echo "  • Cargo: $(cargo --version)"
    echo "  • wasm-pack: $(wasm-pack --version)"
    echo "  • Node.js: $(node --version)"
    echo "  • npm: $(npm --version)"
    
    # Check WASM target
    if ! rustup target list --installed | grep -q "wasm32-unknown-unknown"; then
        print_warning "WASM target not installed, installing..."
        rustup target add wasm32-unknown-unknown
        print_status "WASM target installed"
    fi
    
    print_status "Environment validation"
    return 0
}

# Function to clean build artifacts
clean_build_artifacts() {
    print_step "Cleaning build artifacts..."
    
    # Clean Rust artifacts
    if [ -d "soul-core-cli/target" ]; then
        cd soul-core-cli
        cargo clean
        cd ..
        print_info "Cleaned Rust build artifacts"
    fi
    
    # Clean WASM artifacts
    if [ -d "soul-collector-web/wasm-bridge/pkg" ]; then
        rm -rf soul-collector-web/wasm-bridge/pkg
        print_info "Cleaned WASM artifacts"
    fi
    
    # Clean web artifacts
    cd soul-collector-web
    if [ -f "package.json" ]; then
        npm run clean >/dev/null 2>&1 || true
        print_info "Cleaned web artifacts"
    fi
    cd ..
    
    print_status "Build artifacts cleaned"
    return 0
}

# Function to build Rust CLI
build_rust_cli() {
    print_step "Building Rust CLI..."
    
    cd soul-core-cli
    
    # Build with timeout
    if run_with_timeout $BUILD_TIMEOUT "cargo build --release"; then
        print_status "Rust CLI build"
    else
        print_error "Rust CLI build failed"
        cd ..
        return 1
    fi
    
    # Verify binary exists
    if [ -f "target/release/soul-collector" ]; then
        local binary_size=$(stat -f%z "target/release/soul-collector" 2>/dev/null || stat -c%s "target/release/soul-collector" 2>/dev/null)
        print_info "CLI binary size: ${binary_size} bytes"
    else
        print_error "CLI binary not found after build"
        cd ..
        return 1
    fi
    
    cd ..
    return 0
}

# Function to build WASM module
build_wasm_module() {
    print_step "Building WASM module..."
    
    cd soul-core-cli
    
    # Build WASM with timeout
    local wasm_cmd="wasm-pack build --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm"
    if [ "$1" = "dev" ]; then
        wasm_cmd="wasm-pack build --dev --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm"
    fi
    
    if run_with_timeout $BUILD_TIMEOUT "$wasm_cmd"; then
        print_status "WASM module build"
    else
        print_error "WASM module build failed"
        cd ..
        return 1
    fi
    
    cd ..
    
    # Validate WASM output
    local wasm_dir="soul-collector-web/wasm-bridge/pkg"
    local expected_files=("soul_core.js" "soul_core_bg.wasm" "soul_core.d.ts" "package.json")
    
    for file in "${expected_files[@]}"; do
        if [ ! -f "$wasm_dir/$file" ]; then
            print_error "Missing WASM file: $file"
            return 1
        fi
    done
    
    local wasm_size=$(stat -f%z "$wasm_dir/soul_core_bg.wasm" 2>/dev/null || stat -c%s "$wasm_dir/soul_core_bg.wasm" 2>/dev/null)
    print_info "WASM module size: ${wasm_size} bytes"
    
    return 0
}

# Function to install web dependencies
install_web_dependencies() {
    print_step "Installing web dependencies..."
    
    cd soul-collector-web
    
    # Install root dependencies
    if run_with_timeout $BUILD_TIMEOUT "npm install"; then
        print_info "Root dependencies installed"
    else
        print_error "Failed to install root dependencies"
        cd ..
        return 1
    fi
    
    # Install workspace dependencies
    if run_with_timeout $BUILD_TIMEOUT "npm run install:all"; then
        print_status "Web dependencies installed"
    else
        print_error "Failed to install workspace dependencies"
        cd ..
        return 1
    fi
    
    cd ..
    return 0
}

# Function to build TypeScript bridge
build_typescript_bridge() {
    print_step "Building TypeScript bridge..."
    
    cd soul-collector-web/wasm-bridge
    
    # Type check first
    if run_with_timeout $BUILD_TIMEOUT "npm run type-check"; then
        print_info "TypeScript type check passed"
    else
        print_error "TypeScript type check failed"
        cd ../..
        return 1
    fi
    
    # Build TypeScript
    if run_with_timeout $BUILD_TIMEOUT "npm run build:ts"; then
        print_status "TypeScript bridge build"
    else
        print_error "TypeScript bridge build failed"
        cd ../..
        return 1
    fi
    
    # Verify build output
    if [ ! -d "dist" ] || [ ! -f "dist/index.js" ]; then
        print_error "TypeScript build output not found"
        cd ../..
        return 1
    fi
    
    cd ../..
    return 0
}

# Function to build React UI
build_react_ui() {
    print_step "Building React UI..."
    
    cd soul-collector-web/ui
    
    # Type check first
    if run_with_timeout $BUILD_TIMEOUT "npm run type-check"; then
        print_info "React TypeScript check passed"
    else
        print_error "React TypeScript check failed"
        cd ../..
        return 1
    fi
    
    # Build React app
    if run_with_timeout $BUILD_TIMEOUT "npm run build"; then
        print_status "React UI build"
    else
        print_error "React UI build failed"
        cd ../..
        return 1
    fi
    
    # Verify build output
    if [ ! -d "dist" ] || [ ! -f "dist/index.html" ]; then
        print_error "React build output not found"
        cd ../..
        return 1
    fi
    
    local dist_size=$(du -sh dist | cut -f1)
    print_info "React build size: $dist_size"
    
    cd ../..
    return 0
}

# Function to run tests
run_tests() {
    print_step "Running tests..."
    
    local test_failures=0
    
    # Rust tests
    print_info "Running Rust tests..."
    cd soul-core-cli
    if run_with_timeout $BUILD_TIMEOUT "cargo test"; then
        print_info "Rust tests passed"
    else
        print_error "Rust tests failed"
        test_failures=$((test_failures + 1))
    fi
    cd ..
    
    # TypeScript bridge tests
    print_info "Running TypeScript bridge tests..."
    cd soul-collector-web/wasm-bridge
    if run_with_timeout $BUILD_TIMEOUT "npm test"; then
        print_info "Bridge tests passed"
    else
        print_error "Bridge tests failed"
        test_failures=$((test_failures + 1))
    fi
    cd ../..
    
    # React UI tests
    print_info "Running React UI tests..."
    cd soul-collector-web/ui
    if run_with_timeout $BUILD_TIMEOUT "npm test"; then
        print_info "UI tests passed"
    else
        print_error "UI tests failed"
        test_failures=$((test_failures + 1))
    fi
    cd ../..
    
    if [ $test_failures -eq 0 ]; then
        print_status "All tests passed"
        return 0
    else
        print_error "$test_failures test suite(s) failed"
        return 1
    fi
}

# Function to validate final build
validate_final_build() {
    print_step "Validating final build..."
    
    # Run comprehensive validation
    if ./scripts/validate-build.sh >/dev/null 2>&1; then
        print_status "Build validation passed"
        return 0
    else
        print_error "Build validation failed"
        return 1
    fi
}

# Function to run development build
build_development() {
    echo "🔮 SOUL COLLECTOR - Development Build Pipeline"
    echo "════════════════════════════════════════════════════════════════"
    
    local start_time=$(date +%s)
    
    validate_environment || return 1
    clean_build_artifacts || return 1
    build_wasm_module "dev" || return 1
    install_web_dependencies || return 1
    build_typescript_bridge || return 1
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    echo ""
    print_success "Development build completed in ${duration}s"
    echo ""
    print_info "Next steps:"
    echo "  • Start development: npm run dev"
    echo "  • Start with hot reload: npm run dev:watch"
    echo "  • Validate build: npm run validate:dev"
    
    return 0
}

# Function to run production build
build_production() {
    echo "🔮 SOUL COLLECTOR - Production Build Pipeline"
    echo "════════════════════════════════════════════════════════════════"
    
    local start_time=$(date +%s)
    
    validate_environment || return 1
    clean_build_artifacts || return 1
    build_rust_cli || return 1
    build_wasm_module "prod" || return 1
    install_web_dependencies || return 1
    build_typescript_bridge || return 1
    build_react_ui || return 1
    run_tests || return 1
    validate_final_build || return 1
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    echo ""
    print_success "Production build completed in ${duration}s"
    echo ""
    print_info "Build artifacts:"
    echo "  • CLI binary: soul-core-cli/target/release/soul-collector"
    echo "  • WASM module: soul-collector-web/wasm-bridge/pkg/"
    echo "  • Web app: soul-collector-web/ui/dist/"
    
    return 0
}

# Function to run CI build
build_ci() {
    echo "🔮 SOUL COLLECTOR - CI Build Pipeline"
    echo "════════════════════════════════════════════════════════════════"
    
    # Set CI-specific environment
    export CI=true
    export NODE_ENV=production
    
    # Run production build with stricter validation
    build_production
}

# Main command handling
case "$1" in
    "dev"|"development")
        build_development
        ;;
    "prod"|"production")
        build_production
        ;;
    "ci")
        build_ci
        ;;
    "clean")
        clean_build_artifacts
        ;;
    "validate")
        validate_environment
        ;;
    *)
        echo "🔮 Soul Collector Build Pipeline"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  dev        - Development build (WASM + bridge only)"
        echo "  prod       - Production build (full pipeline with tests)"
        echo "  ci         - CI build (production with strict validation)"
        echo "  clean      - Clean all build artifacts"
        echo "  validate   - Validate build environment"
        echo ""
        echo "Examples:"
        echo "  $0 dev         # Quick development build"
        echo "  $0 prod        # Full production build"
        echo "  $0 clean       # Clean everything"
        echo ""
        echo "Build pipeline stages:"
        echo "  1. Environment validation"
        echo "  2. Artifact cleanup"
        echo "  3. Rust CLI build (prod only)"
        echo "  4. WASM module compilation"
        echo "  5. Web dependency installation"
        echo "  6. TypeScript bridge build"
        echo "  7. React UI build (prod only)"
        echo "  8. Test execution (prod only)"
        echo "  9. Final validation (prod only)"
        ;;
esac