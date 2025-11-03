# Soul Collector Web Interface

The web interface for the Frankenstein Soul Collector system monitoring application. This project provides a haunting retro-CRT styled React frontend that integrates with the Rust WASM core for real-time system metrics visualization.

## Implementation Status

### ✅ Completed Components

**WASM Bridge Layer (`wasm-bridge/`)**

- Complete TypeScript bridge implementation with FFI protocol compliance
- Type-safe interfaces matching Rust structs exactly (SystemMetrics, ProcessMetrics, etc.)
- WASM module lifecycle management with proper initialization and cleanup
- Structured error handling with WasmBridgeError class and handleWasmCall wrapper
- JavaScript callback registration for real-time events (resource logs, alerts, errors)
- Comprehensive test suite with 100% module coverage
- Build verification system ensuring WASM compilation success
- Working examples demonstrating basic usage, monitoring, and error handling

**React UI Foundation (`ui/`)**

- Basic React application with retro-CRT aesthetic foundation
- Styled-components integration for theme-aware styling
- Base CRT effects: screen flicker animation, scanlines overlay, phosphor glow
- Vite configuration with WASM support and path aliases
- Testing setup with Vitest, React Testing Library, and jsdom
- Development server with hot reload and WASM file access

**Build System & Workspace**

- npm workspaces configuration for multi-package management
- Coordinated build pipeline: WASM compilation → TypeScript bridge → React UI
- Development workflow with watch modes and concurrent processes
- Clean scripts for build artifacts and dependency management
- Node.js 18.17.0+ requirement with .nvmrc files
- ✅ Complete build pipeline validated and functional (November 2025)

### 🚧 In Progress / Partially Implemented

**Theme System**

- Basic retro-green CRT styling implemented in App.tsx
- Scanlines and screen flicker effects active
- Missing: Complete theme provider, Kiro Purple Ghost theme, theme switching

**WASM Integration**

- WASM module successfully compiled and available in `wasm-bridge/pkg/`
- Bridge interfaces defined but not yet connected to React components
- Missing: React hooks for WASM data consumption, real-time metrics display

### ❌ Not Yet Implemented

**React UI Components**

- System metrics display components (CPU, memory, disk, network, GPU)
- Process monitoring interface with sortable tables and filtering
- High usage alert system with notifications and history
- Theme switching controls and persistence
- Log viewer with virtual scrolling and filtering
- Data export functionality

**Advanced Features**

- Real-time monitoring with configurable intervals
- Interactive charts and visualizations
- Performance optimization for high-frequency updates
- Offline handling and error recovery
- Accessibility compliance and keyboard navigation

## Project Structure

```
soul-collector-web/
├── wasm-bridge/           # ✅ TypeScript WASM bridge layer (COMPLETE)
│   ├── src/
│   │   ├── index.ts       # Main bridge interface exports
│   │   ├── types.ts       # TypeScript type definitions matching Rust structs
│   │   └── wasm-loader.ts # WASM module initialization and management
│   ├── examples/          # Working usage examples
│   ├── scripts/           # Build verification tools
│   ├── pkg/              # Generated WASM files (from CLI project)
│   ├── dist/             # Compiled TypeScript output
│   ├── package.json       # Bridge dependencies and build scripts
│   └── tsconfig.json      # TypeScript configuration for bridge
├── ui/                    # 🚧 React frontend application (FOUNDATION)
│   ├── src/
│   │   ├── main.tsx       # Application entry point
│   │   ├── App.tsx        # Basic CRT-styled app shell
│   │   └── vite-env.d.ts  # Vite environment type definitions
│   ├── index.html         # HTML template with CRT base styling
│   ├── package.json       # React dependencies and build scripts
│   ├── vite.config.ts     # Vite build configuration with WASM support
│   └── tsconfig.json      # TypeScript configuration for React
├── package.json           # Root workspace configuration
└── README.md              # This file
```

## Prerequisites

- **Node.js**: Version 18.17.0 or higher (currently tested with v25.1.0)
- **npm**: Version 9.0.0 or higher (currently tested with v11.6.2)
- **Rust**: Required for WASM compilation (see `../soul-core-cli/README.md`)
- **wasm-pack**: Automatically installed as dependency for building WASM modules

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
# Build optimized WASM module from CLI project
npm run build:wasm

# For development (unoptimized, faster builds)
npm run dev:wasm
```

This compiles the `../soul-core-cli` Rust project to WebAssembly and places the generated files in `wasm-bridge/pkg/`. The WASM module is currently built and ready for integration.

### 3. Development Server

Start the development environment:

```bash
# Start both WASM bridge and React UI in development mode
npm run dev

# Or start components individually
npm run dev:bridge  # TypeScript bridge watch mode
npm run dev:ui      # React development server
```

The React development server will be available at `http://localhost:3000` with a basic CRT-styled interface showing the project initialization status.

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

### WASM Bridge Layer (`wasm-bridge/`) - ✅ COMPLETE

The TypeScript bridge layer provides:

- **Type Safety**: Complete TypeScript interfaces matching all Rust structs exactly
- **WASM Integration**: Full module initialization, lifecycle management, and memory cleanup
- **Error Handling**: Structured error handling with WasmBridgeError class and handleWasmCall wrapper
- **Callback Management**: JavaScript callback registration for real-time events (logs, alerts, errors)
- **FFI Protocol Compliance**: Strict adherence to serde-wasm-bindgen serialization standards

Key files:

- `types.ts`: Complete type definitions (SystemMetrics, ProcessMetrics, ResourceLog, etc.)
- `wasm-loader.ts`: Full WASM module lifecycle with callback system
- `index.ts`: Clean barrel exports with comprehensive test coverage
- `examples/basic-usage.ts`: Working examples for all bridge functionality

### React UI Layer (`ui/`) - 🚧 FOUNDATION COMPLETE

The React frontend currently provides:

- **Basic CRT Aesthetic**: Retro-green theme with scanlines, screen flicker, and phosphor glow
- **Styled Components**: Theme-aware styling system ready for expansion
- **Development Setup**: Vite configuration with WASM support and hot reload
- **Testing Framework**: Vitest + React Testing Library setup with working tests

**Ready for Implementation:**

- System metrics display components
- Real-time data integration via WASM bridge
- Complete theme system (Retro Green + Kiro Purple Ghost)
- Interactive monitoring interface

## Build Pipeline

The build process follows this sequence:

1. **WASM Compilation**: Rust CLI project → WebAssembly module (✅ Working)
2. **Bridge Compilation**: TypeScript bridge → JavaScript with type definitions (✅ Working)
3. **UI Build**: React application → Optimized static assets (✅ Working)

### Build Scripts

```bash
# Development workflow
npm run dev:wasm     # Compile WASM in development mode (fast builds)
npm run dev:bridge   # Watch TypeScript bridge compilation
npm run dev:ui       # Start React development server with hot reload
npm run dev          # Run all development processes concurrently

# Production workflow
npm run build:wasm   # Compile optimized WASM with size optimizations
npm run build:bridge # Build TypeScript bridge with declarations
npm run build:ui     # Build optimized React bundle with code splitting
npm run build        # Build everything in sequence with verification

# Utility scripts
npm run clean        # Clean all build artifacts and dependencies
npm run clean:wasm   # Clean only WASM build artifacts
npm run install:all  # Install dependencies for all workspaces
npm run test         # Run tests for all workspaces
npm run lint         # Lint all TypeScript code
npm run type-check   # Type check all TypeScript code
```

## Configuration

### Node.js Version

The project uses Node.js 18.17.0 as specified in `.nvmrc` files. Use nvm to ensure the correct version:

```bash
cd soul-collector-web/
nvm use  # Switches to Node.js 18.17.0 (if .nvmrc exists in root)
# Or in individual workspaces:
cd ui/ && nvm use
cd wasm-bridge/ && nvm use
```

### TypeScript Configuration

- **Bridge Layer**: Configured for library compilation with full declaration file generation
- **React Layer**: Configured for React with JSX support and comprehensive path mapping
- **Shared Types**: Bridge types accessible from React via `@wasm-bridge` alias
- **Strict Mode**: Both projects use strict TypeScript settings for type safety

### Vite Configuration

The React application uses Vite with:

- **WASM Support**: Full WebAssembly module handling with proper MIME types
- **Path Aliases**: Clean imports (`@/`, `@components/`, `@wasm-bridge/`)
- **Development Server**: Configured to allow access to WASM files and parent directories
- **Build Optimization**: Code splitting with vendor and WASM chunks
- **Asset Handling**: Includes `.wasm` files as assets for proper loading

## Development Workflow

### 1. Making Changes to Rust Core

When modifying the CLI project:

```bash
# Rebuild WASM module (automatically cleans old artifacts)
npm run build:wasm

# Development server will automatically reload with new WASM
# No manual restart needed due to Vite's file watching
```

### 2. Adding New TypeScript Interfaces

When adding new Rust structs:

1. Update `wasm-bridge/src/types.ts` with matching TypeScript interfaces
2. The bridge will auto-rebuild in watch mode: `npm run dev:bridge`
3. Use the new types in React components with full IntelliSense support

### 3. React Component Development

Current development setup supports:

- **Hot Module Replacement**: Instant updates for component changes
- **Type Safety**: Full TypeScript integration with WASM bridge types
- **CRT Styling**: Use styled-components with theme-aware properties
- **Testing**: Run `npm run test:watch` for continuous testing

**Next Steps for Component Development:**

- Create components in `ui/src/components/` following the planned structure
- Import WASM bridge types: `import type { SystemMetrics } from '@wasm-bridge'`
- Use the bridge: `import { createWasmBridge } from '@wasm-bridge'`

## Testing

```bash
# Run all tests across workspaces
npm run test

# Run tests for specific workspace
npm run test --workspace=wasm-bridge  # WASM bridge tests (✅ 8 passing)
npm run test --workspace=ui           # React component tests (✅ 4 passing)

# Watch mode for development
npm run test:watch --workspace=ui
npm run test:watch --workspace=wasm-bridge

# Current test coverage:
# - WASM bridge: Complete module structure and error handling tests
# - React UI: Basic component rendering and structure tests
# - Integration: WASM bridge creation and configuration validation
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
3. Verify files exist: `ls wasm-bridge/pkg/` should show `soul_core.js`, `soul_core_bg.wasm`, etc.
4. Run build verification: `cd wasm-bridge && npm run verify`

### TypeScript Errors

For TypeScript compilation errors:

1. Ensure all dependencies are installed: `npm run install:all`
2. Check TypeScript versions match: `npx tsc --version` in each workspace
3. Clear TypeScript cache: `rm -rf wasm-bridge/dist ui/dist`
4. Rebuild with type checking: `npm run type-check`

### Development Server Issues

If the development server fails to start:

1. Check Node.js version: `node --version` (should be 18.17.0+)
2. Clear all build artifacts: `npm run clean`
3. Reinstall all dependencies: `npm run install:all`
4. Check port availability: `lsof -i :3000` (default Vite port)

### Build Verification

The project includes build verification scripts:

```bash
# Verify WASM bridge build
cd wasm-bridge && npm run verify

# Check all expected files are present
npm run build && echo "Build successful"
```

## Deployment

The built application is a static site that can be deployed to any static hosting service:

```bash
# Build for production (includes WASM compilation and optimization)
npm run build

# The built files are in ui/dist/
# Deploy the contents of ui/dist/ to your hosting service
```

### Production Build Output

The build process generates:

- **Optimized React Bundle**: Code-split with vendor chunks
- **WASM Module**: Optimized WebAssembly with size optimizations
- **Type Definitions**: Full TypeScript declarations for development
- **Source Maps**: For debugging in production (optional)

### Deployment Considerations

- **WASM MIME Type**: Ensure your server serves `.wasm` files with `application/wasm` MIME type
- **Cross-Origin Headers**: May be needed for WASM loading in some environments
- **Static File Serving**: All files in `ui/dist/` should be served statically
- **Base URL**: Configure Vite's `base` option if deploying to a subdirectory

### Environment Variables

Currently supported:

- `NODE_ENV`: Automatically set by build process
- `__DEV__`: Development flag available in components
- Future: Theme persistence, API endpoints, feature flags

## Contributing

When contributing to the web interface:

1. **Follow Established Patterns**: Use the existing WASM bridge and styled-components patterns
2. **Maintain Type Safety**: All WASM interactions must use the bridge types and handleWasmCall wrapper
3. **CRT Aesthetic Compliance**: Follow the retro-CRT styling guidelines (scanlines, phosphor glow, theme colors)
4. **Test Coverage**: Add tests for new functionality using the existing Vitest setup
5. **Documentation**: Update this README for significant changes or new features

## Working Examples

The WASM bridge includes comprehensive examples demonstrating all functionality:

```bash
# View the working examples
cat wasm-bridge/examples/basic-usage.ts

# The examples demonstrate:
# - Basic metrics collection
# - Real-time monitoring with callbacks
# - Error handling patterns
# - WASM bridge lifecycle management
```

### Example Usage in React Components

```typescript
import { createWasmBridge, createDefaultWasmBridgeConfig } from "@wasm-bridge";
import type { SystemMetrics } from "@wasm-bridge";

// Create and initialize the bridge
const config = createDefaultWasmBridgeConfig();
const bridge = createWasmBridge(config);
await bridge.initialize();

// Get system metrics
const metrics: SystemMetrics = await bridge.getSystemMetrics();
console.log(`CPU Usage: ${metrics.cpu_usage}`);
console.log(`Memory: ${metrics.memory.usage_percentage}%`);

// Start real-time monitoring
await bridge.startMonitoring(1000); // 1 second interval
```

### Current Development Priorities

1. **System Metrics Components**: CPU, memory, disk, network, GPU display components
2. **WASM Integration**: Connect React components to the working WASM bridge
3. **Theme System**: Complete the theme provider and add Kiro Purple Ghost theme
4. **Process Monitoring**: Interactive process list with filtering and alerts
5. **Real-time Updates**: Implement live monitoring with configurable intervals

### Code Style

- **TypeScript**: Strict mode enabled, use proper typing
- **React**: Functional components with hooks
- **Styling**: styled-components with theme integration
- **Testing**: Comprehensive test coverage for new features

## Related Documentation

- [CLI Project README](../soul-core-cli/README.md) - Rust core implementation
- [Project Root README](../README.md) - Overall project documentation
- [FFI Protocol Guide](../.kiro/steering/ffi-protocol.md) - WASM integration guidelines
- [Aesthetic Guide](../.kiro/steering/aesthetic-guide.md) - CRT theme requirements
