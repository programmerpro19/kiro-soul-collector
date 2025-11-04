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
export type { DiskData, DiskMonitorProps } from './disk-monitor';

// Network Display
export { NetworkDisplay } from './network-display';
export type { NetworkData, NetworkDisplayProps } from './network-display';

// GPU Monitor
export { GpuMonitor } from './gpu-monitor';
export type { GpuData, GpuMonitorProps } from './gpu-monitor';

// System Info
export { SystemInfo } from './system-info';
export type { SystemData, SystemInfoProps } from './system-info';

// Connected Components (with live WASM data)
export * from './connected';

// Demo Component
export { MetricsDemo } from './demo/MetricsDemo';
