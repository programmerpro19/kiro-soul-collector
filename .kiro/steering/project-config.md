# Project Configuration Best Practices

## Core Principle: Project-Local Everything

All tooling, dependencies, and configurations must be scoped to the project directory to ensure reproducible builds and avoid system-wide pollution.

## Rust Configuration

### Toolchain Management
```toml
# rust-toolchain.toml - Pin Rust version for project
[toolchain]
channel = "stable"
components = ["rustfmt", "clippy", "rust-src"]
targets = ["wasm32-unknown-unknown"]
```

### Project-Local Cargo Config
```toml
# .cargo/config.toml - Project-specific Cargo settings
[build]
target-dir = "target"

[target.wasm32-unknown-unknown]
rustflags = ["-C", "opt-level=s"]

[env]
RUSTFLAGS = "-D warnings"
```

### Dependencies in Cargo.toml Only
- Never use `cargo install` for project tools
- Use `cargo run --bin tool_name` for project-specific binaries
- Pin exact versions for reproducible builds

## Node.js/TypeScript Configuration

### Package Manager Lock Files
- Always commit `package-lock.json` or `yarn.lock`
- Use `npm ci` in CI/CD, not `npm install`
- Specify exact Node.js version in `.nvmrc`

### Project-Local Tool Installation
```json
// package.json - All tools as devDependencies
{
  "devDependencies": {
    "typescript": "^5.0.0",
    "vite": "^4.0.0",
    "@types/node": "^18.0.0",
    "eslint": "^8.0.0",
    "prettier": "^2.8.0"
  },
  "scripts": {
    "tsc": "npx tsc",
    "lint": "npx eslint",
    "format": "npx prettier"
  }
}
```

### Node Version Management
```bash
# .nvmrc - Pin Node.js version
18.17.0
```

## IDE and Editor Configuration

### VS Code Workspace Settings
```json
// .vscode/settings.json - Project-specific IDE config
{
  "rust-analyzer.cargo.target": "wasm32-unknown-unknown",
  "typescript.preferences.includePackageJsonAutoImports": "on",
  "eslint.workingDirectories": ["./soul-collector-ui", "./wasm-bridge-ts"],
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  }
}
```

### Recommended Extensions
```json
// .vscode/extensions.json - Suggested extensions for project
{
  "recommendations": [
    "rust-lang.rust-analyzer",
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode"
  ]
}
```

## Build Tool Configuration

### Vite Configuration (Project-Local)
```typescript
// vite.config.ts - All paths relative to project root
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: './soul-collector-ui',
  build: {
    outDir: '../dist',
    emptyOutDir: true
  },
  server: {
    fs: {
      allow: ['..'] // Allow access to WASM files in parent dirs
    }
  }
});
```

### TypeScript Configuration
```json
// tsconfig.json - Project-scoped TypeScript config
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"],
      "@wasm/*": ["../soul-core-rs/pkg/*"]
    }
  },
  "include": ["src/**/*", "../wasm-bridge-ts/src/**/*"],
  "exclude": ["node_modules", "dist", "target"]
}
```

## Environment and Secrets Management

### Environment Variables
```bash
# .env.example - Template for required environment variables
RUST_LOG=info
WASM_PACK_PROFILE=release
NODE_ENV=development
```

### Git Configuration
```gitignore
# .gitignore - Exclude build artifacts and local configs
target/
node_modules/
dist/
.env
.env.local
*.log
.DS_Store
```

## CI/CD Configuration Principles

### Dockerfile (Project-Local Dependencies)
```dockerfile
# Use specific versions, install to project directory
FROM node:18.17.0-alpine AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM rust:1.70.0 AS backend
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
RUN cargo fetch
```

## Forbidden Practices

### Never Use Global Installation
- ❌ `npm install -g typescript`
- ❌ `cargo install wasm-pack`
- ❌ Global ESLint or Prettier configs
- ❌ System-wide Rust toolchain modifications

### Always Use Project-Local
- ✅ `npx typescript`
- ✅ `cargo run --bin wasm-pack`
- ✅ Project `.eslintrc.js` and `.prettierrc`
- ✅ `rust-toolchain.toml` for version pinning

## Verification Commands

### Check Project Isolation
```bash
# Verify no global dependencies are used
npm ls -g --depth=0  # Should show minimal global packages
rustup show          # Should use project toolchain
node --version       # Should match .nvmrc

# Verify reproducible builds
rm -rf node_modules target dist
npm ci && cargo build --release
```

### Development Environment Setup
```bash
# Fresh environment setup (should work without global tools)
git clone <repo>
cd <repo>
nvm use              # Use project Node version
npm ci               # Install exact dependencies
cargo build          # Use project Rust toolchain
```

## Documentation Requirements

Every configuration file must include:
1. Comments explaining project-specific settings
2. Version constraints with reasoning
3. Links to official documentation for complex configurations
4. Instructions for local development setup

This ensures new developers can set up the project without polluting their system or requiring specific global tool versions.