# 🛠️ Development Setup Guide

Complete guide for setting up the Frankenstein Soul Collector development environment.

## 🎯 Prerequisites

### Required Software

| Tool          | Version  | Purpose                   | Installation                                                             |
| ------------- | -------- | ------------------------- | ------------------------------------------------------------------------ |
| **Rust**      | 1.70+    | CLI core development      | [rustup.rs](https://rustup.rs/)                                          |
| **Node.js**   | 18.17.0+ | Web interface development | [nodejs.org](https://nodejs.org/)                                        |
| **wasm-pack** | Latest   | WASM compilation          | `curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf \| sh` |
| **Git**       | Latest   | Version control           | [git-scm.com](https://git-scm.com/)                                      |

### Optional Tools

| Tool              | Purpose                    | Installation                                            |
| ----------------- | -------------------------- | ------------------------------------------------------- |
| **nvm**           | Node.js version management | [nvm.sh](https://nvm.sh/)                               |
| **VS Code**       | Recommended IDE            | [code.visualstudio.com](https://code.visualstudio.com/) |
| **Rust Analyzer** | Rust language server       | VS Code extension                                       |

## 🚀 Quick Setup

### One-Command Setup

```bash
# Clone and set up everything
git clone https://github.com/your-org/frankenstein-soul-collector.git
cd frankenstein-soul-collector
./scripts/setup-dev.sh  # If available, or follow manual steps below
```

### Manual Setup Steps

#### 1. Clone Repository

```bash
git clone https://github.com/your-org/frankenstein-soul-collector.git
cd frankenstein-soul-collector
```

#### 2. Set Up Rust Environment

```bash
# Install Rust (if not already installed)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env

# Add WASM target
rustup target add wasm32-unknown-unknown

# Install wasm-pack
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh

# Verify installation
rustc --version
cargo --version
wasm-pack --version
```

#### 3. Set Up Node.js Environment

```bash
# Install Node.js 18.17.0+ (using nvm recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18.17.0
nvm use 18.17.0

# Verify installation
node --version  # Should be 18.17.0+
npm --version   # Should be 9.0.0+
```

#### 4. Build CLI Project

```bash
cd soul-core-cli

# Build native CLI
cargo build --release

# Test CLI functionality
cargo run --release -- snapshot --format table

# Build WASM module
wasm-pack build --target web --out-dir pkg --features wasm

# Verify WASM build
ls pkg/  # Should show: soul_core.js, soul_core.d.ts, soul_core_bg.wasm, package.json
```

#### 5. Set Up Web Interface

```bash
cd ../soul-collector-web

# Install all dependencies
npm run install:all

# Build WASM bridge
npm run build:wasm

# Start development server
npm run dev

# Open http://localhost:3000 to see the interface
```

## 🏗️ Project Structure Setup

### VS Code Workspace Configuration

Create `.vscode/settings.json` for optimal development experience:

```json
{
  "rust-analyzer.cargo.target": "wasm32-unknown-unknown",
  "rust-analyzer.checkOnSave.command": "clippy",
  "typescript.preferences.includePackageJsonAutoImports": "on",
  "eslint.workingDirectories": [
    "./soul-collector-web/wasm-bridge",
    "./soul-collector-web/ui"
  ],
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "files.associations": {
    "*.rs": "rust"
  },
  "terminal.integrated.cwd": "${workspaceFolder}"
}
```

### Recommended VS Code Extensions

Create `.vscode/extensions.json`:

```json
{
  "recommendations": [
    "rust-lang.rust-analyzer",
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-json",
    "formulahendry.auto-rename-tag",
    "christian-kohler.path-intellisense"
  ]
}
```

## 🔧 Development Workflow

### Daily Development Commands

#### CLI Development

```bash
cd soul-core-cli

# Quick development cycle
cargo check                    # Fast syntax check
cargo test                     # Run tests
cargo run -- monitor --help    # Test CLI interface
cargo clippy                   # Linting

# Build and test WASM
wasm-pack build --target web --features wasm
```

#### Web Development

```bash
cd soul-collector-web

# Development workflow
npm run dev                    # Start dev server with hot reload
npm run test:watch            # Run tests in watch mode
npm run lint                  # Check code style
npm run type-check            # TypeScript validation
```

### Build Verification

```bash
# Comprehensive build test
cd soul-core-cli
cargo build --release         # Build CLI
cargo test                    # Run Rust tests
wasm-pack build --target web --features wasm  # Build WASM

cd ../soul-collector-web
npm run build                 # Build web interface
npm test                      # Run web tests

# End-to-end validation
cd ../soul-core-cli
cargo run --release -- snapshot --format json  # Test CLI
cd ../soul-collector-web
npm run dev                   # Test web interface
```

## 🧪 Testing Setup

### Rust Testing

```bash
cd soul-core-cli

# Run all tests
cargo test

# Run specific test module
cargo test metrics::tests

# Run tests with output
cargo test -- --nocapture

# Run tests with coverage (requires cargo-tarpaulin)
cargo install cargo-tarpaulin
cargo tarpaulin --out Html
```

### Web Testing

```bash
cd soul-collector-web

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests for specific workspace
npm test --workspace=wasm-bridge
npm test --workspace=ui

# Run tests with coverage
npm run test:coverage
```

## 🔍 Debugging Setup

### Rust Debugging

#### VS Code Launch Configuration

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "lldb",
      "request": "launch",
      "name": "Debug CLI",
      "cargo": {
        "args": ["build", "--bin=soul-collector", "--package=soul-core-cli"],
        "filter": {
          "name": "soul-collector",
          "kind": "bin"
        }
      },
      "args": ["monitor", "--interval", "2000"],
      "cwd": "${workspaceFolder}/soul-core-cli"
    },
    {
      "type": "lldb",
      "request": "launch",
      "name": "Debug Tests",
      "cargo": {
        "args": [
          "test",
          "--no-run",
          "--bin=soul-collector",
          "--package=soul-core-cli"
        ],
        "filter": {
          "name": "soul-collector",
          "kind": "bin"
        }
      },
      "args": [],
      "cwd": "${workspaceFolder}/soul-core-cli"
    }
  ]
}
```

#### Command Line Debugging

```bash
# Debug with GDB (Linux)
cargo build
gdb target/debug/soul-collector

# Debug with LLDB (macOS)
cargo build
lldb target/debug/soul-collector

# Debug WASM (browser dev tools)
wasm-pack build --dev --target web
# Open browser dev tools and set breakpoints in generated JS
```

### Web Debugging

#### Browser DevTools

```bash
# Start development server
npm run dev

# Open http://localhost:3000
# Open browser DevTools (F12)
# Sources tab -> Set breakpoints in TypeScript files
# Console tab -> View WASM bridge logs
```

#### VS Code Debugging

Install "Debugger for Chrome" extension and add to launch.json:

```json
{
  "type": "chrome",
  "request": "launch",
  "name": "Debug Web Interface",
  "url": "http://localhost:3000",
  "webRoot": "${workspaceFolder}/soul-collector-web/ui/src",
  "sourceMapPathOverrides": {
    "webpack:///src/*": "${webRoot}/*"
  }
}
```

## 🔧 Environment Configuration

### Environment Variables

Create `.env` files for different environments:

#### CLI Environment (`.env`)

```bash
# Logging configuration
RUST_LOG=info
RUST_BACKTRACE=1

# Development settings
SOUL_COLLECTOR_DEV=true
SOUL_COLLECTOR_LOG_LEVEL=debug
```

#### Web Environment (`soul-collector-web/.env`)

```bash
# Development settings
NODE_ENV=development
VITE_DEV_MODE=true

# WASM configuration
VITE_WASM_PATH=/pkg/soul_core.js
```

### Git Configuration

#### `.gitignore` Additions

```gitignore
# Development artifacts
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# IDE files
.vscode/settings.json
.idea/

# OS files
.DS_Store
Thumbs.db

# Build artifacts
target/
node_modules/
dist/
pkg/
*.log
```

#### Git Hooks (Optional)

Create `.git/hooks/pre-commit`:

```bash
#!/bin/sh
# Pre-commit hook for code quality

echo "Running pre-commit checks..."

# Check Rust code
cd soul-core-cli
cargo fmt --check || exit 1
cargo clippy -- -D warnings || exit 1
cargo test || exit 1

# Check web code
cd ../soul-collector-web
npm run lint || exit 1
npm run type-check || exit 1
npm test || exit 1

echo "All checks passed!"
```

## 🚀 Performance Optimization

### Development Performance

#### Rust Compilation Speed

```toml
# Add to soul-core-cli/Cargo.toml for faster dev builds
[profile.dev]
opt-level = 0
debug = true
split-debuginfo = "unpacked"  # macOS/Windows
incremental = true

# Faster linking (macOS)
[target.x86_64-apple-darwin]
rustflags = ["-C", "link-arg=-fuse-ld=lld"]
```

#### Node.js Performance

```json
// Add to soul-collector-web/package.json
{
  "scripts": {
    "dev:fast": "vite --host --port 3000 --open",
    "build:fast": "vite build --mode development"
  }
}
```

### WASM Optimization

```toml
# Add to soul-core-cli/Cargo.toml for smaller WASM
[profile.release]
opt-level = "s"  # Optimize for size
lto = true       # Link-time optimization
codegen-units = 1
panic = "abort"
```

## 🔄 Continuous Integration Setup

### GitHub Actions Workflow

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test-cli:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions-rs/toolchain@v1
        with:
          toolchain: stable
          target: wasm32-unknown-unknown
      - name: Build CLI
        run: cd soul-core-cli && cargo build --release
      - name: Test CLI
        run: cd soul-core-cli && cargo test
      - name: Build WASM
        run: cd soul-core-cli && wasm-pack build --target web --features wasm

  test-web:
    runs-on: ubuntu-latest
    needs: test-cli
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: "18.17.0"
      - name: Install dependencies
        run: cd soul-collector-web && npm run install:all
      - name: Build WASM
        run: cd soul-collector-web && npm run build:wasm
      - name: Test web interface
        run: cd soul-collector-web && npm test
      - name: Build web interface
        run: cd soul-collector-web && npm run build
```

## 🆘 Troubleshooting

### Common Issues

#### Rust Issues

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

**Issue**: WASM build fails

```bash
# Solution: Ensure wasm-pack is installed and target is added
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
rustup target add wasm32-unknown-unknown
```

#### Node.js Issues

**Issue**: `npm install` fails with permission errors

```bash
# Solution: Use nvm or fix npm permissions
nvm use 18.17.0
# Or configure npm to use different directory
npm config set prefix ~/.npm-global
```

**Issue**: WASM module not found in web interface

```bash
# Solution: Ensure WASM is built before starting dev server
cd soul-collector-web
npm run build:wasm
npm run dev
```

### Debug Commands

```bash
# Check environment
rustc --version
cargo --version
node --version
npm --version
wasm-pack --version

# Verify project structure
ls -la soul-core-cli/pkg/  # Should contain WASM files
ls -la soul-collector-web/node_modules/  # Should contain dependencies

# Test builds
cd soul-core-cli && cargo check
cd soul-collector-web && npm run type-check
```

## 📚 Next Steps

After completing the development setup:

1. **Explore the codebase**: Start with `soul-core-cli/src/main.rs` and `soul-collector-web/ui/src/App.tsx`
2. **Run the examples**: Try the CLI commands and web interface
3. **Read the architecture docs**: Understand the system design
4. **Make your first change**: Pick a small feature or bug fix
5. **Run the tests**: Ensure everything works correctly

---

You're now ready to contribute to the Frankenstein Soul Collector! The development environment is configured for optimal productivity with hot reloading, comprehensive testing, and debugging support.
