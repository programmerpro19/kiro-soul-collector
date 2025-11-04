# Design Document

## Overview

The Frankenstein Soul Collector: Data-Mancy Bridge is architected as a dual-mode system monitoring application. The core is a Rust-based system metrics collector that can operate both as a standalone CLI tool and as a WebAssembly module integrated into a React web application. The design emphasizes performance, modularity, and a distinctive retro-CRT aesthetic.

## Architecture

### High-Level Architecture

The system is designed as two independent projects that can be used separately or together:

```mermaid
graph TB
    subgraph "Independent CLI Project - soul-core-cli/"
        CLI[CLI Binary]
        CORE[System Metrics Engine]
        LOG[Logging System]
        LIB[Library Interface]
        WASM[WASM Exports]
    end

    subgraph "Web Interface Project - soul-collector-web/"
        BRIDGE[WASM Bridge - TypeScript]
        UI[React UI Components]
        THEME[Theme System]
        BUILD[Build System]
    end

    subgraph "System APIs"
        SYS[System APIs]
        FS[File System]
    end

    subgraph "Distribution"
        CRATES[crates.io]
        NPM[npm registry]
        BINARY[Standalone Binary]
    end

    CLI --> CORE
    LIB --> CORE
    WASM --> LIB
    CORE --> SYS
    CORE --> LOG
    LOG --> FS

    BUILD --> WASM
    BRIDGE --> WASM
    UI --> BRIDGE
    UI --> THEME

    CLI --> BINARY
    CLI --> CRATES
    UI --> NPM

    classDef rust fill:#dea584
    classDef web fill:#61dafb
    classDef system fill:#90ee90
    classDef dist fill:#ffd700

    class CLI,CORE,LOG,LIB,WASM rust
    class BRIDGE,UI,THEME,BUILD web
    class SYS,FS system
    class CRATES,NPM,BINARY dist
```

### Project Structure

```
frankenstein-soul-collector/
├── soul-core-cli/              # Independent Rust CLI project
│   ├── Cargo.toml             # CLI-specific dependencies and WASM target
│   ├── rust-toolchain.toml    # Rust version pinning
│   ├── .cargo/
│   │   └── config.toml        # Project-local Cargo configuration
│   ├── src/
│   │   ├── main.rs            # CLI binary entry point
│   │   ├── lib.rs             # Library interface for WASM compilation
│   │   ├── metrics/           # System metrics collection modules
│   │   ├── process/           # Process monitoring and alerting
│   │   ├── logging/           # Structured logging system
│   │   └── cli/               # Command-line interface implementation
│   ├── tests/                 # Rust unit and integration tests
│   └── README.md              # CLI-specific documentation
├── soul-collector-web/         # Web interface project
│   ├── wasm-bridge/           # TypeScript WASM bridge layer
│   │   ├── src/
│   │   │   ├── index.ts       # Main bridge interface
│   │   │   ├── types.ts       # TypeScript type definitions
│   │   │   └── wasm-loader.ts # WASM module initialization
│   │   ├── package.json       # Bridge-specific dependencies
│   │   └── tsconfig.json      # TypeScript configuration
│   ├── ui/                    # React frontend application
│   │   ├── src/
│   │   │   ├── components/    # React UI components
│   │   │   ├── hooks/         # Custom React hooks for WASM integration
│   │   │   ├── styles/        # Theme definitions and CRT effects
│   │   │   └── App.tsx        # Main application component
│   │   ├── package.json       # React dependencies
│   │   └── vite.config.ts     # Vite build configuration
│   ├── package.json           # Root web project dependencies
│   └── README.md              # Web interface documentation
├── docs/                      # Shared documentation
└── README.md                  # Overall project documentation
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant User as User
    participant CLI as CLI Binary
    participant Core as Rust Core
    participant WASM as WASM Module
    participant Bridge as TS Bridge
    participant UI as React UI
    participant Log as Log Files
    participant Build as Build System

    Note over User,Log: Independent CLI Usage
    User->>CLI: soul-collector monitor
    CLI->>Core: Start monitoring
    Core->>Core: Collect metrics
    Core->>Log: Write JSON logs
    Core->>CLI: Display metrics
    CLI->>User: Terminal output

    Note over Build,UI: Web Development Workflow
    Build->>WASM: Compile CLI to WASM
    WASM->>Bridge: Load WASM module

    Note over Bridge,UI: Web Runtime Operation
    UI->>Bridge: Request metrics
    Bridge->>WASM: get_system_metrics()
    WASM->>Core: Collect metrics
    Core-->>WASM: Return metrics
    WASM-->>Bridge: Serialized data
    Bridge-->>UI: Typed metrics
    UI->>UI: Update displays
```

### Independent Distribution Model

The architecture supports multiple distribution and usage patterns:

1. **Standalone CLI Tool**

   - Distributed via `cargo install soul-core-cli`
   - No web dependencies required
   - Full system monitoring capabilities
   - JSON log output for integration with other tools

2. **Web Interface**

   - Depends on CLI project for WASM compilation
   - Distributed as web application or npm package
   - Includes TypeScript bridge and React UI
   - Can be deployed to static hosting

3. **Library Integration**
   - CLI project exports library interface
   - Other Rust projects can depend on it as a crate
   - WASM compilation available for web integration
   - Clean API for custom implementations

## Components and Interfaces

### 1. Independent CLI Project (soul-core-cli)

**Primary Responsibilities:**

- Standalone CLI tool for system monitoring
- Library interface for WASM compilation
- System metrics collection using the `sysinfo` crate
- Cross-platform compatibility (Windows, macOS, Linux)
- Efficient memory management and minimal overhead
- Structured logging with rotation support
- Independent distribution via crates.io

**Project Configuration:**

```toml
# Cargo.toml - Dual compilation targets
[package]
name = "soul-core-cli"
version = "0.1.0"
edition = "2021"

[lib]
name = "soul_core"
crate-type = ["cdylib", "rlib"]  # Support both WASM and native compilation

[[bin]]
name = "soul-collector"
path = "src/main.rs"

[dependencies]
sysinfo = "0.29"
clap = { version = "4.0", features = ["derive"] }
serde = { version = "1.0", features = ["derive"] }
tokio = { version = "1.0", features = ["full"] }
console = "0.15"

# WASM-specific dependencies
wasm-bindgen = { version = "0.2", optional = true }
serde-wasm-bindgen = { version = "0.4", optional = true }
js-sys = { version = "0.3", optional = true }
web-sys = { version = "0.3", optional = true }

[features]
default = []
wasm = ["wasm-bindgen", "serde-wasm-bindgen", "js-sys", "web-sys"]

[target.'cfg(target_arch = "wasm32")'.dependencies]
wasm-bindgen = "0.2"
serde-wasm-bindgen = "0.4"
js-sys = "0.3"
web-sys = "0.3"
```

**Key Modules:**

```rust
// Core metrics collection
pub struct SystemMetrics {
    pub timestamp: u64,
    pub cpu_usage: Vec<f32>,        // Per-core CPU usage
    pub memory: MemoryMetrics,
    pub disk: Vec<DiskMetrics>,
    pub network: Vec<NetworkMetrics>,
    pub gpu: Option<GpuMetrics>,
    pub system_info: SystemInfo,
    pub processes: Vec<ProcessMetrics>,
    pub high_usage_alerts: Vec<HighUsageAlert>,
}

// Process-level metrics
pub struct ProcessMetrics {
    pub pid: u32,
    pub name: String,
    pub cpu_usage: f32,
    pub memory_usage: u64,
    pub disk_usage: DiskUsage,
    pub start_time: u64,
    pub status: ProcessStatus,
}

// High resource usage alerts
pub struct HighUsageAlert {
    pub process_name: String,
    pub pid: u32,
    pub resource_type: ResourceType,
    pub usage_percentage: f32,
    pub threshold: f32,
    pub timestamp: u64,
}

pub enum ResourceType {
    CPU,
    Memory,
    Disk,
}

// Memory information
pub struct MemoryMetrics {
    pub total: u64,
    pub used: u64,
    pub available: u64,
    pub swap_total: u64,
    pub swap_used: u64,
}

// Network interface metrics
pub struct NetworkMetrics {
    pub interface_name: String,
    pub bytes_received: u64,
    pub bytes_transmitted: u64,
    pub packets_received: u64,
    pub packets_transmitted: u64,
}
```

**CLI Interface Design:**

```bash
# Basic monitoring
soul-collector monitor

# Specify interval and output
soul-collector monitor --interval 5s --format json --output metrics.log

# Monitor with process tracking and thresholds
soul-collector monitor --processes --cpu-threshold 80 --memory-threshold 90

# One-time snapshot
soul-collector snapshot --format table

# Help and version
soul-collector --help
soul-collector --version
```

### 2. Web Interface Project (soul-collector-web)

#### WASM Bridge Layer (wasm-bridge/)

**Primary Responsibilities:**

- Initialize and manage WASM module compiled from CLI project
- Provide type-safe interfaces for React components
- Handle data serialization/deserialization
- Manage error states and fallbacks
- Bridge between independent CLI library and web UI

**Build Integration:**

```json
// package.json - Build scripts for WASM integration
{
  "name": "soul-collector-wasm-bridge",
  "scripts": {
    "build:wasm": "cd ../../soul-core-cli && wasm-pack build --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm",
    "dev": "npm run build:wasm && tsc --watch",
    "build": "npm run build:wasm && tsc",
    "clean": "rm -rf pkg/ dist/"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "^18.0.0"
  }
}
```

**TypeScript Interface Design:**

```typescript
// Main bridge interface
export interface WasmBridge {
  initialize(): Promise<void>;
  getSystemMetrics(): Promise<SystemMetrics>;
  startMonitoring(intervalMs: number): Promise<void>;
  stopMonitoring(): Promise<void>;
  isSupported(): boolean;
}

// Metrics data structures
export interface SystemMetrics {
  timestamp: number;
  cpuUsage: number[];
  memory: MemoryMetrics;
  disk: DiskMetrics[];
  network: NetworkMetrics[];
  gpu?: GpuMetrics;
  systemInfo: SystemInfo;
  processes: ProcessMetrics[];
  highUsageAlerts: HighUsageAlert[];
}

export interface ProcessMetrics {
  pid: number;
  name: string;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: DiskUsage;
  startTime: number;
  status: ProcessStatus;
}

export interface HighUsageAlert {
  processName: string;
  pid: number;
  resourceType: "CPU" | "Memory" | "Disk";
  usagePercentage: number;
  threshold: number;
  timestamp: number;
}

// Error handling
export class WasmBridgeError extends Error {
  constructor(
    message: string,
    public readonly code: WasmErrorCode,
    public readonly cause?: Error
  ) {
    super(message);
  }
}
```

#### React UI Layer (ui/)

**Component Architecture:**

```mermaid
graph TD
    APP[App Component]
    THEME[Theme Provider]
    LAYOUT[Responsive Layout Manager]
    MONITOR[Monitor Dashboard]
    METRICS[Metrics Display Grid]
    LOGS[Log Viewer]
    SETTINGS[Settings Panel]

    APP --> THEME
    THEME --> LAYOUT
    LAYOUT --> MONITOR
    MONITOR --> METRICS
    MONITOR --> LOGS
    MONITOR --> SETTINGS

    subgraph "Comprehensive Metrics Components"
        CPU[CPU Monitor - All Cores]
        MEM[Memory Monitor - RAM/Swap]
        DISK[Disk Monitor - Usage/I/O]
        NET[Network Monitor - All Interfaces]
        GPU[GPU Monitor - Usage/Memory]
        SYS[System Info Panel]
        PROC[Process Monitor - Scrollable List]
        ALERTS[Alert Panel - High Usage]
    end

    subgraph "Responsive Features"
        SCROLL[Scrollable Containers]
        GRID[Adaptive Grid Layout]
        MOBILE[Mobile Optimizations]
        DESKTOP[Desktop Enhancements]
    end

    METRICS --> CPU
    METRICS --> MEM
    METRICS --> DISK
    METRICS --> NET
    METRICS --> GPU
    METRICS --> SYS
    METRICS --> PROC
    METRICS --> ALERTS

    LAYOUT --> SCROLL
    LAYOUT --> GRID
    LAYOUT --> MOBILE
    LAYOUT --> DESKTOP
```

**Theme System Design:**

The theme system implements the Necro-CRT aesthetic with two variants:

```typescript
// Theme configuration
export interface CRTTheme {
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
    scanlines: boolean;
    flicker: boolean;
    glow: boolean;
    glitch: boolean;
  };
}

// Retro Green Theme
const retroGreenTheme: CRTTheme = {
  name: "retro-green",
  colors: {
    primary: "#00ff00",
    secondary: "#008800",
    background: "#000000",
    text: "#00cc00",
    accent: "#00ff88",
    warning: "#ffff00",
    error: "#ff4444",
  },
  effects: {
    scanlines: true,
    flicker: true,
    glow: true,
    glitch: false,
  },
};

// Kiro Purple Ghost Theme
const kiroPurpleTheme: CRTTheme = {
  name: "kiro-purple-ghost",
  colors: {
    primary: "#bb88ff",
    secondary: "#8844cc",
    background: "#0a0a0a",
    text: "#cc99ff",
    accent: "#ff88cc",
    warning: "#ffaa44",
    error: "#ff6666",
  },
  effects: {
    scanlines: true,
    flicker: false,
    glow: true,
    glitch: true,
  },
};
```

## Data Models

### Core Data Structures

**Comprehensive System Metrics Schema:**

```json
{
  "timestamp": 1699123456789,
  "cpu_usage": [45.2, 38.7, 52.1, 41.9],
  "memory": {
    "total": 17179869184,
    "used": 8589934592,
    "available": 8589934592,
    "swap_total": 2147483648,
    "swap_used": 0,
    "cached": 1073741824,
    "buffers": 536870912
  },
  "disk": [
    {
      "name": "/dev/disk1s1",
      "mount_point": "/",
      "total_space": 1000204886016,
      "available_space": 500102443008,
      "used_space": 500102443008,
      "file_system": "APFS",
      "io_stats": {
        "read_bytes_per_sec": 1048576,
        "write_bytes_per_sec": 524288,
        "read_operations_per_sec": 100,
        "write_operations_per_sec": 50,
        "total_read_bytes": 10737418240,
        "total_write_bytes": 5368709120
      }
    }
  ],
  "network": [
    {
      "interface_name": "en0",
      "bytes_received": 1048576000,
      "bytes_transmitted": 524288000,
      "packets_received": 1000000,
      "packets_transmitted": 800000,
      "bytes_received_per_sec": 1024000,
      "bytes_transmitted_per_sec": 512000,
      "packets_received_per_sec": 100,
      "packets_transmitted_per_sec": 80,
      "errors_received": 0,
      "errors_transmitted": 0,
      "interface_type": "Ethernet",
      "is_up": true
    }
  ],
  "gpu": {
    "name": "Apple M1 Pro",
    "memory_used": 2147483648,
    "memory_total": 8589934592,
    "utilization": 25.5,
    "temperature": 45.0,
    "power_usage": 15.2,
    "clock_speed": 1278
  },
  "system_info": {
    "os_name": "macOS",
    "os_version": "14.1",
    "kernel_version": "23.1.0",
    "hostname": "MacBook-Pro",
    "uptime": 86400,
    "boot_time": 1699037056789,
    "load_average": [1.2, 1.5, 1.8],
    "cpu_count": 8,
    "total_processes": 342,
    "running_processes": 12,
    "sleeping_processes": 330
  },
  "processes": [
    {
      "pid": 1234,
      "name": "Chrome",
      "cpu_usage": 85.2,
      "memory_usage": 2147483648,
      "memory_percentage": 12.5,
      "disk_usage": {
        "read_bytes": 1048576,
        "write_bytes": 524288,
        "read_bytes_per_sec": 10240,
        "write_bytes_per_sec": 5120
      },
      "start_time": 1699120000000,
      "status": "Running",
      "parent_pid": 1,
      "thread_count": 24,
      "command_line": "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    }
  ],
  "high_usage_alerts": [
    {
      "process_name": "Chrome",
      "pid": 1234,
      "resource_type": "CPU",
      "usage_percentage": 85.2,
      "threshold": 80.0,
      "timestamp": 1699123456789,
      "severity": "High",
      "duration_seconds": 30
    }
  ]
}
```

### Log File Format

**Metric Log Entry:**

```json
{
  "log_level": "INFO",
  "timestamp": "2024-11-02T15:30:45.123Z",
  "event_type": "METRIC_COLLECTION",
  "source": "soul-core-rs",
  "data": {
    "collection_time_ms": 12.5,
    "metrics_count": 6,
    "system_metrics": {
      /* full metrics object */
    }
  }
}
```

## Error Handling

### Error Categories and Responses

1. **System Access Errors**

   - Insufficient permissions for system metrics
   - Unsupported platform features
   - Hardware access failures

2. **WASM Integration Errors**

   - Module initialization failures
   - Memory allocation issues
   - JavaScript interop problems

3. **UI State Errors**
   - Theme loading failures
   - Component rendering issues
   - Data visualization errors

### Error Recovery Strategies

```typescript
// Graceful degradation for missing metrics
export class MetricsCollector {
  async collectMetrics(): Promise<Partial<SystemMetrics>> {
    const metrics: Partial<SystemMetrics> = {};

    try {
      metrics.cpuUsage = await this.getCpuMetrics();
    } catch (error) {
      console.warn("CPU metrics unavailable:", error);
      metrics.cpuUsage = [];
    }

    try {
      metrics.memory = await this.getMemoryMetrics();
    } catch (error) {
      console.warn("Memory metrics unavailable:", error);
    }

    return metrics;
  }
}
```

## Testing Strategy

### Unit Testing Approach

1. **Rust Core Testing**

   - Mock system APIs for consistent test environments
   - Test metric collection accuracy and performance
   - Validate CLI argument parsing and output formatting
   - Test WASM export functions

2. **TypeScript Bridge Testing**

   - Mock WASM module for isolated testing
   - Test error handling and recovery scenarios
   - Validate data serialization/deserialization
   - Test async operation handling

3. **React Component Testing**
   - Test theme switching and visual effects
   - Validate metric display accuracy
   - Test responsive behavior and performance
   - Test accessibility compliance

### Integration Testing

1. **End-to-End Workflows**

   - CLI tool operation across platforms
   - Web application metric collection and display
   - Theme switching and persistence
   - Log file generation and rotation

2. **Performance Testing**
   - Metric collection overhead measurement
   - WASM module memory usage
   - UI rendering performance with real-time data
   - Large dataset handling

### Browser Compatibility Testing

- Modern browsers with WASM support (Chrome 57+, Firefox 52+, Safari 11+)
- Mobile browser compatibility for responsive design
- Performance testing across different hardware configurations

## Performance Considerations

### Rust Core Optimization

- Use `sysinfo` crate's efficient system API bindings
- Implement configurable collection intervals to balance accuracy and performance
- Minimize memory allocations in hot paths
- Use `wasm-pack` optimization flags for smaller WASM bundles

### Web Performance

- Implement virtual scrolling for large log displays
- Use React.memo and useMemo for expensive calculations
- Debounce rapid metric updates to prevent UI thrashing
- Lazy load theme assets and effects

### Memory Management

- Implement circular buffers for metric history
- Set reasonable limits on log retention
- Use WASM linear memory efficiently
- Implement proper cleanup for React components

## Responsive Design Architecture

### Layout System

The web interface implements a comprehensive responsive design system that adapts to all screen sizes while maintaining the Necro-CRT aesthetic:

```typescript
// Responsive breakpoints
export const breakpoints = {
  mobile: "320px",
  tablet: "768px",
  desktop: "1024px",
  wide: "1440px",
} as const;

// Adaptive grid system
export interface ResponsiveGrid {
  mobile: { columns: 1; gap: "8px" };
  tablet: { columns: 2; gap: "12px" };
  desktop: { columns: 3; gap: "16px" };
  wide: { columns: 4; gap: "20px" };
}
```

### Scrollable Container Design

All metric displays implement scrollable containers to handle overflow content:

```typescript
// Scrollable metrics container
export interface ScrollableMetrics {
  maxHeight: string;
  overflowY: "auto";
  overflowX: "hidden";
  scrollbarStyling: CRTScrollbarTheme;
}

// Process list with virtual scrolling
export interface ProcessListConfig {
  itemHeight: number;
  containerHeight: number;
  overscan: number;
  enableVirtualization: boolean;
}
```

### Mobile Optimization Strategy

- **Touch-friendly interactions**: Minimum 44px touch targets
- **Swipe gestures**: Horizontal swipe for theme switching
- **Collapsible sections**: Expandable metric categories
- **Optimized scrolling**: Momentum scrolling with CRT effects
- **Adaptive text sizing**: Responsive typography scaling

### Desktop Enhancement Features

- **Multi-column layouts**: Efficient use of wide screens
- **Hover interactions**: Enhanced CRT glitch effects
- **Keyboard navigation**: Full keyboard accessibility
- **Resizable panels**: Draggable metric panel boundaries
- **Context menus**: Right-click actions for advanced features

## Feature Parity Architecture

### CLI-to-Web Mapping

The web interface provides complete feature parity with the CLI tool:

```mermaid
graph LR
    subgraph "CLI Features"
        CLI_CPU[CPU Monitoring]
        CLI_MEM[Memory Stats]
        CLI_DISK[Disk Usage/I/O]
        CLI_NET[Network Traffic]
        CLI_GPU[GPU Metrics]
        CLI_PROC[Process List]
        CLI_ALERTS[High Usage Alerts]
        CLI_LOGS[JSON Logging]
    end

    subgraph "Web Interface"
        WEB_CPU[CPU Monitor Component]
        WEB_MEM[Memory Display Component]
        WEB_DISK[Disk Monitor Component]
        WEB_NET[Network Display Component]
        WEB_GPU[GPU Monitor Component]
        WEB_PROC[Process List Component]
        WEB_ALERTS[Alert Panel Component]
        WEB_LOGS[Log Viewer Component]
    end

    CLI_CPU --> WEB_CPU
    CLI_MEM --> WEB_MEM
    CLI_DISK --> WEB_DISK
    CLI_NET --> WEB_NET
    CLI_GPU --> WEB_GPU
    CLI_PROC --> WEB_PROC
    CLI_ALERTS --> WEB_ALERTS
    CLI_LOGS --> WEB_LOGS
```

### Data Completeness Guarantee

Every metric available in CLI mode is displayed in the web interface:

- **CPU**: All core usage percentages with real-time graphs
- **Memory**: Total, used, available, swap, cached, buffers
- **Disk**: Usage, I/O statistics, read/write rates for all drives
- **Network**: Traffic, packet counts, error rates for all interfaces
- **GPU**: Usage, memory, temperature, power consumption
- **Processes**: Complete process list with resource usage details
- **System Info**: OS details, uptime, load averages, process counts

This design provides a comprehensive foundation for implementing the enhanced Frankenstein Soul Collector with complete system metrics display, responsive design, and feature parity between CLI and web interfaces.
