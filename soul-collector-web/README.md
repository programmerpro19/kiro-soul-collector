# Soul Collector Web Interface

The web interface for the Frankenstein Soul Collector system monitoring application. This project provides a haunting retro-CRT styled React frontend that integrates with the Rust WASM core for real-time system metrics visualization.

## Project Structure

```
soul-collector-web/
├── wasm-bridge/           # TypeScript WASM bridge layer
│   ├── src/
│   │   ├── index.ts       # Main bridge interface exports
│   │   ├── types.ts       # TypeScript type definitions matching Rust structs
│   │   └── wasm-loader.ts # WASM module initialization and management
│   ├── package.json       # Bridge dependencies and build scripts
│   └── tsconfig.json      # TypeScript configuration for bridge
├── ui/                    # React frontend application
│   ├── src/
│   │   ├── main.tsx       # Application entry point
│   │   ├── App.tsx        # Main application component
│   │   └── vite-env.d.ts  # Vite environment type definitions
│   ├── index.html         # HTML template with CRT base styling
│   ├── package.json       # React dependencies and build scripts
│   ├── vite.config.ts     # Vite build configuration
│   └── tsconfig.json      # TypeScript configuration for React
├── package.json           # Root workspace configuration
└── README.md              # This file
```

## Prerequisites

- **Node.js**: Version 18.17.0 or higher (specified in `.nvmrc`)
- **npm**: Version 9.0.0 or higher
- **Rust**: Required for WASM compilation (see `../soul-core-cli/README.md`)
- **wasm-pack**: For building the Rust CLI project to WASM

## Development Setup

### 1. Install Dependencies

From the `soul-collector-web/` directory:

```bash
# Install all workspace dependencies
npm run install:all

# Or install individually
npm install                    # Root workspace
npm install --workspace=wasm-bridge  # WASM bridge
npm install --workspace=ui           # React UI
```

### 2. Build WASM Module

The web interface depends on the CLI project being compiled to WASM:

```bash
# Build WASM module from CLI project
npm run build:wasm

# For development (unoptimized, faster builds)
npm run dev:wasm
```

This compiles the `../soul-core-cli` Rust project to WebAssembly and places the generated files in `wasm-bridge/pkg/`.

### 3. Development Server

Start the development environment:

```bash
# Start both WASM bridge and React UI in development mode
npm run dev

# Or start components individually
npm run dev:bridge  # TypeScript bridge compilation
npm run dev:ui      # React development server
```

The React development server will be available at `http://localhost:3000`.

### 4. Production Build

Build for production deployment:

```bash
# Build everything (WASM + Bridge + UI)
npm run build

# Or build components individually
npm run build:wasm    # Compile CLI to WASM
npm run build:bridge  # Build TypeScript bridge
npm run build:ui      # Build React application
```

## Architecture Overview

### WASM Bridge Layer (`wasm-bridge/`)

The TypeScript bridge layer provides:

- **Type Safety**: TypeScript interfaces that exactly match Rust structs
- **WASM Integration**: Handles module initialization and memory management
- **Error Handling**: Structured error handling across the FFI boundary
- **Callback Management**: Registers JavaScript callbacks for Rust to call

Key files:
- `types.ts`: Type definitions matching Rust structs exactly
- `wasm-loader.ts`: WASM module lifecycle management
- `index.ts`: Clean re-exports for React components

### React UI Layer (`ui/`)

The React frontend provides:

- **Retro-CRT Aesthetic**: Haunting visual design with scanlines and effects
- **Real-time Metrics**: Live system monitoring displays
- **Theme System**: Configurable Retro Green and Kiro Purple Ghost themes
- **Component Architecture**: Modular, reusable UI components

## Build Pipeline

The build process follows this sequence:

1. **WASM Compilation**: Rust CLI project → WebAssembly module
2. **Bridge Compilation**: TypeScript bridge → JavaScript with type definitions
3. **UI Build**: React application → Optimized static assets

### Build Scripts

```bash
# Development workflow
npm run dev:wasm     # Compile WASM in development mode
npm run dev:bridge   # Watch TypeScript bridge compilation
npm run dev:ui       # Start React development server with hot reload

# Production workflow
npm run build:wasm   # Compile optimized WASM
npm run build:bridge # Build TypeScript bridge
npm run build:ui     # Build optimized React bundle
npm run build        # Build everything in sequence
```

## Configuration

### Node.js Version

The project uses Node.js 18.17.0 as specified in `ui/.nvmrc`. Use nvm to ensure the correct version:

```bash
cd ui/
nvm use  # Switches to Node.js 18.17.0
```

### TypeScript Configuration

- **Bridge Layer**: Configured for library compilation with declaration files
- **React Layer**: Configured for React with JSX support and path mapping
- **Shared Types**: Bridge types are accessible from React via path mapping

### Vite Configuration

The React application uses Vite with:

- **WASM Support**: Proper handling of WebAssembly modules
- **Path Aliases**: Clean imports with `@/` prefixes
- **Development Server**: Configured to allow access to WASM files
- **Build Optimization**: Code splitting and vendor chunking

## Development Workflow

### 1. Making Changes to Rust Core

When modifying the CLI project:

```bash
# Rebuild WASM module
npm run build:wasm

# Restart development server to pick up changes
npm run dev:ui
```

### 2. Adding New TypeScript Interfaces

When adding new Rust structs:

1. Update `wasm-bridge/src/types.ts` with matching TypeScript interfaces
2. Rebuild the bridge: `npm run build:bridge`
3. Use the new types in React components

### 3. React Component Development

Standard React development with additional considerations:

- All components must support both CRT themes
- Use the WASM bridge for system metrics data
- Follow the retro-CRT aesthetic guidelines

## Testing

```bash
# Run all tests
npm run test

# Run tests for specific workspace
npm run test --workspace=wasm-bridge
npm run test --workspace=ui

# Watch mode for development
npm run test:watch --workspace=ui
```

## Linting and Type Checking

```bash
# Type checking
npm run type-check

# Linting
npm run lint
npm run lint:fix  # Auto-fix issues
```

## Troubleshooting

### WASM Module Not Found

If you see errors about missing WASM modules:

1. Ensure the CLI project builds successfully: `cd ../soul-core-cli && cargo build`
2. Rebuild the WASM module: `npm run build:wasm`
3. Check that `wasm-bridge/pkg/` contains the generated files

### TypeScript Errors

For TypeScript compilation errors:

1. Ensure all dependencies are installed: `npm run install:all`
2. Check that TypeScript versions match across workspaces
3. Rebuild the bridge layer: `npm run build:bridge`

### Development Server Issues

If the development server fails to start:

1. Check Node.js version: `node --version` (should be 18.17.0+)
2. Clear build artifacts: `npm run clean`
3. Reinstall dependencies: `npm run install:all`

## Deployment

The built application is a static site that can be deployed to any static hosting service:

```bash
# Build for production
npm run build

# The built files are in ui/dist/
# Deploy the contents of ui/dist/ to your hosting service
```

### Environment Variables

For production deployment, you may need to configure:

- **Base URL**: If deploying to a subdirectory
- **API Endpoints**: If integrating with external services
- **Feature Flags**: For enabling/disabling features

## Contributing

When contributing to the web interface:

1. Follow the established project structure
2. Maintain TypeScript type safety across the WASM boundary
3. Ensure all components support both CRT themes
4. Add tests for new functionality
5. Update this README for significant changes

## Related Documentation

- [CLI Project README](../soul-core-cli/README.md) - Rust core implementation
- [Project Root README](../README.md) - Overall project documentation
- [FFI Protocol Guide](../.kiro/steering/ffi-protocol.md) - WASM integration guidelines
- [Aesthetic Guide](../.kiro/steering/aesthetic-guide.md) - CRT theme requirements