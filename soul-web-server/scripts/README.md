# Build and Release Scripts

This directory contains automated scripts for building and packaging Soul Web Server.

## Scripts Overview

| Script               | Purpose                         | Usage                                  |
| -------------------- | ------------------------------- | -------------------------------------- |
| `build-backend.sh`   | Build Rust backend server       | `./build-backend.sh --release`         |
| `build-frontend.sh`  | Build React frontend and WASM   | `./build-frontend.sh`                  |
| `build-all.sh`       | Build both frontend and backend | `./build-all.sh --release`             |
| `package-release.sh` | Create distributable packages   | `./package-release.sh --version 1.0.0` |

## Quick Start

### Development Build

```bash
# Build everything for development
./build-all.sh --dev
```

### Production Build

```bash
# Build everything for production
./build-all.sh --release --test
```

### Create Release Package

```bash
# Create a complete release package
./package-release.sh --version 1.0.0
```

## Script Details

### build-backend.sh

Builds the Rust backend server.

**Options:**

- `--dev`, `--debug` - Debug build (faster compilation, larger binary)
- `--release` - Release build (optimized, smaller binary)
- `--test` - Run tests before building
- `--verbose`, `-v` - Show detailed build output

**Examples:**

```bash
# Standard release build
./build-backend.sh --release

# Debug build with tests
./build-backend.sh --dev --test

# Verbose release build
./build-backend.sh --release --verbose
```

**Output:**

- Binary: `../target/release/soul-web-server` (or `debug/`)
- Size: ~5-10 MB (release), ~20-30 MB (debug)

### build-frontend.sh

Builds the React frontend and WASM module, then copies to server's static directory.

**Options:**

- `--skip-install` - Skip npm dependency installation
- `--skip-copy` - Build but don't copy to server
- `--verbose`, `-v` - Show detailed build output

**Examples:**

```bash
# Full build and copy
./build-frontend.sh

# Build without reinstalling dependencies
./build-frontend.sh --skip-install

# Build but don't copy to server
./build-frontend.sh --skip-copy
```

**Output:**

- WASM: `../../soul-core-cli/pkg/`
- UI: `../../soul-collector-web/ui/dist/`
- Server static: `../static/` (if not skipped)

### build-all.sh

Builds both frontend and backend in one command.

**Options:**

- `--dev`, `--debug` - Build in debug mode
- `--release` - Build in release mode (default)
- `--test` - Run tests before building
- `--skip-frontend` - Skip frontend build
- `--skip-backend` - Skip backend build
- `--verbose`, `-v` - Show detailed output

**Examples:**

```bash
# Complete release build
./build-all.sh --release

# Debug build with tests
./build-all.sh --dev --test

# Build frontend only
./build-all.sh --skip-backend

# Build backend only
./build-all.sh --skip-frontend
```

### package-release.sh

Creates distributable release packages with all necessary files.

**Options:**

- `--version VERSION` - Set package version (default: 0.1.0)
- `--include-source` - Include source code in package
- `--no-tarball` - Don't create .tar.gz archive
- `--zip` - Create .zip archive
- `--skip-build` - Skip building (use existing binaries)

**Examples:**

```bash
# Standard release package
./package-release.sh --version 1.0.0

# Include source code and create zip
./package-release.sh --version 1.0.0 --include-source --zip

# Package existing build
./package-release.sh --version 1.0.0 --skip-build
```

**Output:**

```
../release/
├── soul-web-server-1.0.0-linux-x86_64/
│   ├── soul-web-server              # Binary
│   ├── static/                      # Frontend
│   ├── install.sh                   # Installer
│   ├── *.md                         # Documentation
│   └── ...
├── soul-web-server-1.0.0-linux-x86_64.tar.gz
├── checksums.txt
└── RELEASE_NOTES.md
```

## Common Workflows

### First Time Setup

```bash
# Build everything from scratch
./build-all.sh --release --test
```

### Quick Development Iteration

```bash
# Build backend only (faster)
./build-backend.sh --dev

# Or build frontend only
./build-frontend.sh --skip-install
```

### Preparing a Release

```bash
# 1. Clean build
cargo clean
npm run clean

# 2. Build with tests
./build-all.sh --release --test

# 3. Create package
./package-release.sh --version 1.0.0

# 4. Test package
cd ../release/soul-web-server-1.0.0-*/
./soul-web-server
```

### Continuous Integration

```bash
# CI build script
./build-all.sh --release --test --verbose
```

## Environment Variables

Scripts respect these environment variables:

- `VERSION` - Default package version
- `RUST_LOG` - Rust logging level
- `NODE_ENV` - Node.js environment

Example:

```bash
VERSION=1.0.0 ./package-release.sh
```

## Troubleshooting

### Script Permission Denied

```bash
# Make scripts executable
chmod +x *.sh
```

### Build Failures

```bash
# Clean and retry
cargo clean
rm -rf ../static/*
./build-all.sh --release
```

### Missing Dependencies

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Install Node.js (use nvm)
nvm install 18
nvm use 18

# Install wasm-pack
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
```

## Integration with Makefile

These scripts are also available through the Makefile:

```bash
# Using Makefile
make build-all      # Calls build-all.sh
make build-frontend # Calls build-frontend.sh
make build          # Calls build-backend.sh
```

## Documentation

For more detailed information:

- [BUILD.md](../BUILD.md) - Complete build documentation
- [RELEASE.md](../RELEASE.md) - Release process guide
- [DEPLOYMENT.md](../DEPLOYMENT.md) - Deployment options

## Support

If you encounter issues with these scripts:

1. Check the script's `--help` output
2. Review the documentation files
3. Check for error messages in the output
4. Ensure all prerequisites are installed

## License

These scripts are part of Soul Web Server and follow the same license.
