# Soul Collector WASM Bridge

TypeScript bridge layer for integrating the Rust WASM core with React components. This module provides type-safe interfaces and handles serialization between JavaScript and WebAssembly.

## Overview

The WASM bridge serves as the interface between the compiled Rust system monitoring core and the React frontend. It handles:

- **WASM Module Initialization**: Proper lifecycle management of the WebAssembly module
- **Type Safety**: TypeScript interfaces that exactly match Rust structs
- **Error Handling**: Structured error handling across the FFI boundary
- **Callback Management**: Registration of JavaScript callbacks for Rust to call
- **Memory Management**: Proper cleanup and resource management

## Installation

This package is part of the Soul Collector web workspace. Install dependencies from the root web directory:

```bash
cd soul-collector-web
npm run install:all
```

## Usage

### Basic Setup

```typescript
import { createWasmBridge, createDefaultWasmBridgeConfig } from 'soul-collector-wasm-bridge';

// Create bridge with default configuration
const config = createDefaultWasmBridgeConfig();
const bridge = createWasmBridge(config);

// Initialize WASM module
await bridge.initialize();

// Get system metrics
const metrics = await bridge.getSystemMetrics();
console.log('CPU Usage:', metrics.cpu_usage);
```

### Advanced Configuration

```typescript
import { createWasmBridge, WasmBridgeConfig } from 'soul-collector-wasm-bridge';

const config: WasmBridgeConfig = {
  polling_interval_ms: 2000,
  enable_process_monitoring: true,
  resource_thresholds: {
    cpu_threshold: 85.0,
    memory_threshold: 95.0,
    disk_threshold: 98.0,
    monitor_cpu: true,
    monitor_memory: true,
    monitor_disk: true,
    alert_cooldown_seconds: 30,
    max_alerts_history: 50
  },
  enable_callbacks: true
};

const bridge = createWasmBridge(config);
```

### Monitoring with Callbacks

```typescript
// Listen for resource events
window.addEventListener('resourceLog', (event) => {
  console.log('Resource Event:', event.detail);
});

// Listen for high usage alerts
window.addEventListener('highUsageAlert', (event) => {
  console.log('High Usage Alert:', event.detail);
});

// Start monitoring
await bridge.startMonitoring(1000); // 1 second interval

// Stop monitoring
await bridge.stopMonitoring();

// Clean up resources
bridge.cleanup();
```

### Error Handling

```typescript
import { handleWasmCall, WasmBridgeError } from 'soul-collector-wasm-bridge';

try {
  const metrics = await handleWasmCall(
    () => bridge.getSystemMetrics(),
    'Getting system metrics'
  );
} catch (error) {
  if (error instanceof WasmBridgeError) {
    console.error(`WASM Error [${error.code}]:`, error.message);
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## API Reference

### Main Exports

- `createWasmBridge(config)` - Factory function for creating bridge instances
- `createDefaultWasmBridgeConfig()` - Creates default configuration
- `handleWasmCall(fn, context)` - Wrapper for structured error handling
- `WasmBridgeError` - Custom error class for WASM-related errors

### Type Definitions

All TypeScript interfaces exactly match the Rust structs:

- `SystemMetrics` - Complete system metrics snapshot
- `ProcessMetrics` - Process-level resource usage
- `HighUsageAlert` - Resource threshold alerts
- `ResourceLog` - FFI callback event data
- `WasmBridgeConfig` - Bridge configuration options

### WasmBridge Interface

```typescript
interface WasmBridge {
  initialize(): Promise<void>;
  getSystemMetrics(): Promise<SystemMetrics>;
  startMonitoring(intervalMs: number): Promise<void>;
  stopMonitoring(): Promise<void>;
  isMonitoringActive(): boolean;
  getMonitoringInterval(): number | null;
  processSystemDataWithLogging(dataSizeBytes: number): Promise<number>;
  isSupported(): boolean;
  cleanup(): void;
}
```

## Build Process

The bridge depends on the CLI project being compiled to WASM:

```bash
# Build WASM module from CLI project
npm run build:wasm

# Build TypeScript bridge
npm run build:ts

# Build everything
npm run build

# Development mode (faster builds)
npm run dev:wasm
npm run dev
```

## File Structure

```
wasm-bridge/
├── src/
│   ├── index.ts       # Barrel exports
│   ├── types.ts       # Type definitions matching Rust structs
│   └── wasm-loader.ts # WASM module initialization and management
├── scripts/
│   └── verify-build.js # Build verification script
├── pkg/               # Generated WASM files (created by wasm-pack)
├── dist/              # Compiled TypeScript output
├── package.json       # Dependencies and build scripts
├── tsconfig.json      # TypeScript configuration
├── .eslintrc.js       # ESLint configuration
├── .nvmrc             # Node.js version specification
└── README.md          # This file
```

## Development

### Prerequisites

- Node.js 18.17.0 (specified in `.nvmrc`)
- Rust toolchain with `wasm32-unknown-unknown` target
- wasm-pack for building WASM modules

### Development Workflow

1. **Make changes to Rust CLI project**
2. **Rebuild WASM module**: `npm run build:wasm`
3. **Update TypeScript interfaces** if Rust structs changed
4. **Test the bridge**: `npm run test`
5. **Verify build**: `npm run verify`

### Type Safety

The TypeScript interfaces must exactly match the Rust structs. When adding new Rust structs:

1. Add corresponding TypeScript interface in `types.ts`
2. Export the interface in `index.ts`
3. Update the WASM bridge methods if needed
4. Test serialization/deserialization

### Callback Protocol

The bridge registers global JavaScript functions that Rust can call:

- `logResourceEvent(event)` - Resource logging callback
- `alertHighUsage(alert)` - High usage alert callback  
- `reportError(error)` - Error reporting callback

These callbacks emit DOM events that React components can listen to.

## Troubleshooting

### WASM Module Not Found

If you see import errors for the WASM module:

1. Ensure the CLI project builds: `cd ../../soul-core-cli && cargo build`
2. Build the WASM module: `npm run build:wasm`
3. Check that `pkg/` directory contains generated files

### TypeScript Compilation Errors

For TypeScript errors:

1. Check that all dependencies are installed: `npm install`
2. Verify TypeScript version matches: `npx tsc --version`
3. Clean and rebuild: `npm run clean && npm run build`

### Callback Issues

If callbacks aren't working:

1. Ensure callbacks are registered before WASM initialization
2. Check browser console for callback registration messages
3. Verify `enable_callbacks: true` in configuration

## Contributing

When contributing to the WASM bridge:

1. Maintain exact type correspondence with Rust structs
2. Use `handleWasmCall` for all WASM interactions
3. Add proper error handling and logging
4. Update this README for API changes
5. Run `npm run verify` before committing

## Related Documentation

- [CLI Project README](../../soul-core-cli/README.md) - Rust core implementation
- [Web Interface README](../README.md) - Overall web project documentation
- [FFI Protocol Guide](../../.kiro/steering/ffi-protocol.md) - WASM integration guidelines