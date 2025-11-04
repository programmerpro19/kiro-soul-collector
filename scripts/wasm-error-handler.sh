#!/bin/bash

# Soul Collector - WASM Compilation Error Handler
# Provides detailed error analysis and recovery suggestions for WASM build failures

set -e  # Exit on any error

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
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

print_suggestion() {
    echo -e "${CYAN}💡 $1${NC}"
}

# Function to check prerequisites
check_prerequisites() {
    print_info "Checking WASM build prerequisites..."
    
    local missing_tools=()
    
    # Check Rust
    if ! command -v rustc >/dev/null 2>&1; then
        missing_tools+=("rustc")
    fi
    
    # Check Cargo
    if ! command -v cargo >/dev/null 2>&1; then
        missing_tools+=("cargo")
    fi
    
    # Check wasm-pack
    if ! command -v wasm-pack >/dev/null 2>&1; then
        missing_tools+=("wasm-pack")
    fi
    
    if [ ${#missing_tools[@]} -gt 0 ]; then
        print_error "Missing required tools: ${missing_tools[*]}"
        echo ""
        print_suggestion "Install missing tools:"
        for tool in "${missing_tools[@]}"; do
            case $tool in
                "rustc"|"cargo")
                    echo "  • Rust: curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh"
                    ;;
                "wasm-pack")
                    echo "  • wasm-pack: curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh"
                    ;;
            esac
        done
        return 1
    fi
    
    print_status "Prerequisites check"
    return 0
}

# Function to check Rust toolchain
check_rust_toolchain() {
    print_info "Checking Rust toolchain configuration..."
    
    cd soul-core-cli
    
    # Check if wasm32 target is installed
    if ! rustup target list --installed | grep -q "wasm32-unknown-unknown"; then
        print_warning "WASM target not installed"
        print_suggestion "Install WASM target: rustup target add wasm32-unknown-unknown"
        
        # Try to install automatically
        if rustup target add wasm32-unknown-unknown >/dev/null 2>&1; then
            print_status "WASM target installed automatically"
        else
            print_error "Failed to install WASM target automatically"
            cd - >/dev/null
            return 1
        fi
    fi
    
    # Check Rust version
    local rust_version=$(rustc --version | cut -d' ' -f2)
    print_info "Rust version: $rust_version"
    
    # Check if rust-toolchain.toml exists and is valid
    if [ -f "rust-toolchain.toml" ]; then
        print_status "rust-toolchain.toml found"
    else
        print_warning "rust-toolchain.toml not found"
        print_suggestion "Create rust-toolchain.toml for consistent builds"
    fi
    
    cd - >/dev/null
    print_status "Rust toolchain check"
    return 0
}

# Function to check Cargo configuration
check_cargo_config() {
    print_info "Checking Cargo configuration..."
    
    cd soul-core-cli
    
    # Check Cargo.toml
    if [ ! -f "Cargo.toml" ]; then
        print_error "Cargo.toml not found"
        cd - >/dev/null
        return 1
    fi
    
    # Check for WASM-specific configuration
    if grep -q "wasm-bindgen" Cargo.toml; then
        print_status "wasm-bindgen dependency found"
    else
        print_error "wasm-bindgen dependency not found in Cargo.toml"
        cd - >/dev/null
        return 1
    fi
    
    # Check for required features
    if grep -q "features.*wasm" Cargo.toml; then
        print_status "WASM feature configuration found"
    else
        print_warning "WASM feature configuration not found"
        print_suggestion "Add [features] section with wasm feature in Cargo.toml"
    fi
    
    # Check crate type
    if grep -q "crate-type.*cdylib" Cargo.toml; then
        print_status "cdylib crate type configured"
    else
        print_error "cdylib crate type not configured"
        print_suggestion "Add crate-type = [\"cdylib\", \"rlib\"] to [lib] section"
        cd - >/dev/null
        return 1
    fi
    
    cd - >/dev/null
    return 0
}

# Function to analyze build errors
analyze_build_error() {
    local error_log="$1"
    
    print_info "Analyzing WASM build errors..."
    
    if [ ! -f "$error_log" ]; then
        print_warning "No error log provided, performing live error analysis"
        return 0
    fi
    
    # Common error patterns and solutions
    if grep -q "could not find.*wasm32-unknown-unknown" "$error_log"; then
        print_error "WASM target not installed"
        print_suggestion "Run: rustup target add wasm32-unknown-unknown"
        return 1
    fi
    
    if grep -q "wasm-bindgen.*not found" "$error_log"; then
        print_error "wasm-bindgen not found"
        print_suggestion "Install wasm-pack: curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh"
        return 1
    fi
    
    if grep -q "feature.*wasm.*not found" "$error_log"; then
        print_error "WASM feature not defined"
        print_suggestion "Add wasm feature to Cargo.toml [features] section"
        return 1
    fi
    
    if grep -q "linking with.*failed" "$error_log"; then
        print_error "Linking failed"
        print_suggestion "Check for incompatible dependencies or missing system libraries"
        return 1
    fi
    
    if grep -q "memory access out of bounds" "$error_log"; then
        print_error "Memory access error"
        print_suggestion "Check for unsafe code or buffer overflows in Rust code"
        return 1
    fi
    
    print_info "No specific error patterns detected, check full error log"
    return 0
}

# Function to attempt automatic fixes
attempt_fixes() {
    print_info "Attempting automatic fixes..."
    
    local fixes_applied=0
    
    # Fix 1: Install WASM target if missing
    cd soul-core-cli
    if ! rustup target list --installed | grep -q "wasm32-unknown-unknown"; then
        print_info "Installing WASM target..."
        if rustup target add wasm32-unknown-unknown >/dev/null 2>&1; then
            print_status "WASM target installed"
            fixes_applied=$((fixes_applied + 1))
        else
            print_error "Failed to install WASM target"
        fi
    fi
    
    # Fix 2: Update wasm-pack if old version
    local wasm_pack_version=$(wasm-pack --version 2>/dev/null | cut -d' ' -f2 || echo "unknown")
    if [ "$wasm_pack_version" != "unknown" ]; then
        print_info "wasm-pack version: $wasm_pack_version"
        # Could add version checking logic here
    fi
    
    # Fix 3: Clean build artifacts
    print_info "Cleaning build artifacts..."
    if cargo clean >/dev/null 2>&1; then
        print_status "Build artifacts cleaned"
        fixes_applied=$((fixes_applied + 1))
    fi
    
    cd - >/dev/null
    
    if [ $fixes_applied -gt 0 ]; then
        print_status "Applied $fixes_applied automatic fixes"
        return 0
    else
        print_info "No automatic fixes applied"
        return 1
    fi
}

# Function to run diagnostic build
run_diagnostic_build() {
    print_info "Running diagnostic WASM build..."
    
    cd soul-core-cli
    
    # Create temporary error log
    local error_log=$(mktemp)
    
    # Attempt build with verbose output
    if wasm-pack build --dev --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm 2>"$error_log"; then
        print_status "Diagnostic build succeeded"
        rm -f "$error_log"
        cd - >/dev/null
        return 0
    else
        print_error "Diagnostic build failed"
        echo ""
        print_info "Error details:"
        echo "────────────────────────────────────────────────────────────────"
        cat "$error_log"
        echo "────────────────────────────────────────────────────────────────"
        echo ""
        
        # Analyze the error
        analyze_build_error "$error_log"
        
        rm -f "$error_log"
        cd - >/dev/null
        return 1
    fi
}

# Function to provide recovery suggestions
provide_recovery_suggestions() {
    echo ""
    print_info "Recovery suggestions:"
    echo ""
    
    print_suggestion "1. Check prerequisites:"
    echo "   ./scripts/wasm-error-handler.sh check"
    echo ""
    
    print_suggestion "2. Try automatic fixes:"
    echo "   ./scripts/wasm-error-handler.sh fix"
    echo ""
    
    print_suggestion "3. Manual troubleshooting:"
    echo "   • Update Rust: rustup update"
    echo "   • Update wasm-pack: cargo install wasm-pack"
    echo "   • Clean everything: cargo clean && rm -rf target"
    echo "   • Check Cargo.toml for correct wasm-bindgen version"
    echo ""
    
    print_suggestion "4. Verify environment:"
    echo "   • rustc --version"
    echo "   • wasm-pack --version"
    echo "   • rustup target list --installed | grep wasm32"
    echo ""
    
    print_suggestion "5. Alternative build approaches:"
    echo "   • Try production build: wasm-pack build --release"
    echo "   • Try without features: wasm-pack build --target web"
    echo "   • Check for conflicting global installations"
}

# Main command handling
case "$1" in
    "check")
        echo "🔮 SOUL COLLECTOR - WASM Build Prerequisites Check"
        echo "════════════════════════════════════════════════════════════════"
        
        check_prerequisites && check_rust_toolchain && check_cargo_config
        ;;
    "fix")
        echo "🔮 SOUL COLLECTOR - WASM Build Auto-Fix"
        echo "════════════════════════════════════════════════════════════════"
        
        if attempt_fixes; then
            print_info "Attempting build after fixes..."
            run_diagnostic_build
        else
            print_warning "No fixes applied, running diagnostic build..."
            run_diagnostic_build
        fi
        ;;
    "diagnose")
        echo "🔮 SOUL COLLECTOR - WASM Build Diagnostics"
        echo "════════════════════════════════════════════════════════════════"
        
        check_prerequisites
        check_rust_toolchain
        check_cargo_config
        run_diagnostic_build
        ;;
    "analyze")
        if [ -n "$2" ]; then
            analyze_build_error "$2"
        else
            print_error "Please provide error log file path"
            echo "Usage: $0 analyze <error_log_file>"
        fi
        ;;
    *)
        echo "🔮 Soul Collector WASM Error Handler"
        echo ""
        echo "Usage: $0 [command] [options]"
        echo ""
        echo "Commands:"
        echo "  check      - Check prerequisites and configuration"
        echo "  fix        - Attempt automatic fixes and rebuild"
        echo "  diagnose   - Run comprehensive diagnostics"
        echo "  analyze    - Analyze specific error log file"
        echo ""
        echo "Examples:"
        echo "  $0 check              # Check build environment"
        echo "  $0 fix                # Try automatic fixes"
        echo "  $0 diagnose           # Full diagnostic run"
        echo "  $0 analyze error.log  # Analyze specific error log"
        echo ""
        
        provide_recovery_suggestions
        ;;
esac