/**
 * Soul Collector WASM Bridge
 * 
 * TypeScript bridge layer for integrating the Rust WASM core with React components.
 * Provides type-safe interfaces and handles serialization between JavaScript and WASM.
 */

// Re-export main bridge interface
export { WasmBridge } from './wasm-loader';

// Re-export all type definitions
export type {
  SystemMetrics,
  ProcessMetrics,
  HighUsageAlert,
  MemoryMetrics,
  DiskMetrics,
  NetworkMetrics,
  GpuMetrics,
  SystemInfo,
  DiskUsage,
  ProcessStatus,
  ResourceType,
  WasmError,
  WasmBridgeConfig
} from './types';

// Re-export error classes
export { WasmBridgeError } from './wasm-loader';