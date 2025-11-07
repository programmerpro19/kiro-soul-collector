# Release Process Documentation

This document describes the complete release process for Soul Web Server, including building, packaging, and distributing releases.

## Overview

The release process consists of:

1. Building the backend server (Rust)
2. Building the frontend (React + WASM)
3. Packaging everything into distributable archives
4. Creating release documentation
5. Generating checksums for verification

## Quick Release

For a standard release, use the all-in-one script:

```bash
cd soul-web-server
./scripts/package-release.sh --version 1.0.0
```

This will:

- Build both frontend and backend in release mode
- Create a complete package directory
- Generate tar.gz archive
- Create checksums and release notes

## Build Scripts

### 1. Build Backend Only

```bash
cd soul-web-server
./scripts/build-backend.sh [OPTIONS]
```

**Options:**

- `--dev`, `--debug` - Build in debug mode (faster, larger binary)
- `--release` - Build in release mode (default, optimized)
- `--test` - Run tests before building
- `--verbose`, `-v` - Enable verbose output

**Examples:**

```bash
# Standard release build
./scripts/build-backend.sh --release

# Debug build with tests
./scripts/build-backend.sh --dev --test

# Verbose release build
./scripts/build-backend.sh --release --verbose
```

**Output:**

- Binary: `target/release/soul-web-server` (or `target/debug/soul-web-server`)
- Size: ~5-10 MB (release), ~20-30 MB (debug)

### 2. Build Frontend Only

```bash
cd soul-web-server
./scripts/build-frontend.sh [OPTIONS]
```

**Options:**

- `--skip-install` - Skip npm install step
- `--skip-copy` - Build but don't copy to server
- `--verbose`, `-v` - Enable verbose output

**Examples:**

```bash
# Full frontend build and copy
./scripts/build-frontend.sh

# Build without reinstalling dependencies
./scripts/build-frontend.sh --skip-install

# Build but don't copy to server
./scripts/build-frontend.sh --skip-copy
```

**Output:**

- WASM module: `../soul-core-cli/pkg/`
- UI build: `../soul-collector-web/ui/dist/`
- Server static: `static/` (if not skipped)

### 3. Build Everything

```bash
cd soul-web-server
./scripts/build-all.sh [OPTIONS]
```

**Options:**

- `--dev`, `--debug` - Build in debug mode
- `--release` - Build in release mode (default)
- `--test` - Run tests before building
- `--skip-frontend` - Skip frontend build
- `--skip-backend` - Skip backend build
- `--verbose`, `-v` - Enable verbose output

**Examples:**

```bash
# Complete release build
./scripts/build-all.sh --release

# Debug build with tests
./scripts/build-all.sh --dev --test

# Build frontend only (using build-all)
./scripts/build-all.sh --skip-backend

# Build backend only (using build-all)
./scripts/build-all.sh --skip-frontend
```

## Package Release

### Create Release Package

```bash
cd soul-web-server
./scripts/package-release.sh [OPTIONS]
```

**Options:**

- `--version VERSION` - Set package version (default: 0.1.0)
- `--include-source` - Include source code in package
- `--no-tarball` - Don't create .tar.gz archive
- `--zip` - Create .zip archive
- `--skip-build` - Skip building (use existing binaries)

**Examples:**

```bash
# Standard release package
./scripts/package-release.sh --version 1.0.0

# Include source code and create zip
./scripts/package-release.sh --version 1.0.0 --include-source --zip

# Package existing build without rebuilding
./scripts/package-release.sh --version 1.0.0 --skip-build
```

**Output:**

```
soul-web-server/release/
├── soul-web-server-1.0.0-linux-x86_64/
│   ├── soul-web-server              # Binary
│   ├── static/                      # Frontend files
│   ├── install.sh                   # Installation script
│   ├── README.md                    # Documentation
│   ├── CONFIG.md
│   ├── DEPLOYMENT.md
│   ├── BUILD.md
│   ├── PACKAGE_README.md            # Quick start guide
│   ├── server.toml.example          # Example config
│   ├── soul-web-server.service      # Systemd service
│   └── LICENSE
├── soul-web-server-1.0.0-linux-x86_64.tar.gz
├── checksums.txt                    # SHA256 checksums
└── RELEASE_NOTES.md                 # Release notes
```

## Release Checklist

### Pre-Release

- [ ] Update version in `Cargo.toml`
- [ ] Update version in `package.json` files
- [ ] Update CHANGELOG.md with release notes
- [ ] Run all tests: `cargo test` and `npm test`
- [ ] Update documentation if needed
- [ ] Review and update dependencies

### Build Release

- [ ] Clean previous builds: `cargo clean` and `npm run clean`
- [ ] Build backend: `./scripts/build-backend.sh --release --test`
- [ ] Build frontend: `./scripts/build-frontend.sh`
- [ ] Verify builds work: Test locally

### Package Release

- [ ] Create release package: `./scripts/package-release.sh --version X.Y.Z`
- [ ] Verify package contents
- [ ] Test installation script
- [ ] Verify checksums

### Distribution

- [ ] Create GitHub release
- [ ] Upload release archives
- [ ] Upload checksums
- [ ] Publish release notes
- [ ] Update documentation website
- [ ] Announce release

## Platform-Specific Builds

### Linux

```bash
# Standard Linux build
./scripts/package-release.sh --version 1.0.0

# Output: soul-web-server-1.0.0-linux-x86_64.tar.gz
```

### macOS

```bash
# macOS build
./scripts/package-release.sh --version 1.0.0

# Output: soul-web-server-1.0.0-darwin-x86_64.tar.gz
# or: soul-web-server-1.0.0-darwin-aarch64.tar.gz (Apple Silicon)
```

### Cross-Compilation

For cross-platform builds, use Rust cross-compilation:

```bash
# Install cross-compilation target
rustup target add x86_64-unknown-linux-musl

# Build for target
cargo build --release --target x86_64-unknown-linux-musl

# Package for target
./scripts/package-release.sh --version 1.0.0 --skip-build
```

## Makefile Targets

The Makefile provides convenient shortcuts:

```bash
# Build everything
make build-all

# Build and deploy with Docker
make deploy

# Create production build
make prod

# Verify deployment
make verify
```

See `Makefile` for all available targets.

## Version Management

### Semantic Versioning

Follow semantic versioning (MAJOR.MINOR.PATCH):

- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

### Update Version

Update version in these files:

1. `soul-web-server/Cargo.toml`
2. `soul-collector-web/package.json`
3. `soul-collector-web/ui/package.json`
4. `soul-collector-web/wasm-bridge/package.json`

Or use the sync script:

```bash
cd scripts
node sync-versions.js 1.0.0
```

## Testing Releases

### Local Testing

```bash
# Extract package
tar -xzf soul-web-server-1.0.0-linux-x86_64.tar.gz
cd soul-web-server-1.0.0-linux-x86_64

# Test binary
./soul-web-server --help
./soul-web-server

# Test installation
sudo ./install.sh
soul-web-server
```

### Docker Testing

```bash
# Build Docker image
make docker-build

# Run container
make docker-run

# Test endpoints
curl http://localhost:8080/api/health
curl http://localhost:8080/api/metrics
```

## Troubleshooting

### Build Failures

**Problem**: Rust build fails

```bash
# Solution: Update Rust toolchain
rustup update stable
cargo clean
cargo build --release
```

**Problem**: Frontend build fails

```bash
# Solution: Clean and reinstall
cd soul-collector-web
npm run clean
rm -rf node_modules
npm install
npm run build
```

### Package Issues

**Problem**: Binary not found in package

```bash
# Solution: Ensure release build exists
ls -la target/release/soul-web-server
# If missing, rebuild:
./scripts/build-backend.sh --release
```

**Problem**: Static files missing

```bash
# Solution: Rebuild frontend
./scripts/build-frontend.sh
# Verify:
ls -la static/
```

## Automation

### CI/CD Integration

Example GitHub Actions workflow:

```yaml
name: Release

on:
  push:
    tags:
      - "v*"

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2

      - name: Install Rust
        uses: actions-rs/toolchain@v1
        with:
          toolchain: stable

      - name: Install Node.js
        uses: actions/setup-node@v2
        with:
          node-version: "18"

      - name: Build Release
        run: |
          cd soul-web-server
          ./scripts/package-release.sh --version ${GITHUB_REF#refs/tags/v}

      - name: Upload Release
        uses: actions/upload-artifact@v2
        with:
          name: release-package
          path: soul-web-server/release/*.tar.gz
```

## Support

For questions about the release process:

- Check [BUILD.md](BUILD.md) for build instructions
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for deployment options
- Open an issue on GitHub

## License

See LICENSE file for license information.
