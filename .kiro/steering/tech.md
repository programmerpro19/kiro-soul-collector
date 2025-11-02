# Technology Stack

## Core Technologies

### Backend/Core
- **Rust**: High-performance system metrics collection core
- **WebAssembly (WASM)**: Rust compilation target for web integration
- **wasm-bindgen**: Rust-WASM-JavaScript FFI bindings
- **wasm-pack**: Build tool for generating WASM packages

### Key Rust Dependencies
- **sysinfo**: Cross-platform system information collection
- **clap**: Command-line argument parsing
- **serde**: Serialization/deserialization framework
- **tokio**: Asynchronous runtime for concurrent operations
- **console**: Terminal styling and formatting

### Frontend
- **React**: Component-based UI framework
- **TypeScript**: Type-safe JavaScript development
- **Vite**: Fast build tool and development server
- **CSS-in-JS/Styled Components**: Dynamic theming system

### Build System
- **Cargo**: Rust package manager and build system
- **npm/yarn**: JavaScript package management
- **Cross-compilation**: Multi-platform Rust builds

## Common Commands

### Rust Development
```bash
# Build CLI tool
cargo build --release

# Run CLI tool
cargo run -- monitor --interval 1000

# Build WASM module
wasm-pack build --target web --out-dir pkg

# Run Rust tests
cargo test

# Cross-compile for different platforms
cargo build --target x86_64-pc-windows-gnu
```

### Frontend Development
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run TypeScript checks
npm run type-check

# Run tests
npm test
```

### Integration Commands
```bash
# Build both Rust WASM and React app
npm run build:all

# Development with hot reload
npm run dev:full

# Clean all build artifacts
npm run clean
```

## Architecture Patterns

### Data Flow
- **CLI Mode**: Direct system metrics collection → Terminal output/JSON logs
- **Web Mode**: System metrics → WASM → TypeScript Bridge → React Components
- **FFI Channel**: Rust → JavaScript callbacks for real-time alerts

### Error Handling
- Rust: Result<T, E> pattern with custom error types
- TypeScript: Promise-based async/await with try-catch
- React: Error boundaries for component-level error handling

### Performance Considerations
- WASM bundle optimization with `wee_alloc` and size optimizations
- React component memoization for high-frequency metric updates
- Efficient polling intervals to balance responsiveness and resource usage