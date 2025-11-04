# 📊 Data Models & Type Definitions

Complete reference for all data structures used in the Frankenstein Soul Collector system.

## 🏗️ Core Data Architecture

The system uses consistent data models across Rust, WASM, and TypeScript boundaries with strict type safety enforced through `serde` serialization.

### Type Safety Guarantee

```mermaid
graph LR
    subgraph "Rust Core"
        RUST_STRUCT[Rust Structs]
        SERDE[Serde Serialization]
    end

    subgraph "WASM Boundary"
        WASM_BINDGEN[wasm-bindgen]
        JS_VALUE[JsValue]
    end

    subgraph "TypeScript Bridge"
        TS_INTERFACE[TypeScript Interfaces]
        TYPE_GUARD[Type Guards]
    end

    subgraph "React Components"
        REACT_PROPS[Component Props]
        HOOKS[Custom Hooks]
    end

    RUST_STRUCT --> SERDE
    SERDE --> WASM_BINDGEN
    WASM_BINDGEN --> JS_VALUE
    JS_VALUE --> TS_INTERFACE
    TS_INTERFACE --> TYPE_GUARD
    TYPE_GUARD --> REACT_PROPS
    REACT_PROPS --> HOOKS

    classDef rust fill:#dea584
    classDef wasm fill:#ffcc99
    classDef ts fill:#3178c6
    classDef react fill:#61dafb

    class RUST_STRUCT,SERDE rust
    class WASM_BINDGEN,JS_VALUE wasm
    class TS_INTERFACE,TYPE_GUARD ts
    class REACT_PROPS,HOOKS react
```

## 📋 System Metrics Models

### SystemMetrics (Root Structure)

The primary data structure containing all system monitoring information.

#### Rust Definition

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemMetrics {
    /// Unix timestamp in milliseconds
    pub timestamp: u64,

    /// Collection metadata
    pub metadata: MetricsMetadata,

    /// Per-core CPU usage percentages (0.0-100.0)
    pub cpu_usage: Vec<f32>,

    /// Memory usage information
    pub memory: MemoryMetrics,

    /// Disk usage for all mounted drives
    pub disk: Vec<DiskMetrics>,

    /// Network interface statistics
    pub network: Vec<NetworkMetrics>,

    /// GPU information (optional, platform-dependent)
    pub gpu: Option<GpuMetrics>,

    /// System information and health
    pub system_info: SystemInfo,

    /// Running processes (when enabled)
    pub processes: Vec<ProcessMetrics>,

    /// High usage alerts
    pub high_usage_alerts: Vec<HighUsageAlert>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MetricsMetadata {
    /// Time taken to collect metrics (milliseconds)
    pub collection_time_ms: u32,

    /// Number of metrics collected
    pub metrics_count: u32,

    /// Library version
    pub library_version: String,

    /// Platform identifier
    pub platform: String,
}
```

#### TypeScript Definition

```typescript
export interface SystemMetrics {
  timestamp: number;
  metadata: MetricsMetadata;
  cpu_usage: number[];
  memory: MemoryMetrics;
  disk: DiskMetrics[];
  network: NetworkMetrics[];
  gpu?: GpuMetrics;
  system_info: SystemInfo;
  processes: ProcessMetrics[];
  high_usage_alerts: HighUsageAlert[];
}

export interface MetricsMetadata {
  collection_time_ms: number;
  metrics_count: number;
  library_version: string;
  platform: string;
}
```

#### JSON Example

```json
{
  "timestamp": 1699123456789,
  "metadata": {
    "collection_time_ms": 42,
    "metrics_count": 8,
    "library_version": "0.1.0",
    "platform": "macos"
  },
  "cpu_usage": [45.2, 38.7, 52.1, 41.9, 33.8, 47.3, 39.1, 44.6],
  "memory": {
    "total": 17179869184,
    "used": 8589934592,
    "available": 8589934592,
    "usage_percentage": 50.0,
    "swap_total": 2147483648,
    "swap_used": 0,
    "swap_usage_percentage": 0.0
  },
  "disk": [...],
  "network": [...],
  "gpu": {...},
  "system_info": {...},
  "processes": [...],
  "high_usage_alerts": [...]
}
```

## 💾 Memory Metrics

### MemoryMetrics

Comprehensive memory usage information including RAM and swap.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryMetrics {
    /// Total RAM in bytes
    pub total: u64,

    /// Used RAM in bytes
    pub used: u64,

    /// Available RAM in bytes
    pub available: u64,

    /// Memory usage percentage (0.0-100.0)
    pub usage_percentage: f32,

    /// Total swap space in bytes
    pub swap_total: u64,

    /// Used swap space in bytes
    pub swap_used: u64,

    /// Swap usage percentage (0.0-100.0)
    pub swap_usage_percentage: f32,

    /// Cached memory in bytes (Linux/macOS)
    pub cached: Option<u64>,

    /// Buffer memory in bytes (Linux)
    pub buffers: Option<u64>,
}
```

#### TypeScript Definition

```typescript
export interface MemoryMetrics {
  total: number;
  used: number;
  available: number;
  usage_percentage: number;
  swap_total: number;
  swap_used: number;
  swap_usage_percentage: number;
  cached?: number;
  buffers?: number;
}
```

#### Usage Examples

```typescript
// React component usage
const MemoryDisplay: React.FC<{ memory: MemoryMetrics }> = ({ memory }) => {
  const isHighUsage = memory.usage_percentage > 80;
  const formattedUsed = formatBytes(memory.used);
  const formattedTotal = formatBytes(memory.total);

  return (
    <div className={isHighUsage ? "memory-critical" : "memory-normal"}>
      <div>
        RAM: {formattedUsed} / {formattedTotal} (
        {memory.usage_percentage.toFixed(1)}%)
      </div>
      {memory.swap_total > 0 && (
        <div>
          Swap: {formatBytes(memory.swap_used)} /{" "}
          {formatBytes(memory.swap_total)}
        </div>
      )}
    </div>
  );
};
```

## 💿 Disk Metrics

### DiskMetrics

Storage device information and usage statistics.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskMetrics {
    /// Device name (e.g., "/dev/disk1s1", "C:")
    pub name: String,

    /// Mount point (e.g., "/", "C:\")
    pub mount_point: String,

    /// File system type (e.g., "APFS", "NTFS", "ext4")
    pub file_system: String,

    /// Total space in bytes
    pub total_space: u64,

    /// Available space in bytes
    pub available_space: u64,

    /// Used space in bytes
    pub used_space: u64,

    /// Usage percentage (0.0-100.0)
    pub usage_percentage: f32,

    /// Disk I/O statistics
    pub io_stats: Option<DiskIOStats>,

    /// Whether the disk is removable
    pub is_removable: bool,

    /// Disk type (SSD, HDD, etc.)
    pub disk_type: Option<DiskType>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskIOStats {
    /// Bytes read since boot
    pub read_bytes: u64,

    /// Bytes written since boot
    pub write_bytes: u64,

    /// Read operations count
    pub read_count: u64,

    /// Write operations count
    pub write_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DiskType {
    SSD,
    HDD,
    Unknown,
}
```

#### TypeScript Definition

```typescript
export interface DiskMetrics {
  name: string;
  mount_point: string;
  file_system: string;
  total_space: number;
  available_space: number;
  used_space: number;
  usage_percentage: number;
  io_stats?: DiskIOStats;
  is_removable: boolean;
  disk_type?: DiskType;
}

export interface DiskIOStats {
  read_bytes: number;
  write_bytes: number;
  read_count: number;
  write_count: number;
}

export type DiskType = "SSD" | "HDD" | "Unknown";
```

## 🌐 Network Metrics

### NetworkMetrics

Network interface statistics and traffic information.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkMetrics {
    /// Interface name (e.g., "en0", "eth0", "wlan0")
    pub interface_name: String,

    /// Total bytes received
    pub bytes_received: u64,

    /// Total bytes transmitted
    pub bytes_transmitted: u64,

    /// Total packets received
    pub packets_received: u64,

    /// Total packets transmitted
    pub packets_transmitted: u64,

    /// Receive errors count
    pub errors_received: u64,

    /// Transmit errors count
    pub errors_transmitted: u64,

    /// Interface status
    pub status: NetworkStatus,

    /// MAC address (if available)
    pub mac_address: Option<String>,

    /// IP addresses assigned to interface
    pub ip_addresses: Vec<String>,

    /// Maximum transmission unit
    pub mtu: Option<u32>,

    /// Interface speed in bits per second
    pub speed: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum NetworkStatus {
    Up,
    Down,
    Unknown,
}
```

#### TypeScript Definition

```typescript
export interface NetworkMetrics {
  interface_name: string;
  bytes_received: number;
  bytes_transmitted: number;
  packets_received: number;
  packets_transmitted: number;
  errors_received: number;
  errors_transmitted: number;
  status: NetworkStatus;
  mac_address?: string;
  ip_addresses: string[];
  mtu?: number;
  speed?: number;
}

export type NetworkStatus = "Up" | "Down" | "Unknown";
```

## 🎮 GPU Metrics

### GpuMetrics

Graphics processing unit information and utilization.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuMetrics {
    /// GPU name/model
    pub name: String,

    /// GPU vendor (NVIDIA, AMD, Intel, Apple, etc.)
    pub vendor: String,

    /// GPU utilization percentage (0.0-100.0)
    pub utilization: Option<f32>,

    /// GPU memory information
    pub memory: GpuMemoryMetrics,

    /// GPU temperature in Celsius
    pub temperature: Option<f32>,

    /// Power consumption in watts
    pub power_usage: Option<f32>,

    /// GPU clock speeds
    pub clock_speeds: Option<GpuClockSpeeds>,

    /// Driver version
    pub driver_version: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuMemoryMetrics {
    /// Total GPU memory in bytes
    pub total: u64,

    /// Used GPU memory in bytes
    pub used: u64,

    /// Available GPU memory in bytes
    pub available: u64,

    /// Memory usage percentage (0.0-100.0)
    pub usage_percentage: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuClockSpeeds {
    /// Core clock speed in MHz
    pub core_clock: Option<u32>,

    /// Memory clock speed in MHz
    pub memory_clock: Option<u32>,

    /// Shader clock speed in MHz
    pub shader_clock: Option<u32>,
}
```

#### TypeScript Definition

```typescript
export interface GpuMetrics {
  name: string;
  vendor: string;
  utilization?: number;
  memory: GpuMemoryMetrics;
  temperature?: number;
  power_usage?: number;
  clock_speeds?: GpuClockSpeeds;
  driver_version?: string;
}

export interface GpuMemoryMetrics {
  total: number;
  used: number;
  available: number;
  usage_percentage: number;
}

export interface GpuClockSpeeds {
  core_clock?: number;
  memory_clock?: number;
  shader_clock?: number;
}
```

## 🖥️ System Information

### SystemInfo

General system information and health indicators.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemInfo {
    /// Operating system name
    pub os_name: String,

    /// OS version
    pub os_version: String,

    /// Kernel version
    pub kernel_version: String,

    /// System hostname
    pub hostname: String,

    /// System uptime in seconds
    pub uptime: u64,

    /// CPU architecture
    pub cpu_arch: String,

    /// CPU brand/model
    pub cpu_brand: String,

    /// Number of CPU cores
    pub cpu_cores: u32,

    /// Number of logical processors
    pub cpu_logical_cores: u32,

    /// CPU frequency in MHz
    pub cpu_frequency: Option<u64>,

    /// Total number of processes
    pub process_count: u32,

    /// System load averages (1, 5, 15 minutes)
    pub load_average: Option<LoadAverage>,

    /// Boot time (Unix timestamp)
    pub boot_time: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoadAverage {
    pub one_minute: f64,
    pub five_minutes: f64,
    pub fifteen_minutes: f64,
}
```

#### TypeScript Definition

```typescript
export interface SystemInfo {
  os_name: string;
  os_version: string;
  kernel_version: string;
  hostname: string;
  uptime: number;
  cpu_arch: string;
  cpu_brand: string;
  cpu_cores: number;
  cpu_logical_cores: number;
  cpu_frequency?: number;
  process_count: number;
  load_average?: LoadAverage;
  boot_time: number;
}

export interface LoadAverage {
  one_minute: number;
  five_minutes: number;
  fifteen_minutes: number;
}
```

## 🔄 Process Metrics

### ProcessMetrics

Individual process information and resource usage.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProcessMetrics {
    /// Process ID
    pub pid: u32,

    /// Process name
    pub name: String,

    /// CPU usage percentage (0.0-100.0)
    pub cpu_usage: f32,

    /// Memory usage in bytes
    pub memory_usage: u64,

    /// Memory usage percentage of total system memory
    pub memory_percentage: f32,

    /// Disk I/O usage
    pub disk_usage: DiskUsage,

    /// Process start time (Unix timestamp)
    pub start_time: u64,

    /// Process status
    pub status: ProcessStatus,

    /// Parent process ID
    pub parent_pid: Option<u32>,

    /// Number of threads
    pub thread_count: u32,

    /// Process command line
    pub command: Option<String>,

    /// Process executable path
    pub executable_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskUsage {
    /// Bytes read by process
    pub read_bytes: u64,

    /// Bytes written by process
    pub write_bytes: u64,

    /// Total disk I/O bytes
    pub total_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ProcessStatus {
    Running,
    Sleeping,
    Waiting,
    Zombie,
    Stopped,
    Tracing,
    Dead,
    Wakekill,
    Waking,
    Parked,
    LockBlocked,
    UninterruptibleDiskSleep,
    Unknown,
}
```

#### TypeScript Definition

```typescript
export interface ProcessMetrics {
  pid: number;
  name: string;
  cpu_usage: number;
  memory_usage: number;
  memory_percentage: number;
  disk_usage: DiskUsage;
  start_time: number;
  status: ProcessStatus;
  parent_pid?: number;
  thread_count: number;
  command?: string;
  executable_path?: string;
}

export interface DiskUsage {
  read_bytes: number;
  write_bytes: number;
  total_bytes: number;
}

export type ProcessStatus =
  | "Running"
  | "Sleeping"
  | "Waiting"
  | "Zombie"
  | "Stopped"
  | "Tracing"
  | "Dead"
  | "Wakekill"
  | "Waking"
  | "Parked"
  | "LockBlocked"
  | "UninterruptibleDiskSleep"
  | "Unknown";
```

## 🚨 Alert System Models

### HighUsageAlert

Resource usage alerts and threshold violations.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HighUsageAlert {
    /// Process name that triggered the alert
    pub process_name: String,

    /// Process ID
    pub pid: u32,

    /// Type of resource that exceeded threshold
    pub resource_type: ResourceType,

    /// Current usage percentage
    pub usage_percentage: f32,

    /// Configured threshold that was exceeded
    pub threshold: f32,

    /// Alert timestamp
    pub timestamp: u64,

    /// Alert severity level
    pub severity: AlertSeverity,

    /// Alert message
    pub message: String,

    /// Whether this alert has been acknowledged
    pub acknowledged: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ResourceType {
    CPU,
    Memory,
    Disk,
    Network,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AlertSeverity {
    Low,
    Medium,
    High,
    Critical,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResourceThreshold {
    /// CPU usage threshold (0.0-100.0)
    pub cpu_threshold: f32,

    /// Memory usage threshold (0.0-100.0)
    pub memory_threshold: f32,

    /// Disk usage threshold (0.0-100.0)
    pub disk_threshold: f32,

    /// Network usage threshold in bytes per second
    pub network_threshold: Option<u64>,

    /// Minimum duration before triggering alert (seconds)
    pub duration_threshold: u32,
}
```

#### TypeScript Definition

```typescript
export interface HighUsageAlert {
  process_name: string;
  pid: number;
  resource_type: ResourceType;
  usage_percentage: number;
  threshold: number;
  timestamp: number;
  severity: AlertSeverity;
  message: string;
  acknowledged: boolean;
}

export type ResourceType = "CPU" | "Memory" | "Disk" | "Network";

export type AlertSeverity = "Low" | "Medium" | "High" | "Critical";

export interface ResourceThreshold {
  cpu_threshold: number;
  memory_threshold: number;
  disk_threshold: number;
  network_threshold?: number;
  duration_threshold: number;
}
```

## 📝 Logging Models

### ResourceLog

Event logging for resource monitoring and debugging.

#### Rust Definition

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResourceLog {
    /// Log timestamp
    pub timestamp: u64,

    /// Processing time in milliseconds
    pub processing_time_ms: u32,

    /// Memory usage in bytes
    pub memory_usage_bytes: u64,

    /// Source stream identifier
    pub source_stream_id: String,

    /// Event type
    pub event_type: ResourceEventType,

    /// Log level
    pub level: LogLevel,

    /// Log message
    pub message: String,

    /// Additional context data
    pub context: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ResourceEventType {
    ProcessingThresholdExceeded,
    MemoryThresholdExceeded,
    SystemResourceAlert,
    MetricCollection,
    ProcessMonitoring,
    AlertGeneration,
    ErrorOccurred,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum LogLevel {
    Trace,
    Debug,
    Info,
    Warn,
    Error,
}
```

#### TypeScript Definition

```typescript
export interface ResourceLog {
  timestamp: number;
  processing_time_ms: number;
  memory_usage_bytes: number;
  source_stream_id: string;
  event_type: ResourceEventType;
  level: LogLevel;
  message: string;
  context?: any;
}

export type ResourceEventType =
  | "ProcessingThresholdExceeded"
  | "MemoryThresholdExceeded"
  | "SystemResourceAlert"
  | "MetricCollection"
  | "ProcessMonitoring"
  | "AlertGeneration"
  | "ErrorOccurred";

export type LogLevel = "Trace" | "Debug" | "Info" | "Warn" | "Error";
```

## 🔧 Utility Types

### Helper Types and Enums

#### Configuration Types

```typescript
// WASM Bridge Configuration
export interface WasmBridgeConfig {
  enableLogging: boolean;
  logLevel: LogLevel;
  pollingInterval: number;
  enableProcessMonitoring: boolean;
  resourceThresholds: ResourceThreshold;
  maxLogEntries: number;
}

// Theme Configuration
export interface ThemeConfig {
  name: "retro-green" | "kiro-purple-ghost";
  colors: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
    accent: string;
    warning: string;
    error: string;
  };
  effects: {
    glitchIntensity: number;
    scanlineOpacity: number;
    phosphorGlow: string;
    flickerRate: number;
  };
  typography: {
    fontFamily: string;
    fontSize: Record<string, string>;
    letterSpacing: string;
  };
}
```

#### Error Types

```typescript
// WASM Bridge Error Types
export class WasmBridgeError extends Error {
  constructor(
    message: string,
    public readonly code: WasmErrorCode,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = "WasmBridgeError";
  }
}

export type WasmErrorCode =
  | "INITIALIZATION_FAILED"
  | "METRICS_COLLECTION_FAILED"
  | "SERIALIZATION_ERROR"
  | "CALLBACK_ERROR"
  | "MEMORY_ERROR"
  | "UNKNOWN_ERROR";
```

## 📚 Usage Examples

### React Component Integration

```typescript
import React from "react";
import type {
  SystemMetrics,
  MemoryMetrics,
  ProcessMetrics,
} from "@wasm-bridge";

// Using system metrics in a component
const SystemDashboard: React.FC<{ metrics: SystemMetrics }> = ({ metrics }) => {
  const averageCpuUsage =
    metrics.cpu_usage.reduce((a, b) => a + b, 0) / metrics.cpu_usage.length;
  const isHighMemoryUsage = metrics.memory.usage_percentage > 80;
  const topProcesses = metrics.processes
    .sort((a, b) => b.cpu_usage - a.cpu_usage)
    .slice(0, 5);

  return (
    <div className="system-dashboard">
      <div className="cpu-section">
        <h3>CPU Usage: {averageCpuUsage.toFixed(1)}%</h3>
        {metrics.cpu_usage.map((usage, index) => (
          <div key={index}>
            Core {index}: {usage.toFixed(1)}%
          </div>
        ))}
      </div>

      <div
        className={`memory-section ${isHighMemoryUsage ? "high-usage" : ""}`}
      >
        <h3>Memory: {metrics.memory.usage_percentage.toFixed(1)}%</h3>
        <div>
          {formatBytes(metrics.memory.used)} /{" "}
          {formatBytes(metrics.memory.total)}
        </div>
      </div>

      <div className="processes-section">
        <h3>Top Processes</h3>
        {topProcesses.map((process) => (
          <div key={process.pid}>
            {process.name}: {process.cpu_usage.toFixed(1)}% CPU,{" "}
            {formatBytes(process.memory_usage)} RAM
          </div>
        ))}
      </div>
    </div>
  );
};

// Utility function for formatting bytes
const formatBytes = (bytes: number): string => {
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  if (bytes === 0) return "0 B";
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
};
```

### Type Guards and Validation

```typescript
// Type guards for runtime validation
export const isSystemMetrics = (obj: any): obj is SystemMetrics => {
  return (
    typeof obj === "object" &&
    typeof obj.timestamp === "number" &&
    Array.isArray(obj.cpu_usage) &&
    typeof obj.memory === "object" &&
    Array.isArray(obj.disk) &&
    Array.isArray(obj.network)
  );
};

export const isProcessMetrics = (obj: any): obj is ProcessMetrics => {
  return (
    typeof obj === "object" &&
    typeof obj.pid === "number" &&
    typeof obj.name === "string" &&
    typeof obj.cpu_usage === "number" &&
    typeof obj.memory_usage === "number"
  );
};

// Usage in WASM bridge
const validateMetrics = (data: unknown): SystemMetrics => {
  if (!isSystemMetrics(data)) {
    throw new WasmBridgeError(
      "Invalid metrics data received from WASM",
      "SERIALIZATION_ERROR"
    );
  }
  return data;
};
```

---

These data models provide the foundation for type-safe communication across the entire Frankenstein Soul Collector system, ensuring consistency from Rust core through WASM to React components.
