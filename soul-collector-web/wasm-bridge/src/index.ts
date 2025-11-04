/**
 * Soul Collector WASM Bridge
 *
 * TypeScript bridge layer for integrating the Rust WASM core with React components.
 * Provides type-safe interfaces and handles serialization between JavaScript and WASM.
 */

// Re-export main bridge interface and implementation
export {
  WasmBridgeError,
  WasmBridgeImpl,
  clearDiagnosticLogs,
  createDefaultWasmBridgeConfig,
  createWasmBridge,
  getDiagnosticLogs,
  handleWasmCall,
} from "./wasm-loader.js";

// Re-export all type definitions
export type {
  DiskMetrics,
  DiskUsage,
  GpuMetrics,
  HighUsageAlert,
  MemoryMetrics,
  MetricsMetadata,
  NetworkMetrics,
  ProcessMetrics,
  ProcessStatus,
  ResourceEventType,
  ResourceLog,
  ResourceThreshold,
  ResourceType,
  SystemInfo,
  SystemMetrics,
  WasmBridge,
  WasmBridgeConfig,
  WasmError,
} from "./types.js";
