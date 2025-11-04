# 🔧 Build Pipeline Guide

Complete guide to understanding and working with the Frankenstein Soul Collector build system.

## 🏗️ Build Architecture Overview

The build pipeline orchestrates compilation across two independent projects with different toolchains:

```mermaid
graph TB
    subgraph "CLI Project Build (Rust)"
        RUST_SRC[Rust Source Code]
        CARGO_CHECK[cargo check]
        CARGO_TEST[cargo test]
        CARGO_BUILD[cargo build --release]
        WASM_BUILD[wasm-pack build]
        CLI_BINARY[CLI Binary]
        WASM_PKG[WASM Package]
    end

    subgraph "Web Project Build (Node.js)"
        WASM_PKG --> TS_BRIDGE[TypeScript Bridge]
        TS_BRIDGE --> BRIDGE_BUILD[npm run build:bridge]
        BRIDGE_BUILD --> BRIDGE_DIST[Bridge Distribution]

        BRIDGE_DIST --> REACT_SRC[React Source]
        REACT_SRC --> VITE_BUILD[Vite Build]
        VITE_BUILD --> WEB_DIST[Web Distribution]
    end

    subgraph "Validation & Testing"
        CLI_BINARY --> CLI_TEST[CLI Testing]
        WEB_DIST --> WEB_TEST[Web Testing]
        CLI_TEST --> INTEGRATION[Integration Tests]
        WEB_TEST --> INTEGRATION
    end

    RUST_SRC --> CARGO_CHECK
    CARGO_CHECK --> CARGO_TEST
    CARGO_TEST --> CARGO_BUILD
    CARGO_BUILD --> CLI_BINARY
    RUST_SRC --> WASM_BUILD
    WASM_BUILD --> WASM_PKG

    classDef rust fill:#dea584
    classDef web fill:#61dafb
    classDef test fill:#90ee90
    classDef build fill:#ffcc99

    class RUST_SRC,CLI_BINARY,WASM_PKG rust
    class TS_BRIDGE,REACT_SRC,WEB_DIST web
    class CLI_TEST,WEB_TEST,INTEGRATION test
    class CARGO_CHECK,CARGO_TEST,CARGO_BUILD,WASM_BUILD,BRIDGE_BUILD,VITE_BUILD build
```

## 🚀 Quick Build Commands

### One-Command Builds

```bash
# Build everything from scratch
./scripts/build-all.sh  # If available, or use manual commands below

# CLI project only
cd soul-core-cli && cargo build --release

# Web interface only
cd soul-collector-web && npm run build

# Development builds (faster)
cd soul-core-cli && cargo build
cd soul-collector-web && npm run dev
```

### Development Workflow

```bash
# Start development environment
cd soul-collector-web
npm run setup  # Installs deps, builds WASM, starts dev server

# Or step by step
npm run install:all    # Install all dependencies
npm run build:wasm     # Build WASM from CLI project
npm run dev           # Start development servers
```

## 🔧 CLI Project Build Pipeline

### Rust Toolchain Configuration

The CLI project uses specific Rust toolchain settings for optimal builds:

#### `rust-toolchain.toml`

```toml
[toolchain]
channel = "stable"
components = ["rustfmt", "clippy", "rust-src"]
targets = ["wasm32-unknown-unknown"]
```

#### `.cargo/config.toml`

```toml
[build]
target-dir = "target"

[target.wasm32-unknown-unknown]
rustflags = ["-C", "opt-level=s"]

[env]
RUSTFLAGS = "-D warnings"
```

### Build Profiles

#### Development Profile

```toml
[profile.dev]
opt-level = 0
debug = true
split-debuginfo = "unpacked"
incremental = true
```

#### Release Profile

```toml
[profile.release]
opt-level = 3
debug = false
lto = true
codegen-units = 1
panic = "abort"
```

#### WASM Profile

```toml
[profile.release.package.soul-core-cli]
opt-level = "s"  # Optimize for size
lto = true
```

### Build Commands

#### Native CLI Build

```bash
cd soul-core-cli

# Development build (fast compilation)
cargo build

# Release build (optimized)
cargo build --release

# Check syntax without building
cargo check

# Run tests
cargo test

# Lint code
cargo clippy

# Format code
cargo fmt
```

#### WASM Build

```bash
cd soul-core-cli

# Production WASM build
wasm-pack build --target web --out-dir pkg --features wasm

# Development WASM build (faster, larger)
wasm-pack build --target web --out-dir pkg --features wasm --dev

# Build with specific optimizations
wasm-pack build --target web --out-dir pkg --features wasm -- --release
```

### WASM Build Configuration

#### `wasm-pack.toml`

```toml
[package]
name = "soul-core-cli"
description = "System monitoring WASM module"
license = "MIT"
repository = "https://github.com/your-org/frankenstein-soul-collector"

[package.metadata.wasm-pack.profile.release]
wasm-opt = ["-Os", "--enable-mutable-globals"]
```

### Generated WASM Artifacts

After building, the `pkg/` directory contains:

```
pkg/
├── soul_core.js           # JavaScript bindings
├── soul_core_bg.wasm      # WebAssembly binary
├── soul_core.d.ts         # TypeScript definitions
├── package.json           # NPM package metadata
└── README.md              # Generated documentation
```

## 🌐 Web Project Build Pipeline

### Node.js Environment

The web project requires specific Node.js configuration:

#### `.nvmrc`

```
18.17.0
```

#### Package Manager Configuration

```json
{
  "engines": {
    "node": ">=18.17.0",
    "npm": ">=9.0.0"
  }
}
```

### Workspace Structure

The web project uses npm workspaces for multi-package management:

```json
{
  "workspaces": ["wasm-bridge", "ui"]
}
```

### WASM Bridge Build

#### TypeScript Configuration (`wasm-bridge/tsconfig.json`)

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "node",
    "declaration": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"],
      "@wasm/*": ["./pkg/*"]
    }
  },
  "include": ["src/**/*", "pkg/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

#### Build Commands

```bash
cd soul-collector-web/wasm-bridge

# Build TypeScript bridge
npm run build

# Development with watch mode
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint
```

### React UI Build

#### Vite Configuration (`ui/vite.config.ts`)

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],

  // WASM support
  server: {
    fs: {
      allow: ["..", "../.."], // Allow access to WASM files
    },
  },

  // Path aliases
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
      "@components": resolve(__dirname, "./src/components"),
      "@wasm-bridge": resolve(__dirname, "../wasm-bridge/src"),
    },
  },

  // Build optimization
  build: {
    outDir: "dist",
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          wasm: ["../wasm-bridge/pkg/soul_core.js"],
        },
      },
    },
  },

  // WASM handling
  assetsInclude: ["**/*.wasm"],
});
```

#### Build Commands

```bash
cd soul-collector-web/ui

# Development server
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Type checking
npm run type-check

# Testing
npm run test
```

## 🔄 Coordinated Build Process

### Build Dependencies

The build process has specific dependencies that must be respected:

```mermaid
graph TD
    A[CLI Rust Source] --> B[CLI Binary Build]
    A --> C[WASM Build]
    C --> D[WASM Package Generated]
    D --> E[TypeScript Bridge Build]
    E --> F[Bridge Distribution]
    F --> G[React UI Build]
    G --> H[Web Distribution]

    B --> I[CLI Testing]
    H --> J[Web Testing]
    I --> K[Integration Testing]
    J --> K

    classDef source fill:#ff9999
    classDef build fill:#99ccff
    classDef test fill:#99ff99
    classDef output fill:#ffcc99

    class A source
    class B,C,E,G build
    class I,J,K test
    class D,F,H output
```

### Automated Build Scripts

#### Root Level Build Script (`scripts/build-all.sh`)

```bash
#!/bin/bash
set -e

echo "🏗️ Building Frankenstein Soul Collector..."

# Build CLI project
echo "📦 Building CLI project..."
cd soul-core-cli
cargo build --release
cargo test

# Build WASM module
echo "🌐 Building WASM module..."
wasm-pack build --target web --out-dir pkg --features wasm

# Build web interface
echo "⚛️ Building web interface..."
cd ../soul-collector-web
npm run install:all
npm run build

echo "✅ Build complete!"
```

#### Development Build Script (`scripts/dev-setup.sh`)

```bash
#!/bin/bash
set -e

echo "🛠️ Setting up development environment..."

# Install Rust dependencies
cd soul-core-cli
cargo build

# Build WASM for development
wasm-pack build --target web --out-dir pkg --features wasm --dev

# Set up web development
cd ../soul-collector-web
npm run install:all

echo "🚀 Starting development servers..."
npm run dev
```

### Build Verification

#### Comprehensive Validation Script (`scripts/validate-build.sh`)

```bash
#!/bin/bash
set -e

echo "🧪 Validating build..."

# Validate CLI build
cd soul-core-cli
echo "Testing CLI functionality..."
cargo run --release -- snapshot --format json > /tmp/test-output.json
if [ $? -eq 0 ]; then
    echo "✅ CLI build validated"
else
    echo "❌ CLI build failed"
    exit 1
fi

# Validate WASM build
echo "Testing WASM build..."
if [ -f "pkg/soul_core.js" ] && [ -f "pkg/soul_core_bg.wasm" ]; then
    echo "✅ WASM build validated"
else
    echo "❌ WASM build failed"
    exit 1
fi

# Validate web build
cd ../soul-collector-web
echo "Testing web build..."
npm run build
if [ -d "ui/dist" ]; then
    echo "✅ Web build validated"
else
    echo "❌ Web build failed"
    exit 1
fi

echo "🎉 All builds validated successfully!"
```

## 🔍 Build Optimization

### Performance Optimization

#### Rust Compilation Speed

```bash
# Use faster linker (macOS)
export RUSTFLAGS="-C link-arg=-fuse-ld=lld"

# Parallel compilation
export CARGO_BUILD_JOBS=8

# Incremental compilation
export CARGO_INCREMENTAL=1
```

#### Node.js Build Speed

```bash
# Use faster package manager
npm config set registry https://registry.npmjs.org/
npm config set cache ~/.npm-cache

# Parallel builds
export NODE_OPTIONS="--max-old-space-size=4096"
```

### Size Optimization

#### WASM Bundle Size

```toml
# Cargo.toml optimizations
[profile.release]
opt-level = "s"
lto = true
codegen-units = 1
panic = "abort"

[dependencies]
wee_alloc = "0.4"  # Smaller allocator
```

#### Web Bundle Size

```typescript
// Vite configuration for smaller bundles
export default defineConfig({
  build: {
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          utils: ["lodash", "date-fns"],
        },
      },
    },
  },
});
```

## 🐛 Build Troubleshooting

### Common Issues

#### Rust Build Issues

**Issue**: `cargo build` fails with linker errors

```bash
# Solution: Install build tools
# Ubuntu/Debian
sudo apt-get install build-essential

# macOS
xcode-select --install

# Windows
# Install Visual Studio Build Tools
```

**Issue**: WASM build fails with `wasm-pack` not found

```bash
# Solution: Install wasm-pack
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
```

**Issue**: Target `wasm32-unknown-unknown` not found

```bash
# Solution: Add WASM target
rustup target add wasm32-unknown-unknown
```

#### Node.js Build Issues

**Issue**: `npm install` fails with permission errors

```bash
# Solution: Use nvm or fix npm permissions
nvm use 18.17.0
# Or
npm config set prefix ~/.npm-global
```

**Issue**: WASM module not found in web build

```bash
# Solution: Ensure WASM is built first
cd soul-collector-web
npm run build:wasm
npm run build
```

**Issue**: TypeScript compilation errors

```bash
# Solution: Clear cache and rebuild
rm -rf node_modules package-lock.json
npm install
npm run type-check
```

### Debug Build Commands

```bash
# Debug Rust compilation
RUST_LOG=debug cargo build

# Debug WASM build
wasm-pack build --target web --features wasm --dev -- --verbose

# Debug Node.js build
DEBUG=* npm run build

# Verbose npm operations
npm run build --verbose
```

### Build Cache Management

```bash
# Clear Rust build cache
cargo clean

# Clear Node.js cache
npm cache clean --force
rm -rf node_modules package-lock.json

# Clear WASM artifacts
rm -rf soul-core-cli/pkg
rm -rf soul-collector-web/wasm-bridge/pkg

# Full clean build
./scripts/clean-all.sh  # If available
```

## 📊 Build Metrics

### Performance Benchmarks

| Build Type   | Time | Output Size | Memory Usage |
| ------------ | ---- | ----------- | ------------ |
| CLI Debug    | ~30s | 15MB        | 500MB        |
| CLI Release  | ~2m  | 8MB         | 1GB          |
| WASM Debug   | ~45s | 2MB         | 800MB        |
| WASM Release | ~3m  | 200KB       | 1.2GB        |
| Web Dev      | ~15s | 5MB         | 300MB        |
| Web Prod     | ~1m  | 1MB         | 600MB        |

### Optimization Targets

- **CLI Binary**: < 10MB release size
- **WASM Module**: < 500KB optimized
- **Web Bundle**: < 2MB gzipped
- **Build Time**: < 5 minutes full build
- **Dev Server**: < 30s startup

## 🚀 Continuous Integration

### GitHub Actions Workflow

```yaml
name: Build and Test

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  build-cli:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Install Rust
        uses: actions-rs/toolchain@v1
        with:
          toolchain: stable
          target: wasm32-unknown-unknown

      - name: Cache Cargo
        uses: actions/cache@v3
        with:
          path: ~/.cargo
          key: ${{ runner.os }}-cargo-${{ hashFiles('**/Cargo.lock') }}

      - name: Build CLI
        run: cd soul-core-cli && cargo build --release

      - name: Test CLI
        run: cd soul-core-cli && cargo test

      - name: Build WASM
        run: cd soul-core-cli && wasm-pack build --target web --features wasm

  build-web:
    runs-on: ubuntu-latest
    needs: build-cli
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18.17.0"
          cache: "npm"
          cache-dependency-path: "soul-collector-web/package-lock.json"

      - name: Install dependencies
        run: cd soul-collector-web && npm run install:all

      - name: Build WASM
        run: cd soul-collector-web && npm run build:wasm

      - name: Build web interface
        run: cd soul-collector-web && npm run build

      - name: Test web interface
        run: cd soul-collector-web && npm test
```

---

This build pipeline ensures reliable, reproducible builds across all environments while maintaining optimal performance and size characteristics for both CLI and web distributions.
