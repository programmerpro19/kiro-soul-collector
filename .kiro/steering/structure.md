# Project Structure

## Repository Organization

### Root Level
```
├── .kiro/                    # Kiro IDE configuration and specs
│   ├── specs/               # Project specifications and requirements
│   └── steering/            # AI assistant guidance documents
├── Prompts/                 # Initial project prompts and documentation
├── README.md               # Project overview and getting started guide
└── .gitignore              # Git ignore patterns for Node.js/Rust projects
```

### Planned Structure (Implementation Phase)

```
├── soul-core-cli/          # Independent Rust CLI project
│   ├── src/
│   │   ├── lib.rs          # Library entry point and WASM exports
│   │   ├── main.rs         # CLI application entry point
│   │   ├── metrics/        # System metrics collection modules
│   │   ├── process/        # Process monitoring and alerting
│   │   ├── logging/        # Structured logging system
│   │   └── cli/            # Command-line interface implementation
│   ├── Cargo.toml         # Rust dependencies and build configuration
│   ├── rust-toolchain.toml # Rust version pinning
│   ├── .cargo/
│   │   └── config.toml    # Project-local Cargo configuration
│   ├── tests/             # Rust unit and integration tests
│   └── README.md          # CLI-specific documentation
├── soul-collector-web/     # Web interface project
│   ├── wasm-bridge/       # TypeScript WASM bridge layer
│   │   ├── src/
│   │   │   ├── index.ts    # Main bridge interface
│   │   │   ├── types.ts    # TypeScript type definitions
│   │   │   └── wasm-loader.ts # WASM module initialization
│   │   ├── package.json   # Bridge dependencies
│   │   └── tsconfig.json  # TypeScript configuration
│   ├── ui/                # React frontend application
│   │   ├── src/
│   │   │   ├── components/ # React UI components
│   │   │   │   ├── metrics/ # System metrics display components
│   │   │   │   ├── process/ # Process monitoring components
│   │   │   │   ├── themes/  # CRT theme system components
│   │   │   │   └── common/  # Shared UI components
│   │   │   ├── hooks/      # Custom React hooks for WASM integration
│   │   │   ├── styles/     # Theme definitions and CRT effects
│   │   │   ├── utils/      # Utility functions and helpers
│   │   │   └── App.tsx     # Main application component
│   │   ├── package.json   # React dependencies
│   │   ├── vite.config.ts # Vite build configuration
│   │   └── .nvmrc         # Node.js version pinning
│   ├── package.json       # Root web project configuration
│   └── README.md          # Web interface documentation
├── docs/                  # Shared documentation
└── README.md              # Overall project documentation
```

## Naming Conventions

### Rust Code
- **Modules**: snake_case (e.g., `system_metrics`, `process_monitor`)
- **Structs/Enums**: PascalCase (e.g., `SystemMetrics`, `ResourceThreshold`)
- **Functions/Variables**: snake_case (e.g., `collect_cpu_usage`, `memory_stats`)
- **Constants**: SCREAMING_SNAKE_CASE (e.g., `DEFAULT_POLL_INTERVAL`)

### TypeScript/React
- **Files**: kebab-case for components (e.g., `cpu-monitor.tsx`)
- **Components**: PascalCase (e.g., `CpuMonitor`, `ThemeProvider`)
- **Hooks**: camelCase with "use" prefix (e.g., `useSystemMetrics`, `useWasmBridge`)
- **Interfaces/Types**: PascalCase (e.g., `SystemMetrics`, `WasmBridgeConfig`)
- **Variables/Functions**: camelCase (e.g., `systemMetrics`, `initializeWasm`)

### File Organization Patterns

#### Component Structure
```typescript
// Component files should follow this pattern:
components/
├── metrics/
│   ├── cpu-monitor/
│   │   ├── index.tsx       # Main component export
│   │   ├── cpu-monitor.tsx # Component implementation
│   │   └── cpu-monitor.styles.ts # Styled components
│   └── memory-display/
│       ├── index.tsx
│       ├── memory-display.tsx
│       └── memory-display.styles.ts
```

#### Rust Module Structure
```rust
// Rust modules should be organized by functionality:
src/
├── metrics/
│   ├── mod.rs              # Module exports
│   ├── cpu.rs              # CPU metrics collection
│   ├── memory.rs           # Memory metrics collection
│   └── network.rs          # Network metrics collection
├── process/
│   ├── mod.rs
│   ├── monitor.rs          # Process monitoring logic
│   └── alerts.rs           # Alert generation system
```

## Configuration Files

### Build Configuration
- **Cargo.toml**: Rust workspace configuration with CLI and WASM targets
- **package.json**: Root package.json for workspace management
- **vite.config.ts**: Frontend build configuration with WASM integration
- **tsconfig.json**: TypeScript compiler configuration

### Development Tools
- **.gitignore**: Comprehensive ignore patterns for Rust, Node.js, and build artifacts
- **rust-toolchain.toml**: Rust toolchain version specification
- **.github/workflows/**: CI/CD pipeline configuration (future)

## Import/Export Patterns

### Rust Exports (WASM)
```rust
// lib.rs - Clean WASM exports
#[wasm_bindgen]
pub fn get_system_metrics() -> JsValue;

#[wasm_bindgen]
pub fn start_monitoring(interval_ms: u32) -> Promise;
```

### TypeScript Bridge
```typescript
// Clean re-exports from bridge layer
export { WasmBridge } from './wasm-loader';
export type { SystemMetrics, ProcessMetrics } from './types';
```

### React Component Exports
```typescript
// Barrel exports for clean imports
export { CpuMonitor } from './cpu-monitor';
export { MemoryDisplay } from './memory-display';
export { ThemeProvider } from './theme-provider';
```