---
inclusion: always
---

# Web UI npm Command Path Requirements

## Core Requirement: Always Use Correct Working Directory

All npm commands for the soul-collector-web components must be executed from the `soul-collector-web` directory to ensure proper dependency resolution and build processes.

## Required Command Pattern

### Always Change to soul-collector-web Directory First
```bash
# Required: Navigate to soul-collector-web before any npm commands
cd soul-collector-web

# Then run npm commands
npm install
npm run dev
npm run build
npm test
```

### Forbidden Patterns
```bash
# ❌ Never run npm commands from project root for web components
npm install  # This will fail - wrong directory
npm run dev  # This will fail - wrong package.json

# ❌ Never use relative paths from root
npm --prefix soul-collector-web install  # Avoid this pattern
```

### Required Patterns
```bash
# ✅ Always use proper working directory
cd soul-collector-web && npm install
cd soul-collector-web && npm run dev
cd soul-collector-web && npm run build
cd soul-collector-web && npm test

# ✅ For UI-specific development
cd soul-collector-web/ui && npm run dev

# ✅ For wasm-bridge development  
cd soul-collector-web/wasm-bridge && npm run build
```

## Directory Structure Context

The soul-collector-web directory contains:
- `package.json` - Root web project configuration
- `ui/` - React frontend application with its own package.json
- `wasm-bridge/` - TypeScript WASM bridge with its own package.json

## Command Examples

### Development Workflow
```bash
# Start web development
cd soul-collector-web
npm run dev

# Build web components
cd soul-collector-web  
npm run build

# Run web tests
cd soul-collector-web
npm test
```

### Component-Specific Commands
```bash
# UI development
cd soul-collector-web/ui
npm run dev

# WASM bridge development
cd soul-collector-web/wasm-bridge
npm run build
```

This ensures all npm commands execute with the correct package.json and node_modules resolution for the web components.