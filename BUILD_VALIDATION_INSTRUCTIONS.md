# Soul Collector - Build and Test Validation Instructions

## Overview

This document provides step-by-step instructions for running comprehensive build and test validation on the Soul Collector project. Use this when prompted to validate the entire project or troubleshoot build issues.

## Prerequisites Check

Before starting validation, ensure these tools are available:

- Rust toolchain with `wasm32-unknown-unknown` target
- `wasm-pack` for WASM compilation
- Node.js and npm for web components
- All project dependencies installed

## Phase 1: Rust CLI Build & Tests

### 1.1 Release Build

```bash
# Navigate to Rust project directory
cd soul-core-cli

# Build release version
cargo build --release
```

**Expected**: Clean build with no errors or warnings

### 1.2 WASM Compilation

```bash
# Still in soul-core-cli directory
wasm-pack build --target web --out-dir pkg
```

**Expected**: Successful WASM compilation with generated pkg/ directory

### 1.3 Unit Tests

```bash
# Run all Rust unit tests
cargo test
```

**Expected**: All 44+ unit tests passing, covering:

- CPU metrics collection
- Memory metrics collection
- Disk metrics collection
- Network metrics collection
- GPU metrics collection
- Process monitoring
- Alert generation
- Threshold management
- System info collection

### 1.4 CLI Functionality Test

```bash
# Test CLI help
cargo run -- --help

# Test snapshot command
cargo run -- snapshot --format json

# Test monitor help
cargo run -- monitor --help
```

**Expected**: Proper CLI interface with working commands

## Phase 2: Web Project Build & Tests

### 2.1 Install Dependencies

```bash
# Navigate to web project root
cd soul-collector-web

# Install all dependencies
npm install
```

**Expected**: Clean dependency installation

### 2.2 Full Web Build

```bash
# Build entire web project (WASM + Bridge + UI)
npm run build
```

**Expected**: Successful build pipeline including:

- WASM compilation with features flag
- TypeScript bridge compilation
- React UI build with Vite
- Build verification scripts

### 2.3 Web Tests

```bash
# Run all web tests
npm test
```

**Expected**: All tests passing:

- WASM bridge tests (7+ tests)
- React UI tests (8+ tests)

**Note**: WASM initialization errors in test environment are expected since tests run in Node.js, not browser.

## Phase 3: Integration Validation

### 3.1 WASM Exports Verification

Check that WASM exports are properly generated:

```bash
# Verify TypeScript definitions exist
ls soul-core-cli/pkg/soul_core.d.ts
ls soul-collector-web/wasm-bridge/pkg/soul_core.d.ts
```

### 3.2 Build Artifacts Check

Verify all build outputs are present:

```bash
# Check CLI binary
ls soul-core-cli/target/release/soul-collector

# Check web build
ls soul-collector-web/ui/dist/index.html
```

### 3.3 Automated Validation Script

```bash
# Run comprehensive validation script
./scripts/validate-build.sh
```

**Expected**: All phases passing with summary report

## Phase 4: Code Quality Checks

### 4.1 Diagnostics Verification

Use IDE diagnostics to check for:

- Compilation errors
- Type errors
- Linting issues
- Missing imports

### 4.2 Key Files to Check

- `soul-core-cli/src/lib.rs` - Core library
- `soul-core-cli/src/main.rs` - CLI entry point
- `soul-collector-web/wasm-bridge/src/index.ts` - Bridge layer
- `soul-collector-web/ui/src/App.tsx` - React app

## Troubleshooting Common Issues

### Rust Build Failures

- Ensure `wasm32-unknown-unknown` target installed: `rustup target add wasm32-unknown-unknown`
- Check Cargo.toml dependencies are compatible
- Verify rust-toolchain.toml version matches system

### WASM Compilation Issues

- Install/update wasm-pack: `cargo install wasm-pack`
- Clear target directory: `cargo clean`
- Check wasm-bindgen version compatibility

### Web Build Failures

- Clear node_modules: `rm -rf node_modules && npm install`
- Check Node.js version matches .nvmrc
- Verify TypeScript compilation: `npx tsc --noEmit`

### Test Failures

- Run tests individually to isolate issues
- Check test environment setup (jsdom, vitest config)
- Verify mock implementations for WASM in test environment

## Success Criteria

✅ **All builds pass without errors**
✅ **All unit tests pass (50+ total tests)**
✅ **CLI functionality works correctly**
✅ **WASM compilation succeeds**
✅ **Web build pipeline completes**
✅ **No diagnostic errors in key files**
✅ **FFI protocol compliance verified**

## Quick Validation Command

For rapid validation, use the automated script:

```bash
./scripts/validate-build.sh
```

This runs all phases automatically and provides a comprehensive report.

## Next Steps After Successful Validation

- CLI usage: `cargo run --release -- monitor --help`
- Web development: `cd soul-collector-web && npm run dev`
- Browser testing: Navigate to `http://localhost:3000`

---

_This validation ensures the Soul Collector project maintains high quality across both Rust CLI and web components with proper WASM integration._
