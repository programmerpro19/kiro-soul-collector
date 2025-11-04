#!/bin/bash

# Release preparation script for Soul Collector
# Ensures all components are ready for release

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "🚀 Preparing Soul Collector release..."

# Check if version is provided
if [ $# -eq 0 ]; then
    echo "Usage: $0 <version> [--dry-run]"
    echo "Example: $0 1.0.0"
    echo "Example: $0 1.0.0-beta.1 --dry-run"
    exit 1
fi

VERSION="$1"
DRY_RUN=""

if [ "$2" = "--dry-run" ]; then
    DRY_RUN="--dry-run"
    echo "🔍 Running in dry-run mode"
fi

# Validate version format
if ! echo "$VERSION" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$'; then
    echo "❌ Invalid version format: $VERSION"
    echo "Expected format: X.Y.Z or X.Y.Z-prerelease"
    exit 1
fi

echo "📋 Preparing release for version: $VERSION"

# Check if we're on the main branch
CURRENT_BRANCH=$(git --no-pager branch --show-current)
if [ "$CURRENT_BRANCH" != "main" ] && [ -z "$DRY_RUN" ]; then
    echo "⚠️  Warning: Not on main branch (current: $CURRENT_BRANCH)"
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Check for uncommitted changes
if [ -n "$(git --no-pager status --porcelain)" ] && [ -z "$DRY_RUN" ]; then
    echo "❌ Uncommitted changes detected. Please commit or stash them first."
    git --no-pager status --short
    exit 1
fi

# Update versions across all projects
echo "🔄 Synchronizing versions..."
node "$SCRIPT_DIR/sync-versions.js" set "$VERSION"

# Verify version synchronization
echo "✅ Verifying version synchronization..."
node "$SCRIPT_DIR/sync-versions.js" check

# Run tests to ensure everything works
echo "🧪 Running tests..."

# Test Rust CLI
echo "  Testing Rust CLI..."
cd "$PROJECT_ROOT/soul-core-cli"
cargo test --all-features
cargo clippy --all-targets --all-features -- -D warnings
cargo fmt --all --check

# Test WASM build
echo "  Testing WASM build..."
if command -v wasm-pack >/dev/null 2>&1; then
    wasm-pack build --target web --out-dir pkg --features wasm
    echo "    ✅ WASM build successful"
else
    echo "    ⚠️  wasm-pack not found, skipping WASM test"
fi

# Test web interface
echo "  Testing web interface..."
cd "$PROJECT_ROOT/soul-collector-web"
if [ -f package.json ]; then
    npm run install:all
    npm run build:wasm
    npm run type-check
    npm run test
    npm run build
    echo "    ✅ Web interface tests passed"
fi

cd "$PROJECT_ROOT"

# Create changelog entry
CHANGELOG_FILE="CHANGELOG.md"
if [ ! -f "$CHANGELOG_FILE" ]; then
    echo "📝 Creating CHANGELOG.md..."
    cat > "$CHANGELOG_FILE" << EOF
# Changelog

All notable changes to the Soul Collector project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [$VERSION] - $(date +%Y-%m-%d)

### Added
- Initial release of Soul Collector
- High-performance Rust CLI for system monitoring
- WebAssembly-powered web interface
- Retro-CRT themed dashboard
- Cross-platform compatibility

### CLI Features
- Real-time system metrics collection (CPU, memory, disk, network, GPU)
- Process monitoring with configurable alerts
- JSON logging with rotation support
- Standalone binary distribution

### Web Interface Features
- React-based dashboard with TypeScript
- Dual theme support (Retro Green, Kiro Purple Ghost)
- Real-time metrics visualization
- CRT effects (scanlines, phosphor glow, screen flicker)

EOF
else
    echo "📝 CHANGELOG.md already exists"
fi

if [ -z "$DRY_RUN" ]; then
    # Commit version changes
    echo "💾 Committing version changes..."
    git --no-pager add .
    git --no-pager commit -m "chore: bump version to $VERSION

- Updated CLI version in Cargo.toml
- Updated web package versions
- Synchronized all project versions"

    # Create and push tag
    echo "🏷️  Creating release tag..."
    git --no-pager tag -a "v$VERSION" -m "Release v$VERSION

Soul Collector v$VERSION

## CLI Tool
- High-performance system monitoring
- Cross-platform binary distribution
- JSON logging and real-time display

## Web Interface  
- Retro-CRT themed dashboard
- WebAssembly-powered metrics
- Dual theme support

Install via:
- CLI: cargo install soul-core-cli
- Web: npm install soul-collector-web"

    echo "📤 Pushing changes and tags..."
    git --no-pager push origin "$CURRENT_BRANCH"
    git --no-pager push origin "v$VERSION"

    echo ""
    echo "🎉 Release v$VERSION prepared successfully!"
    echo ""
    echo "Next steps:"
    echo "1. GitHub Actions will automatically:"
    echo "   - Build cross-platform binaries"
    echo "   - Publish to crates.io"
    echo "   - Publish to npm"
    echo "   - Create GitHub release with assets"
    echo ""
    echo "2. Monitor the release workflow at:"
    echo "   https://github.com/your-org/frankenstein-soul-collector/actions"
    echo ""
    echo "3. Verify published packages:"
    echo "   - Crate: https://crates.io/crates/soul-core-cli"
    echo "   - npm: https://www.npmjs.com/package/soul-collector-web"

else
    echo ""
    echo "🔍 Dry run completed successfully!"
    echo "All checks passed. Run without --dry-run to create the release."
fi