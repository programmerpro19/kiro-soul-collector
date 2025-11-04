# Development Workflow Guide

This guide covers the enhanced development workflow for the Frankenstein Soul Collector project, including coordinated build scripts, hot reload support, and comprehensive error handling.

## Quick Start

### First Time Setup

```bash
# Clone and setup
git clone <repository>
cd frankenstein-soul-collector

# Install dependencies and build WASM
npm run setup

# Start development with hot reload
npm run dev:watch
```

### Daily Development

```bash
# Quick start (if WASM already built)
npm run dev:quick

# Full development with WASM rebuild
npm run dev

# Development with WASM hot reload monitoring
npm run dev:watch
```

## Development Scripts Overview

### Core Development Commands

| Command                | Description                      | Use Case                |
| ---------------------- | -------------------------------- | ----------------------- |
| `npm run dev`          | Standard development setup       | UI/bridge changes only  |
| `npm run dev:watch`    | Development with WASM hot reload | Rust + web development  |
| `npm run dev:quick`    | Skip WASM rebuild if exists      | Quick UI iteration      |
| `npm run pipeline:dev` | Full development build pipeline  | Clean development build |

### Build and Validation Commands

| Command                 | Description                  | Use Case            |
| ----------------------- | ---------------------------- | ------------------- |
| `npm run pipeline:prod` | Full production build        | Release preparation |
| `npm run pipeline:ci`   | CI/CD build pipeline         | Automated builds    |
| `npm run validate:dev`  | Quick development validation | Check current state |
| `npm run validate:full` | Comprehensive validation     | Pre-commit checks   |

### WASM-Specific Commands

| Command              | Description                  | Use Case                 |
| -------------------- | ---------------------------- | ------------------------ |
| `npm run wasm:dev`   | Build WASM once (dev mode)   | Quick WASM rebuild       |
| `npm run wasm:watch` | WASM hot reload monitoring   | Rust-focused development |
| `npm run wasm:prod`  | Build WASM (production mode) | Optimized WASM build     |
| `npm run error:wasm` | WASM error diagnostics       | Troubleshooting builds   |

## Development Workflows

### 1. Frontend-Focused Development

When working primarily on React UI components:

```bash
# Quick start without WASM rebuild
npm run dev:quick

# Or use the web-specific commands
cd soul-collector-web
npm run dev
```

**Features:**

- Skips WASM rebuild if package exists
- Fast startup for UI iteration
- Vite hot reload for React components
- Theme switching validation

### 2. Rust-Focused Development

When working on system metrics collection or CLI features:

```bash
# Start with WASM hot reload
npm run dev:watch

# Or use dedicated WASM watcher
npm run wasm:watch
```

**Features:**

- Monitors all `.rs` files and `Cargo.toml`
- Debounced rebuilds (waits for changes to settle)
- Automatic browser refresh via Vite
- Retry logic for failed builds
- Build validation and error reporting

### 3. Full-Stack Development

When working across Rust and web components:

```bash
# Full coordinated development
npm run dev

# With comprehensive monitoring
npm run dev:watch
```

**Features:**

- Coordinated build pipeline
- WASM compilation before web servers
- Error handling for build failures
- Integrated validation

### 4. Production Build Workflow

For release preparation and CI/CD:

```bash
# Full production build
npm run pipeline:prod

# CI-specific build
npm run pipeline:ci

# Clean everything first
npm run pipeline:clean && npm run pipeline:prod
```

**Features:**

- Complete build pipeline validation
- Rust CLI + WASM + Web builds
- Comprehensive test execution
- Build artifact verification
- Performance optimization

## Hot Reload System

### WASM Hot Reload

The WASM hot reload system provides automatic rebuilding when Rust source files change:

```bash
# Start WASM hot reload monitoring
./scripts/wasm-hot-reload.sh watch

# Or through npm
npm run wasm:watch
```

**How it works:**

1. Monitors `soul-core-cli/src/` and `Cargo.toml`
2. Detects file changes with 1-second polling
3. Debounces changes (waits 2 seconds after last change)
4. Rebuilds WASM module with retry logic
5. Validates build output
6. Triggers browser refresh by touching bridge files

**Configuration:**

- Watch interval: 1 second
- Debounce time: 2 seconds
- Max retries: 3
- Retry delay: 1 second

### Web Hot Reload

Standard Vite hot reload for web components:

- React component changes: Instant hot reload
- TypeScript changes: Fast refresh with type checking
- CSS/styling changes: Instant application
- Theme switching: Immediate visual updates

## Error Handling and Troubleshooting

### Automatic Error Handling

The development workflow includes comprehensive error handling:

1. **WASM Build Failures**: Automatic retry with exponential backoff
2. **Dependency Issues**: Automatic installation validation
3. **Build Validation**: Comprehensive artifact checking
4. **Environment Issues**: Prerequisite validation and suggestions

### Manual Troubleshooting

#### WASM Build Issues

```bash
# Diagnose WASM build problems
npm run error:wasm

# Check prerequisites
./scripts/wasm-error-handler.sh check

# Attempt automatic fixes
./scripts/wasm-error-handler.sh fix
```

#### Development Environment Issues

```bash
# Validate development setup
npm run validate:dev

# Comprehensive validation
npm run validate:full

# Clean and rebuild everything
npm run pipeline:clean
npm run pipeline:dev
```

#### Common Issues and Solutions

| Issue                | Symptoms                           | Solution                                   |
| -------------------- | ---------------------------------- | ------------------------------------------ |
| WASM target missing  | `wasm32-unknown-unknown not found` | `rustup target add wasm32-unknown-unknown` |
| wasm-pack not found  | `wasm-pack command not found`      | Install wasm-pack                          |
| Node modules missing | Import errors in web components    | `npm run setup`                            |
| Stale WASM cache     | Old WASM behavior persists         | `npm run pipeline:clean`                   |
| Port conflicts       | Development server won't start     | Check ports 3000, 5173                     |

## Build Pipeline Architecture

### Development Pipeline (`npm run pipeline:dev`)

```
1. Environment Validation
   ├── Check required tools (cargo, node, npm, wasm-pack)
   ├── Verify versions and compatibility
   └── Install WASM target if missing

2. Clean Build Artifacts
   ├── Remove previous WASM packages
   ├── Clean TypeScript build outputs
   └── Clear web build caches

3. WASM Module Build
   ├── Compile Rust to WASM (dev mode)
   ├── Generate TypeScript definitions
   └── Validate output files

4. Web Dependencies
   ├── Install root dependencies
   ├── Install bridge dependencies
   └── Install UI dependencies

5. TypeScript Bridge Build
   ├── Type checking
   ├── Compilation to JavaScript
   └── Output validation
```

### Production Pipeline (`npm run pipeline:prod`)

Includes all development steps plus:

```
6. Rust CLI Build
   ├── Release mode compilation
   ├── Binary optimization
   └── Size validation

7. React UI Build
   ├── TypeScript compilation
   ├── Vite production build
   ├── Asset optimization
   └── Bundle analysis

8. Test Execution
   ├── Rust unit tests
   ├── TypeScript bridge tests
   ├── React component tests
   └── Integration validation

9. Final Validation
   ├── Comprehensive build check
   ├── Artifact verification
   └── Performance validation
```

## Performance Optimization

### Development Performance

- **Incremental builds**: Only rebuild changed components
- **Parallel processing**: Concurrent bridge and UI development
- **Smart caching**: Preserve WASM builds when possible
- **Debounced rebuilds**: Avoid excessive WASM compilation

### Build Performance

- **Parallel compilation**: Use multiple CPU cores where possible
- **Optimized WASM**: Size and speed optimizations for production
- **Tree shaking**: Remove unused code in web builds
- **Asset optimization**: Compress and optimize web assets

## Integration with IDEs

### VS Code Configuration

The project includes VS Code workspace settings for optimal development:

```json
{
  "rust-analyzer.cargo.target": "wasm32-unknown-unknown",
  "typescript.preferences.includePackageJsonAutoImports": "on",
  "eslint.workingDirectories": [
    "./soul-collector-web/wasm-bridge",
    "./soul-collector-web/ui"
  ]
}
```

### Recommended Extensions

- `rust-lang.rust-analyzer`: Rust language support
- `ms-vscode.vscode-typescript-next`: TypeScript support
- `bradlc.vscode-tailwindcss`: CSS support
- `esbenp.prettier-vscode`: Code formatting

## Continuous Integration

### GitHub Actions Integration

The build pipeline is designed for CI/CD integration:

```yaml
# Example GitHub Actions workflow
- name: Build Soul Collector
  run: npm run pipeline:ci

- name: Validate Build
  run: npm run validate:full

- name: Run Tests
  run: npm run test:all
```

### Docker Integration

The project supports containerized builds:

```bash
# Build in Docker environment
docker build -t soul-collector .

# Run development in container
docker run -p 3000:3000 -v $(pwd):/app soul-collector npm run dev
```

## Best Practices

### Development Workflow

1. **Start with validation**: Always run `npm run validate:dev` before starting work
2. **Use appropriate commands**: Choose the right development command for your work
3. **Monitor build output**: Watch for warnings and errors in the console
4. **Test frequently**: Run tests during development, not just at the end
5. **Clean when stuck**: Use `npm run pipeline:clean` to reset build state

### Code Changes

1. **Rust changes**: Use `npm run dev:watch` for automatic WASM rebuilds
2. **Web changes**: Use `npm run dev:quick` for faster iteration
3. **Cross-component changes**: Use full `npm run dev` for coordinated builds
4. **Before commits**: Run `npm run validate:full` and `npm run test:all`

### Troubleshooting

1. **Check prerequisites first**: Use error handler scripts for diagnostics
2. **Read error messages**: The scripts provide detailed error analysis
3. **Try automatic fixes**: Use built-in fix attempts before manual intervention
4. **Clean and rebuild**: When in doubt, clean everything and start fresh
5. **Check documentation**: Refer to this guide and script help output

This enhanced development workflow provides a robust, efficient, and developer-friendly environment for working on the Soul Collector project across both Rust and web components.
