/**
 * Metrics Components Barrel Exports
 * Clean re-exports for all metrics monitoring components
 */

// CPU Monitor
export { CpuMonitor } from './cpu-monitor';
export type { CpuCoreData, CpuMonitorProps } from './cpu-monitor';

// Memory Display
export { MemoryDisplay } from './memory-display';
export type { MemoryData, MemoryDisplayProps } from './memory-display';

// Disk Monitor
export { DiskMonitor } from './disk-monitor';
export type {
  DiskAvailability,
  DiskData,
  DiskError,
  DiskMonitorProps,
} from './disk-monitor';

// Network Display
export { NetworkDisplay } from './network-display';
export type {
  NetworkAvailability,
  NetworkData,
  NetworkDisplayProps,
  NetworkError,
} from './network-display';

// GPU Monitor
export { EnhancedGpuMonitor, GpuMonitor } from './gpu-monitor';
export type {
  EnhancedGpuData,
  EnhancedGpuMonitorProps,
  GpuAvailability,
  GpuData,
  GpuDisplayConfig,
  GpuError,
  GpuMonitorProps,
} from './gpu-monitor';

// System Info
export { SystemInfo } from './system-info';
export type { SystemData, SystemInfoProps } from './system-info';

// Diagnostic Panel
export { DiagnosticPanel } from './diagnostic-panel';
export type { DiagnosticPanelProps } from './diagnostic-panel';

// Connected Components (with live WASM data)
export * from './connected';

// Demo Component
export { MetricsDemo } from './demo/MetricsDemo';
