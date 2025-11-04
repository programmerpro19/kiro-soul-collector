# Distribution Guide

This document outlines the distribution and publishing process for the Frankenstein Soul Collector project.

## Overview

The project is designed as two independent packages that can be distributed separately:

- **soul-core-cli**: Rust CLI tool published to crates.io
- **soul-collector-web**: Web interface published to npm

## Release Process

### 1. Automated Release Workflow

The project uses GitHub Actions for automated testing, building, and publishing:

```bash
# Prepare release (runs all tests and validation)
./scripts/prepare-release.sh 1.0.0

# Create and push tag (triggers automated publishing)
git tag v1.0.0
git push origin v1.0.0
```

### 2. Manual Release Steps

If you need to publish manually:

#### CLI Tool (crates.io)

```bash
cd soul-core-cli

# Update version
cargo update
cargo test --all-features

# Publish to crates.io
cargo publish --token $CARGO_REGISTRY_TOKEN
```

#### Web Interface (npm)

```bash
cd soul-collector-web

# Build WASM and web components
npm run build

# Publish to npm
npm publish --access public
```

### 3. Version Synchronization

Always ensure versions are synchronized across projects:

```bash
# Check current versions
npm run version:show

# Set new version for all projects
npm run version:set 1.0.0

# Verify synchronization
npm run version:check
```

## Distribution Targets

### CLI Tool Distribution

- **Primary**: crates.io (`cargo install soul-core-cli`)
- **Binaries**: GitHub Releases with cross-platform builds
- **Future**: Package managers (Homebrew, Chocolatey, etc.)

### Web Interface Distribution

- **Primary**: npm registry (`npm install soul-collector-web`)
- **Static**: Deployable to Vercel, Netlify, GitHub Pages
- **Future**: Docker containers, CDN distribution

## Package Configuration

### CLI Package Metadata

```toml
[package]
name = "soul-core-cli"
description = "High-performance system monitoring tool with CLI and WASM capabilities"
keywords = ["system-monitoring", "cli", "wasm", "metrics", "performance"]
categories = ["command-line-utilities", "system-tools", "wasm", "development-tools"]
license = "MIT"
repository = "https://github.com/your-org/frankenstein-soul-collector"
documentation = "https://docs.rs/soul-core-cli"
```

### Web Package Metadata

```json
{
  "name": "soul-collector-web",
  "description": "Web interface for Frankenstein Soul Collector system monitoring with retro-CRT aesthetic",
  "keywords": [
    "system-monitoring",
    "rust",
    "wasm",
    "react",
    "typescript",
    "retro-crt"
  ],
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/your-org/frankenstein-soul-collector.git"
  }
}
```

## Build Optimization

### CLI Binary Optimization

```toml
[profile.release]
opt-level = 3
lto = true
codegen-units = 1
panic = "abort"
```

### WASM Optimization

```toml
[package.metadata.wasm-pack.profile.release]
wasm-opt = ["-Oz", "--enable-mutable-globals"]
```

### Web Bundle Optimization

- Tree shaking for unused code
- WASM bundle compression
- Asset optimization and caching

## CI/CD Workflows

### Continuous Integration

- Cross-platform testing (Linux, macOS, Windows)
- Multiple Rust toolchain versions
- WASM compilation validation
- Web interface testing
- Security auditing

### Release Automation

- Triggered on version tags
- Cross-platform binary builds
- Automated publishing to registries
- GitHub release creation
- Asset generation and checksums

## Security Considerations

### Dependency Scanning

- Automated `cargo audit` for Rust dependencies
- `npm audit` for JavaScript dependencies
- Regular security updates

### Publishing Security

- Use of registry tokens in CI/CD
- Signed releases and checksums
- Vulnerability disclosure process

## Monitoring and Analytics

### Package Analytics

- Download statistics from crates.io
- npm package usage metrics
- GitHub release download tracking

### User Feedback

- GitHub Issues for bug reports
- Feature requests and discussions
- Community contributions

## Support and Documentation

### User Documentation

- Installation guides for all platforms
- Usage examples and tutorials
- API documentation (docs.rs, npm docs)

### Developer Documentation

- Contributing guidelines
- Architecture documentation
- Build and development setup

## Future Distribution Plans

### Package Managers

- Homebrew formula for macOS
- Chocolatey package for Windows
- Debian/Ubuntu packages
- Arch Linux AUR packages

### Container Distribution

- Docker images for both CLI and web
- Kubernetes deployment manifests
- Container registry publishing

### Web Distribution

- CDN hosting for web assets
- Progressive Web App (PWA) support
- Mobile-responsive deployment

## Troubleshooting

### Common Issues

1. **Version Mismatch**: Use `npm run version:check` to verify synchronization
2. **Build Failures**: Check Rust toolchain and Node.js versions
3. **Publishing Errors**: Verify registry tokens and permissions

### Support Channels

- GitHub Issues for bug reports
- Discussions for questions and feature requests
- Documentation wiki for guides and tutorials

## Changelog Management

Releases follow semantic versioning and maintain a comprehensive changelog:

- **Major**: Breaking changes, new architecture
- **Minor**: New features, enhancements
- **Patch**: Bug fixes, security updates

Each release includes detailed notes about CLI and web interface changes, installation instructions, and upgrade guidance.
