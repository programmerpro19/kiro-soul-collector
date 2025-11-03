/**
 * Type definitions for Soul Collector WASM Bridge
 * 
 * These interfaces must match exactly with the Rust structs in the CLI project
 * to ensure proper serialization/deserialization across the FFI boundary.
 */

// Main system metrics interface
export interface SystemMetrics {
  timestamp: number;
  cpu_usage: number[];
  memory: MemoryMetrics;
  disk: DiskMetrics[];
  network: NetworkMetrics[];
  gpu?: GpuMetrics;
  system_info: SystemInfo;
  processes: ProcessMetrics[];
  high_usage_alerts: HighUsageAlert[];
}

// Memory metrics
export interface MemoryMetrics {
  total: number;
  used: number;
  available: number;
  swap_total: number;
  swap_used: number;
}

// Disk metrics
export interface DiskMetrics {
  name: string;
  mount_point: string;
  total_space: number;
  available_space: number;
  file_system: string;
}

// Network metrics
export interface NetworkMetrics {
  interface_name: string;
  bytes_received: number;
  bytes_transmitted: number;
  packets_received: number;
  packets_transmitted: number;
}

// GPU metrics (optional)
export interface GpuMetrics {
  name: string;
  memory_used: number;
  memory_total: number;
  utilization: number;
}

// System information
export interface SystemInfo {
  os_name: string;
  os_version: string;
  kernel_version: string;
  hostname: string;
  uptime: number;
}

// Process-level metrics
export interface ProcessMetrics {
  pid: number;
  name: string;
  cpu_usage: number;
  memory_usage: number;
  disk_usage: DiskUsage;
  start_time: number;
  status: ProcessStatus;
}

// Disk usage for processes
export interface DiskUsage {
  read_bytes: number;
  write_bytes: number;
}

// Process status enum
export type ProcessStatus = 'Running' | 'Sleeping' | 'Stopped' | 'Zombie' | 'Unknown';

// High usage alerts
export interface HighUsageAlert {
  process_name: string;
  pid: number;
  resource_type: ResourceType;
  usage_percentage: number;
  threshold: number;
  timestamp: number;
}

// Resource types for alerts
export type ResourceType = 'CPU' | 'Memory' | 'Disk';

// WASM bridge configuration
export interface WasmBridgeConfig {
  polling_interval_ms: number;
  enable_process_monitoring: boolean;
  cpu_threshold: number;
  memory_threshold: number;
  disk_threshold: number;
}

// Error handling interfaces
export interface WasmError {
  type: 'SystemMetricsError' | 'SerializationError' | 'ProcessingError' | 'ThresholdExceededError';
  message: string;
}

// Resource logging interface (for FFI callbacks)
export interface ResourceLog {
  timestamp: number;
  processing_time_ms: number;
  memory_usage_bytes: number;
  source_stream_id: string;
  event_type: 'ProcessingThresholdExceeded' | 'MemoryThresholdExceeded' | 'SystemResourceAlert';
}