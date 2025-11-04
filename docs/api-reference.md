# Soul Collector - API Reference

This document provides comprehensive API documentation for the Soul Collector CLI tool and library interfaces.

## Table of Contents

1. [CLI API Reference](#cli-api-reference)
2. [Library API Reference](#library-api-reference)
3. [WASM API Reference](#wasm-api-reference)
4. [Data Structures](#data-structures)
5. [Error Handling](#error-handling)
6. [Integration Examples](#integration-examples)

## CLI API Reference

### Command Structure

```
soul-collector [GLOBAL_OPTIONS] <COMMAND> [COMMAND_OPTIONS]
```

### Global Options

| Option            | Short | Description                   | Default                                |
| ----------------- | ----- | ----------------------------- | -------------------------------------- |
| `--version`       | `-V`  | Show version information      | -                                      |
| `--help`          | `-h`  | Show help message             | -                                      |
| `--config <FILE>` | `-c`  | Use custom configuration file | `~/.config/soul-collector/config.toml` |
| `--verbose`       | `-v`  | Enable verbose output         | `false`                                |
| `--quiet`         | `-q`  | Suppress non-essential output | `false`                                |

### Commands

#### `snapshot`

Take a one-time snapshot of system metrics.

**Usage:**

```bash
soul-collector snapshot [OPTIONS]
```

**Options:**
| Option | Description | Default | Example |
|--------|-------------|---------|---------|
| `--format <FORMAT>` | Output format: table, json, csv | `table` | `--format json` |
| `--output <FILE>` | Save output to file | stdout | `--output metrics.json` |
| `--metrics <LIST>` | Comma-separated metrics to collect | all | `--metrics cpu,memory` |
| `--timeout <MS>` | Collection timeout in milliseconds | `5000` | `--timeout 10000` |
| `--pretty` | Pretty-print JSON output | `false` | `--pretty` |

**Examples:**

```bash
# Basic snapshot
soul-collector snapshot

# JSON output to file
soul-collector snapshot --format json --output system.json

# Specific metrics only
soul-collector snapshot --metrics cpu,memory,disk --format json
```

#### `monitor`

Monitor system metrics continuously.

**Usage:**

```bash
soul-collector monitor [OPTIONS]
```

**Options:**
| Option | Description | Default | Example |
|--------|-------------|---------|---------|
| `--interval <MS>` | Monitoring interval in milliseconds | `1000` | `--interval 5000` |
| `--format <FORMAT>` | Output format: table, json, csv | `table` | `--format json` |
| `--output <FILE>` | Save output to file | stdout | `--output monitor.log` |
| `--metrics <LIST>` | Comma-separated metrics to collect | all | `--metrics cpu,memory` |
| `--processes` | Enable process monitoring | `false` | `--processes` |
| `--cpu-threshold <PCT>` | CPU usage alert threshold | `80` | `--cpu-threshold 70` |
| `--memory-threshold <PCT>` | Memory usage alert threshold | `90` | `--memory-threshold 85` |
| `--disk-threshold <PCT>` | Disk usage alert threshold | `95` | `--disk-threshold 90` |
| `--top <N>` | Show top N processes | `20` | `--top 10` |
| `--filter <NAMES>` | Filter processes by name | none | `--filter "chrome,firefox"` |

**Examples:**

```bash
# Basic monitoring
soul-collector monitor

# High-frequency monitoring with process tracking
soul-collector monitor --interval 500 --processes --format json

# Monitor with custom thresholds
soul-collector monitor --cpu-threshold 70 --memory-threshold 85 --processes
```

#### `benchmark`

Run performance benchmarks.

**Usage:**

```bash
soul-collector benchmark [OPTIONS]
```

**Options:**
| Option | Description | Default | Example |
|--------|-------------|---------|---------|
| `--duration <SECONDS>` | Benchmark duration | `30` | `--duration 60` |
| `--output <FILE>` | Save results to file | stdout | `--output benchmark.json` |
| `--format <FORMAT>` | Output format: table, json | `table` | `--format json` |

**Examples:**

```bash
# Run benchmark
soul-collector benchmark

# Extended benchmark with JSON output
soul-collector benchmark --duration 60 --format json --output results.json
```

#### `debug`

Run debug tests and diagnostics.

**Usage:**

```bash
soul-collector debug [OPTIONS]
```

**Options:**
| Option | Description | Default | Example |
|--------|-------------|---------|---------|
| `--test <TEST>` | Specific test to run | all | `--test cpu` |
| `--verbose` | Enable verbose debug output | `false` | `--verbose` |

**Examples:**

```bash
# Run all debug tests
soul-collector debug

# Run specific test
soul-collector debug --test cpu --verbose
```

### Exit Codes

| Code | Description                 |
| ---- | --------------------------- |
| `0`  | Success                     |
| `1`  | General error               |
| `2`  | Invalid arguments           |
| `3`  | Permission denied           |
| `4`  | System resource unavailable |
| `5`  | Timeout                     |
| `6`  | Configuration error         |

## Library API Reference

### Rust Library API

The Soul Collector core is available as a Rust library for integration into other applications.

#### Basic Usage

```rust
use soul_core::{SystemMetrics, MetricsCollector, SoulCollectorError};

fn main() -> Result<(), SoulCollectorError> {
    let collector = MetricsCollector::new()?;
    let metrics = collector.collect_system_metrics()?;

    println!("CPU Usage: {:.2}%", metrics.average_cpu_usage());
    println!("Memory Usage: {:.2}%", metrics.memory.usage_percentage);

    Ok(())
}
```

#### Core Types

##### `MetricsCollector`

Main interface for collecting system metrics.

```rust
impl MetricsCollector {
    /// Create a new metrics collector
    pub fn new() -> Result<Self, SoulCollectorError>;

    /// Collect all system metrics
    pub fn collect_system_metrics(&self) -> Result<SystemMetrics, SoulCollectorError>;

    /// Collect specific metrics
    pub fn collect_metrics(&self, types: &[MetricType]) -> Result<SystemMetrics, SoulCollectorError>;

    /// Start continuous monitoring
    pub fn start_monitoring(&mut self, interval: Duration) -> Result<(), SoulCollectorError>;

    /// Stop monitoring
    pub fn stop_monitoring(&mut self) -> Result<(), SoulCollectorError>;
}
```

##### `SystemMetrics`

Container for all collected system metrics.

```rust
pub struct SystemMetrics {
    pub timestamp: u64,
    pub metadata: MetricsMetadata,
    pub cpu_usage: Vec<f32>,
    pub memory: MemoryMetrics,
    pub disk: Vec<DiskMetrics>,
    pub network: Vec<NetworkMetrics>,
    pub gpu: Option<GpuMetrics>,
    pub system_info: SystemInfo,
    pub processes: Vec<ProcessMetrics>,
    pub high_usage_alerts: Vec<HighUsageAlert>,
}

impl SystemMetrics {
    /// Calculate average CPU usage across all cores
    pub fn average_cpu_usage(&self) -> f32;

    /// Get total memory usage percentage
    pub fn memory_usage_percentage(&self) -> f32;

    /// Get processes sorted by CPU usage
    pub fn top_cpu_processes(&self, limit: usize) -> Vec<&ProcessMetrics>;

    /// Get processes sorted by memory usage
    pub fn top_memory_processes(&self, limit: usize) -> Vec<&ProcessMetrics>;

    /// Serialize to JSON
    pub fn to_json(&self) -> Result<String, serde_json::Error>;

    /// Serialize to CSV
    pub fn to_csv(&self) -> Result<String, csv::Error>;
}
```

#### Process Monitoring

```rust
use soul_core::{ProcessMonitor, ResourceThreshold};

let mut monitor = ProcessMonitor::new()?;

// Set thresholds
monitor.set_cpu_threshold(80.0);
monitor.set_memory_threshold(90.0);

// Start monitoring
monitor.start(Duration::from_secs(1))?;

// Get alerts
let alerts = monitor.get_alerts();
for alert in alerts {
    println!("Alert: {} using {:.2}% {}",
             alert.process_name,
             alert.usage_percentage,
             alert.resource_type);
}
```

#### Configuration

```rust
use soul_core::{Config, LogLevel, OutputFormat};

let config = Config::builder()
    .log_level(LogLevel::Info)
    .default_interval(Duration::from_secs(1))
    .output_format(OutputFormat::Json)
    .enable_process_monitoring(true)
    .cpu_threshold(80.0)
    .memory_threshold(90.0)
    .build()?;

let collector = MetricsCollector::with_config(config)?;
```

## WASM API Reference

### JavaScript/TypeScript Interface

The WASM module provides a JavaScript interface for web applications.

#### Initialization

```typescript
import init, {
  get_system_metrics,
  start_monitoring,
  stop_monitoring,
} from "./wasm/soul_core.js";

// Initialize WASM module
await init();

// Set up error handling
window.addEventListener("unhandledrejection", (event) => {
  console.error("WASM Error:", event.reason);
});
```

#### Core Functions

##### `get_system_metrics()`

Collect a snapshot of system metrics.

```typescript
function get_system_metrics(): Promise<SystemMetrics>;
```

**Example:**

```typescript
try {
  const metrics = await get_system_metrics();
  console.log("CPU Usage:", metrics.cpu_usage);
  console.log("Memory Usage:", metrics.memory.usage_percentage);
} catch (error) {
  console.error("Failed to collect metrics:", error);
}
```

##### `start_monitoring(interval_ms)`

Start continuous monitoring.

```typescript
function start_monitoring(interval_ms: number): Promise<void>;
```

**Example:**

```typescript
// Start monitoring every 2 seconds
await start_monitoring(2000);

// Listen for metric updates
window.addEventListener("metrics_update", (event) => {
  const metrics = event.detail;
  updateUI(metrics);
});
```

##### `stop_monitoring()`

Stop continuous monitoring.

```typescript
function stop_monitoring(): Promise<void>;
```

**Example:**

```typescript
await stop_monitoring();
```

#### Callback Functions

The WASM module calls JavaScript functions for events and logging.

##### `logResourceEvent(event)`

Called when resource events occur.

```typescript
window.logResourceEvent = (event: ResourceLog) => {
  console.log("Resource Event:", event);
  // Handle resource logging
};
```

##### `alertHighUsage(alert)`

Called when high resource usage is detected.

```typescript
window.alertHighUsage = (alert: HighUsageAlert) => {
  console.warn("High Usage Alert:", alert);
  // Show user notification
  showAlert(alert);
};
```

##### `reportError(error)`

Called when errors occur in WASM.

```typescript
window.reportError = (error: WasmError) => {
  console.error("WASM Error:", error);
  // Handle error reporting
  errorHandler.report(error);
};
```

#### TypeScript Bridge

For better type safety, use the TypeScript bridge:

```typescript
import { WasmBridge } from "./wasm-bridge";

const bridge = new WasmBridge();
await bridge.initialize();

// Type-safe metric collection
const metrics: SystemMetrics = await bridge.getSystemMetrics();

// Start monitoring with callbacks
await bridge.startMonitoring(1000, {
  onMetricsUpdate: (metrics) => updateUI(metrics),
  onAlert: (alert) => showAlert(alert),
  onError: (error) => handleError(error),
});
```

## Data Structures

### SystemMetrics

Complete system metrics snapshot.

```typescript
interface SystemMetrics {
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
```

### MetricsMetadata

Metadata about the metrics collection.

```typescript
interface MetricsMetadata {
  collection_time_ms: number;
  metrics_count: number;
  library_version: string;
  platform: string;
  collection_interval_ms?: number;
}
```

### MemoryMetrics

Memory usage information.

```typescript
interface MemoryMetrics {
  total: number; // Total RAM in bytes
  used: number; // Used RAM in bytes
  available: number; // Available RAM in bytes
  free: number; // Free RAM in bytes
  swap_total: number; // Total swap in bytes
  swap_used: number; // Used swap in bytes
  swap_free: number; // Free swap in bytes
  usage_percentage: number; // Memory usage percentage
}
```

### DiskMetrics

Disk usage and I/O information.

```typescript
interface DiskMetrics {
  name: string; // Device name
  mount_point: string; // Mount point path
  total_space: number; // Total space in bytes
  available_space: number; // Available space in bytes
  used_space: number; // Used space in bytes
  file_system: string; // File system type
  read_bytes: number; // Bytes read
  write_bytes: number; // Bytes written
  usage_percentage: number; // Disk usage percentage
  is_removable: boolean; // Whether disk is removable
}
```

### NetworkMetrics

Network interface information.

```typescript
interface NetworkMetrics {
  interface_name: string; // Interface name
  bytes_received: number; // Total bytes received
  bytes_transmitted: number; // Total bytes transmitted
  packets_received: number; // Total packets received
  packets_transmitted: number; // Total packets transmitted
  errors_received: number; // Receive errors
  errors_transmitted: number; // Transmit errors
  is_up: boolean; // Interface status
  speed_bps?: number; // Interface speed in bps
}
```

### GpuMetrics

GPU usage information.

```typescript
interface GpuMetrics {
  name: string; // GPU name
  memory_used: number; // Used GPU memory in bytes
  memory_total: number; // Total GPU memory in bytes
  utilization: number; // GPU utilization percentage
  temperature?: number; // GPU temperature in Celsius
  power_usage?: number; // Power usage in watts
  clock_speed?: number; // Clock speed in MHz
}
```

### SystemInfo

System information.

```typescript
interface SystemInfo {
  os_name: string; // Operating system name
  os_version: string; // OS version
  kernel_version: string; // Kernel version
  hostname: string; // System hostname
  uptime: number; // Uptime in seconds
  boot_time: number; // Boot time timestamp
  cpu_count: number; // Number of CPU cores
  cpu_arch: string; // CPU architecture
  process_count: number; // Total process count
  load_average?: number[]; // Load averages [1m, 5m, 15m]
  temperature?: number; // System temperature
  battery_level?: number; // Battery level percentage
}
```

### ProcessMetrics

Individual process information.

```typescript
interface ProcessMetrics {
  pid: number; // Process ID
  name: string; // Process name
  cpu_usage: number; // CPU usage percentage
  memory_usage: number; // Memory usage in bytes
  memory_percentage: number; // Memory usage percentage
  disk_usage: DiskUsage; // Disk I/O information
  start_time: number; // Process start time
  status: ProcessStatus; // Process status
  parent_pid?: number; // Parent process ID
  thread_count?: number; // Number of threads
  command_line?: string; // Command line
}
```

### HighUsageAlert

High resource usage alert.

```typescript
interface HighUsageAlert {
  process_name: string; // Process name
  pid: number; // Process ID
  resource_type: ResourceType; // Resource type
  usage_percentage: number; // Current usage percentage
  threshold: number; // Threshold that was exceeded
  timestamp: number; // Alert timestamp
  severity?: AlertSeverity; // Alert severity
  duration_seconds?: number; // Duration of high usage
}
```

### Enums

```typescript
enum ResourceType {
  CPU = "CPU",
  Memory = "Memory",
  Disk = "Disk",
}

enum ProcessStatus {
  Running = "Running",
  Sleeping = "Sleeping",
  Stopped = "Stopped",
  Zombie = "Zombie",
}

enum AlertSeverity {
  Warning = "Warning",
  Critical = "Critical",
}
```

## Error Handling

### Error Types

#### `SoulCollectorError` (Rust)

```rust
#[derive(Debug, thiserror::Error)]
pub enum SoulCollectorError {
    #[error("System metrics collection failed: {0}")]
    SystemMetricsError(String),

    #[error("Process monitoring failed: {0}")]
    ProcessMonitoringError(String),

    #[error("Configuration error: {0}")]
    ConfigurationError(String),

    #[error("I/O error: {0}")]
    IoError(#[from] std::io::Error),

    #[error("Serialization error: {0}")]
    SerializationError(#[from] serde_json::Error),

    #[error("Permission denied: {0}")]
    PermissionDenied(String),

    #[error("Timeout: operation took longer than {0}ms")]
    Timeout(u64),
}
```

#### `WasmError` (JavaScript/TypeScript)

```typescript
interface WasmError {
  type:
    | "SystemMetricsError"
    | "ProcessMonitoringError"
    | "ConfigurationError"
    | "PermissionDenied"
    | "Timeout";
  message: string;
  timestamp: number;
}
```

### Error Handling Patterns

#### Rust

```rust
use soul_core::{MetricsCollector, SoulCollectorError};

fn collect_metrics() -> Result<(), SoulCollectorError> {
    let collector = MetricsCollector::new()?;

    match collector.collect_system_metrics() {
        Ok(metrics) => {
            println!("Collected {} metrics", metrics.metadata.metrics_count);
            Ok(())
        }
        Err(SoulCollectorError::PermissionDenied(msg)) => {
            eprintln!("Permission denied: {}", msg);
            eprintln!("Try running with elevated privileges");
            Err(SoulCollectorError::PermissionDenied(msg))
        }
        Err(SoulCollectorError::Timeout(ms)) => {
            eprintln!("Collection timed out after {}ms", ms);
            eprintln!("Try increasing the timeout or reducing metrics");
            Err(SoulCollectorError::Timeout(ms))
        }
        Err(e) => {
            eprintln!("Unexpected error: {}", e);
            Err(e)
        }
    }
}
```

#### TypeScript

```typescript
import { WasmBridge, WasmError } from "./wasm-bridge";

async function collectMetrics() {
  const bridge = new WasmBridge();

  try {
    await bridge.initialize();
    const metrics = await bridge.getSystemMetrics();
    console.log("Metrics collected successfully");
    return metrics;
  } catch (error) {
    if (error instanceof WasmError) {
      switch (error.type) {
        case "PermissionDenied":
          console.error("Permission denied:", error.message);
          showPermissionDialog();
          break;
        case "Timeout":
          console.error("Collection timed out:", error.message);
          showTimeoutWarning();
          break;
        default:
          console.error("WASM error:", error);
          showGenericError(error);
      }
    } else {
      console.error("Unexpected error:", error);
      showGenericError(error);
    }
    throw error;
  }
}
```

## Integration Examples

### Prometheus Exporter

```rust
use soul_core::{MetricsCollector, SystemMetrics};
use std::time::Duration;

struct PrometheusExporter {
    collector: MetricsCollector,
}

impl PrometheusExporter {
    pub fn new() -> Result<Self, Box<dyn std::error::Error>> {
        Ok(Self {
            collector: MetricsCollector::new()?,
        })
    }

    pub fn export_metrics(&self) -> Result<String, Box<dyn std::error::Error>> {
        let metrics = self.collector.collect_system_metrics()?;
        let mut output = String::new();

        // CPU metrics
        output.push_str("# HELP cpu_usage_percent CPU usage percentage\n");
        output.push_str("# TYPE cpu_usage_percent gauge\n");
        for (i, usage) in metrics.cpu_usage.iter().enumerate() {
            output.push_str(&format!("cpu_usage_percent{{core=\"{}\"}} {}\n", i, usage));
        }

        // Memory metrics
        output.push_str("# HELP memory_usage_bytes Memory usage in bytes\n");
        output.push_str("# TYPE memory_usage_bytes gauge\n");
        output.push_str(&format!("memory_usage_bytes{{type=\"total\"}} {}\n", metrics.memory.total));
        output.push_str(&format!("memory_usage_bytes{{type=\"used\"}} {}\n", metrics.memory.used));
        output.push_str(&format!("memory_usage_bytes{{type=\"available\"}} {}\n", metrics.memory.available));

        Ok(output)
    }
}
```

### InfluxDB Integration

```typescript
import { WasmBridge, SystemMetrics } from "./wasm-bridge";

class InfluxDBExporter {
  private bridge: WasmBridge;
  private influxUrl: string;
  private database: string;

  constructor(influxUrl: string, database: string) {
    this.bridge = new WasmBridge();
    this.influxUrl = influxUrl;
    this.database = database;
  }

  async initialize() {
    await this.bridge.initialize();
  }

  async exportMetrics() {
    const metrics = await this.bridge.getSystemMetrics();
    const lineProtocol = this.convertToLineProtocol(metrics);

    const response = await fetch(
      `${this.influxUrl}/write?db=${this.database}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
        },
        body: lineProtocol,
      }
    );

    if (!response.ok) {
      throw new Error(`InfluxDB write failed: ${response.statusText}`);
    }
  }

  private convertToLineProtocol(metrics: SystemMetrics): string {
    const lines: string[] = [];
    const timestamp = metrics.timestamp * 1000000; // Convert to nanoseconds

    // CPU metrics
    const avgCpu =
      metrics.cpu_usage.reduce((a, b) => a + b, 0) / metrics.cpu_usage.length;
    lines.push(
      `cpu_usage,host=${metrics.system_info.hostname} value=${avgCpu} ${timestamp}`
    );

    // Memory metrics
    lines.push(
      `memory_usage,host=${metrics.system_info.hostname} total=${metrics.memory.total},used=${metrics.memory.used},available=${metrics.memory.available} ${timestamp}`
    );

    // Disk metrics
    for (const disk of metrics.disk) {
      lines.push(
        `disk_usage,host=${metrics.system_info.hostname},device=${disk.name} total=${disk.total_space},used=${disk.used_space},available=${disk.available_space} ${timestamp}`
      );
    }

    return lines.join("\n");
  }
}
```

### Custom Monitoring Dashboard

```typescript
import { WasmBridge, SystemMetrics } from "./wasm-bridge";

class MonitoringDashboard {
  private bridge: WasmBridge;
  private updateInterval: number;
  private intervalId?: number;

  constructor(updateInterval: number = 1000) {
    this.bridge = new WasmBridge();
    this.updateInterval = updateInterval;
  }

  async start() {
    await this.bridge.initialize();

    // Start monitoring
    await this.bridge.startMonitoring(this.updateInterval, {
      onMetricsUpdate: (metrics) => this.updateDashboard(metrics),
      onAlert: (alert) => this.showAlert(alert),
      onError: (error) => this.handleError(error),
    });
  }

  async stop() {
    await this.bridge.stopMonitoring();
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  private updateDashboard(metrics: SystemMetrics) {
    // Update CPU chart
    this.updateCpuChart(metrics.cpu_usage);

    // Update memory gauge
    this.updateMemoryGauge(metrics.memory.usage_percentage);

    // Update process list
    this.updateProcessList(metrics.processes);

    // Update system info
    this.updateSystemInfo(metrics.system_info);
  }

  private updateCpuChart(cpuUsage: number[]) {
    // Implementation for updating CPU chart
    const avgUsage = cpuUsage.reduce((a, b) => a + b, 0) / cpuUsage.length;
    document.getElementById("cpu-usage")!.textContent = `${avgUsage.toFixed(
      1
    )}%`;
  }

  private updateMemoryGauge(memoryUsage: number) {
    // Implementation for updating memory gauge
    const gauge = document.getElementById(
      "memory-gauge"
    ) as HTMLProgressElement;
    gauge.value = memoryUsage;
  }

  private updateProcessList(processes: ProcessMetrics[]) {
    // Implementation for updating process list
    const topProcesses = processes
      .sort((a, b) => b.cpu_usage - a.cpu_usage)
      .slice(0, 10);

    const listElement = document.getElementById("process-list")!;
    listElement.innerHTML = topProcesses
      .map(
        (p) =>
          `<li>${p.name}: ${p.cpu_usage.toFixed(1)}% CPU, ${(
            p.memory_usage /
            1024 /
            1024
          ).toFixed(1)} MB</li>`
      )
      .join("");
  }

  private showAlert(alert: HighUsageAlert) {
    // Implementation for showing alerts
    const notification = document.createElement("div");
    notification.className = "alert alert-warning";
    notification.textContent = `High ${alert.resource_type} usage: ${
      alert.process_name
    } (${alert.usage_percentage.toFixed(1)}%)`;
    document.getElementById("alerts")!.appendChild(notification);
  }

  private handleError(error: WasmError) {
    console.error("Dashboard error:", error);
    // Show error to user
    const errorElement = document.getElementById("error-display")!;
    errorElement.textContent = `Error: ${error.message}`;
    errorElement.style.display = "block";
  }
}

// Usage
const dashboard = new MonitoringDashboard(2000); // Update every 2 seconds
dashboard.start().catch(console.error);
```

This API reference provides comprehensive documentation for integrating Soul Collector into your applications and systems. For additional examples and use cases, see the [integration examples](./integration-examples.md) documentation.
