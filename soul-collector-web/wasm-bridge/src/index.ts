/**
 * Soul Collector WASM Bridge
 * 
 * TypeScript bridge layer for integrating the Rust WASM core with React components.
 * Provides type-safe interfaces and handles serialization between JavaScript and WASM.
 */

// Re-export main bridge interface and implementation
export { 
  WasmBridgeImpl,
  WasmBridgeError,
  createWasmBridge,
  createDefaultWasmBridgeConfig,
  handleWasmCall
} from './wasm-loader';

// Re-export all type definitions
export type {
  SystemMetrics,
  MetricsMetadata,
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
  ResourceThreshold,
  ResourceLog,
  ResourceEventType,
  WasmError,
  WasmBridgeConfig,
  WasmBridge
} from './types';