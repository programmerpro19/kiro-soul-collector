/**
 * Type definitions for Soul Collector WASM Bridge
 * 
 * These interfaces must match exactly with the Rust structs in the CLI project
 * to ensure proper serialization/deserialization across the FFI boundary.
 */

// Main system metrics interface - matches Rust SystemMetrics struct exactly
export interface SystemMetrics {
  timestamp: number;
  metadata: MetricsMetadata;
  cpu_usage: number[];
  memory: MemoryMetrics;
  disk: DiskMetrics[];
  network: NetworkMetrics[];
  gpu?: GpuMetrics;
  system_info: SystemInfo;
}

// Metadata about the metrics collection process - matches Rust MetricsMetadata struct
export interface MetricsMetadata {
  collection_time_ms: number;
  metrics_count: number;
  library_version: string;
  platform: string;
  collection_interval_ms?: number;
}

// Memory metrics - matches Rust MemoryMetrics struct exactly
export interface MemoryMetrics {
  total: number;
  used: number;
  available: number;
  free: number;
  swap_total: number;
  swap_used: number;
  swap_free: number;
  usage_percentage: number;
}

// Disk metrics - matches Rust DiskMetrics struct exactly
export interface DiskMetrics {
  name: string;
  mount_point: string;
  total_space: number;
  available_space: number;
  used_space: number;
  file_system: string;
  read_bytes: number;
  write_bytes: number;
  usage_percentage: number;
  is_removable: boolean;
}

// Network metrics - matches Rust NetworkMetrics struct exactly
export interface NetworkMetrics {
  interface_name: string;
  bytes_received: number;
  bytes_transmitted: number;
  packets_received: number;
  packets_transmitted: number;
  errors_received: number;
  errors_transmitted: number;
  is_up: boolean;
  speed_bps?: number;
}

// GPU metrics - matches Rust GpuMetrics struct exactly
export interface GpuMetrics {
  name: string;
  memory_used: number;
  memory_total: number;
  utilization: number;
  temperature?: number;
  power_usage?: number;
  clock_speed?: number;
}

// System information - matches Rust SystemInfo struct exactly
export interface SystemInfo {
  os_name: string;
  os_version: string;
  kernel_version: string;
  hostname: string;
  uptime: number;
  boot_time: number;
  cpu_count: number;
  cpu_arch: string;
  process_count: number;
  load_average?: [number, number, number];
  temperature?: number;
  battery_level?: number;
}

// Process-level metrics - matches Rust ProcessMetrics struct exactly
export interface ProcessMetrics {
  pid: number;
  name: string;
  cpu_usage: number;
  memory_usage: number;
  disk_usage: DiskUsage;
  start_time: number;
  status: ProcessStatus;
}

// Disk usage for processes - matches Rust DiskUsage struct exactly
export interface DiskUsage {
  read_bytes: number;
  write_bytes: number;
}

// Process status enum - matches Rust ProcessStatus enum exactly
export type ProcessStatus = 'Running' | 'Sleeping' | 'Stopped' | 'Zombie' | 'Unknown';

// High usage alerts - matches Rust HighUsageAlert struct exactly
export interface HighUsageAlert {
  process_name: string;
  pid: number;
  resource_type: ResourceType;
  usage_percentage: number;
  threshold: number;
  timestamp: number;
}

// Resource types for alerts - matches Rust ResourceType enum exactly
export type ResourceType = 'CPU' | 'Memory' | 'Disk';

// Resource threshold configuration - matches Rust ResourceThreshold struct exactly
export interface ResourceThreshold {
  cpu_threshold: number;
  memory_threshold: number;
  disk_threshold: number;
  monitor_cpu: boolean;
  monitor_memory: boolean;
  monitor_disk: boolean;
  alert_cooldown_seconds: number;
  max_alerts_history: number;
}

// WASM bridge configuration
export interface WasmBridgeConfig {
  polling_interval_ms: number;
  enable_process_monitoring: boolean;
  resource_thresholds: ResourceThreshold;
  enable_callbacks: boolean;
}

// Error handling interfaces - matches Rust SoulCollectorError conversion exactly
export interface WasmError {
  type: 'SystemMetricsError' | 'SerializationError' | 'ProcessingError' | 'ThresholdExceededError';
  message: string;
}

// Resource logging interface - matches Rust ResourceLog struct exactly
export interface ResourceLog {
  timestamp: number;
  processing_time_ms: number;
  memory_usage_bytes: number;
  source_stream_id: string;
  event_type: ResourceEventType;
}

// Resource event types - matches Rust ResourceEventType enum exactly
export type ResourceEventType = 
  | 'ProcessingThresholdExceeded'
  | 'MemoryThresholdExceeded' 
  | 'SystemResourceAlert'
  | 'MonitoringStarted'
  | 'MonitoringStopped';

// WASM Bridge interface with proper async method signatures and cleanup methods
export interface WasmBridge {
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