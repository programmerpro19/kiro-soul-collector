# 🏗️ Architecture Overview

The Frankenstein Soul Collector is architected as a dual-mode system monitoring application with independent projects that can operate standalone or together.

## 🎯 Design Philosophy

### Independent Project Architecture

The system is designed as **two completely independent projects** rather than a monorepo:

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

    subgraph "Distribution Channels"
        CRATES[crates.io]
        NPM[npm registry]
        BINARY[Standalone Binary]
        STATIC[Static Hosting]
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
    UI --> STATIC

    classDef rust fill:#dea584
    classDef web fill:#61dafb
    classDef system fill:#90ee90
    classDef dist fill:#ffd700

    class CLI,CORE,LOG,LIB,WASM rust
    class BRIDGE,UI,THEME,BUILD web
    class SYS,FS system
    class CRATES,NPM,BINARY,STATIC dist
```

### Core Principles

1. **Independence**: Each project can be developed, tested, and distributed separately
2. **Modularity**: Clean separation of concerns with well-defined interfaces
3. **Performance**: Rust core for efficient system metrics collection
4. **Flexibility**: Multiple usage patterns (CLI, web, library, combined)
5. **Aesthetics**: Consistent retro-CRT theming across all interfaces

## 📦 Project Structure

### Root Level Organization

```
frankenstein-soul-collector/
├── soul-core-cli/              # Independent Rust CLI project
│   ├── src/                   # Rust source code
│   ├── Cargo.toml            # Rust dependencies and build config
│   ├── pkg/                  # Generated WASM package
│   └── README.md             # CLI-specific documentation
├── soul-collector-web/        # Independent web interface project
│   ├── wasm-bridge/          # TypeScript WASM bridge
│   ├── ui/                   # React frontend application
│   ├── package.json          # Web workspace configuration
│   └── README.md             # Web-specific documentation
├── docs/                     # Shared documentation
├── .kiro/                    # Kiro IDE configuration and specs
└── README.md                 # Project overview
```

### CLI Project Architecture (`soul-core-cli/`)

```mermaid
graph TD
    subgraph "CLI Project Structure"
        MAIN[main.rs - CLI Entry]
        LIB[lib.rs - WASM Exports]

        subgraph "Core Modules"
            METRICS[metrics/ - System Collection]
            PROCESS[process/ - Process Monitoring]
            LOGGING[logging/ - Structured Logging]
            CLI_MOD[cli/ - Command Interface]
        end

        subgraph "System Integration"
            SYSINFO[sysinfo crate]
            CLAP[clap - CLI parsing]
            SERDE[serde - Serialization]
            WASM_BIND[wasm-bindgen - FFI]
        end
    end

    MAIN --> CLI_MOD
    LIB --> METRICS
    LIB --> PROCESS
    CLI_MOD --> METRICS
    CLI_MOD --> PROCESS
    CLI_MOD --> LOGGING

    METRICS --> SYSINFO
    CLI_MOD --> CLAP
    LIB --> SERDE
    LIB --> WASM_BIND

    classDef core fill:#ff9999
    classDef module fill:#99ccff
    classDef external fill:#99ff99

    class MAIN,LIB core
    class METRICS,PROCESS,LOGGING,CLI_MOD module
    class SYSINFO,CLAP,SERDE,WASM_BIND external
```

### Web Project Architecture (`soul-collector-web/`)

```mermaid
graph TD
    subgraph "Web Project Structure"
        subgraph "WASM Bridge (wasm-bridge/)"
            BRIDGE_INDEX[index.ts - Main Interface]
            BRIDGE_TYPES[types.ts - Type Definitions]
            BRIDGE_LOADER[wasm-loader.ts - WASM Management]
        end

        subgraph "React UI (ui/)"
            APP[App.tsx - Main Application]

            subgraph "Component Library"
                METRICS_COMP[metrics/ - System Displays]
                PROCESS_COMP[process/ - Process Monitoring]
                LOGS_COMP[logs/ - Log Management]
                THEMES_COMP[themes/ - CRT Theme System]
            end

            subgraph "React Infrastructure"
                HOOKS[hooks/ - Custom Hooks]
                CONTEXT[context/ - State Management]
                STYLES[styles/ - Theme Definitions]
            end
        end
    end

    APP --> METRICS_COMP
    APP --> PROCESS_COMP
    APP --> LOGS_COMP
    APP --> THEMES_COMP

    METRICS_COMP --> HOOKS
    PROCESS_COMP --> HOOKS
    HOOKS --> BRIDGE_INDEX

    THEMES_COMP --> CONTEXT
    CONTEXT --> STYLES

    BRIDGE_INDEX --> BRIDGE_LOADER
    BRIDGE_INDEX --> BRIDGE_TYPES

    classDef bridge fill:#ffcc99
    classDef react fill:#99ccff
    classDef infra fill:#cc99ff

    class BRIDGE_INDEX,BRIDGE_TYPES,BRIDGE_LOADER bridge
    class APP,METRICS_COMP,PROCESS_COMP,LOGS_COMP,THEMES_COMP react
    class HOOKS,CONTEXT,STYLES infra
```

## 🔄 Data Flow Architecture

### CLI Mode Data Flow

```mermaid
sequenceDiagram
    participant User as User
    participant CLI as CLI Interface
    participant Core as Metrics Core
    participant System as System APIs
    participant Log as Log Files

    User->>CLI: soul-collector monitor
    CLI->>Core: Start collection
    loop Every interval
        Core->>System: Collect metrics
        System-->>Core: Raw data
        Core->>Core: Process & format
        Core->>CLI: Formatted metrics
        CLI->>User: Terminal display
        Core->>Log: JSON log entry
    end
    User->>CLI: Ctrl+C
    CLI->>Core: Stop collection
```

### Web Mode Data Flow

```mermaid
sequenceDiagram
    participant Browser as Browser
    participant React as React UI
    participant Bridge as WASM Bridge
    participant WASM as WASM Module
    participant Core as Rust Core
    participant System as System APIs

    Browser->>React: Load application
    React->>Bridge: Initialize WASM
    Bridge->>WASM: Load module
    WASM->>Core: Initialize

    loop Real-time monitoring
        React->>Bridge: Request metrics
        Bridge->>WASM: get_system_metrics()
        WASM->>Core: Collect data
        Core->>System: System calls
        System-->>Core: Raw metrics
        Core-->>WASM: Processed data
        WASM-->>Bridge: Serialized JSON
        Bridge-->>React: Typed objects
        React->>Browser: Update UI
    end
```

### Combined Usage Data Flow

```mermaid
graph LR
    subgraph "Server Environment"
        CLI[CLI Tool]
        LOGS[JSON Logs]
        CRON[Cron Jobs]
    end

    subgraph "Development Environment"
        WEB[Web Interface]
        WASM[WASM Module]
        DEV[Development Server]
    end

    subgraph "Production Environment"
        STATIC[Static Web App]
        CDN[CDN Hosting]
        MONITOR[Monitoring Dashboard]
    end

    CLI --> LOGS
    CRON --> CLI
    LOGS --> WEB

    WEB --> WASM
    DEV --> WEB

    STATIC --> CDN
    MONITOR --> STATIC

    classDef server fill:#ff9999
    classDef dev fill:#99ccff
    classDef prod fill:#99ff99

    class CLI,LOGS,CRON server
    class WEB,WASM,DEV dev
    class STATIC,CDN,MONITOR prod
```

## 🔌 Integration Patterns

### FFI Protocol (Rust ↔ TypeScript)

The Foreign Function Interface follows strict protocols for type-safe communication:

```rust
// Rust WASM exports
#[wasm_bindgen]
pub fn get_system_metrics() -> Result<JsValue, JsValue> {
    let metrics = collect_system_metrics()?;
    to_value(&metrics).map_err(|e| JsValue::from_str(&e.to_string()))
}

// JavaScript callback imports
#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_name = logResourceEvent)]
    fn log_resource_event(event: &JsValue);
}
```

```typescript
// TypeScript bridge interface
export interface WasmBridge {
  initialize(): Promise<void>;
  getSystemMetrics(): Promise<SystemMetrics>;
  startMonitoring(intervalMs: number): Promise<void>;
  stopMonitoring(): Promise<void>;
}

// Error handling wrapper
const handleWasmCall = async <T>(
  wasmFunction: () => Promise<T>
): Promise<T> => {
  try {
    return await wasmFunction();
  } catch (error) {
    throw new WasmBridgeError(error);
  }
};
```

### Theme System Architecture

The Necro-CRT theme system provides consistent styling across all components:

```mermaid
graph TD
    subgraph "Theme System"
        PROVIDER[ThemeProvider]
        CONTEXT[Theme Context]
        PERSISTENCE[localStorage]

        subgraph "Theme Definitions"
            RETRO[Retro Green Theme]
            KIRO[Kiro Purple Ghost Theme]
        end

        subgraph "CRT Effects"
            SCANLINES[Scanline Overlay]
            FLICKER[Screen Flicker]
            GLOW[Phosphor Glow]
            GLITCH[Glitch Animation]
        end

        subgraph "Component Integration"
            STYLED[Styled Components]
            CSS_VARS[CSS Custom Properties]
            THEME_HOOKS[useTheme Hook]
        end
    end

    PROVIDER --> CONTEXT
    CONTEXT --> PERSISTENCE
    CONTEXT --> RETRO
    CONTEXT --> KIRO

    RETRO --> SCANLINES
    RETRO --> FLICKER
    RETRO --> GLOW
    KIRO --> GLITCH

    CONTEXT --> STYLED
    STYLED --> CSS_VARS
    STYLED --> THEME_HOOKS

    classDef theme fill:#ff9999
    classDef effects fill:#99ccff
    classDef integration fill:#99ff99

    class PROVIDER,CONTEXT,PERSISTENCE,RETRO,KIRO theme
    class SCANLINES,FLICKER,GLOW,GLITCH effects
    class STYLED,CSS_VARS,THEME_HOOKS integration
```

## 🚀 Deployment Architecture

### Distribution Strategies

```mermaid
graph TB
    subgraph "CLI Distribution"
        CARGO_INSTALL[cargo install soul-core-cli]
        CRATES_IO[crates.io Registry]
        BINARY_RELEASES[Pre-built Binaries]
        PACKAGE_MANAGERS[System Package Managers]
    end

    subgraph "Web Distribution"
        STATIC_HOSTING[Static Site Hosting]
        CDN[Content Delivery Network]
        DOCKER[Docker Containers]
        SERVERLESS[Serverless Functions]
    end

    subgraph "Library Integration"
        RUST_CRATE[Rust Crate Dependency]
        NPM_PACKAGE[npm Package]
        WASM_MODULE[Direct WASM Import]
        EMBEDDED[Embedded in Applications]
    end

    CRATES_IO --> CARGO_INSTALL
    CRATES_IO --> BINARY_RELEASES
    BINARY_RELEASES --> PACKAGE_MANAGERS

    STATIC_HOSTING --> CDN
    DOCKER --> SERVERLESS

    RUST_CRATE --> EMBEDDED
    NPM_PACKAGE --> EMBEDDED
    WASM_MODULE --> EMBEDDED

    classDef cli fill:#ff9999
    classDef web fill:#99ccff
    classDef lib fill:#99ff99

    class CARGO_INSTALL,CRATES_IO,BINARY_RELEASES,PACKAGE_MANAGERS cli
    class STATIC_HOSTING,CDN,DOCKER,SERVERLESS web
    class RUST_CRATE,NPM_PACKAGE,WASM_MODULE,EMBEDDED lib
```

## 🔧 Build Pipeline Architecture

### Multi-Stage Build Process

```mermaid
graph LR
    subgraph "CLI Build Pipeline"
        RUST_SRC[Rust Source]
        CARGO_BUILD[cargo build]
        CLI_BINARY[CLI Binary]
        WASM_BUILD[wasm-pack build]
        WASM_PKG[WASM Package]
    end

    subgraph "Web Build Pipeline"
        TS_BRIDGE[TypeScript Bridge]
        BRIDGE_BUILD[npm run build:bridge]
        BRIDGE_DIST[Bridge Distribution]
        REACT_SRC[React Source]
        VITE_BUILD[Vite Build]
        WEB_DIST[Web Distribution]
    end

    RUST_SRC --> CARGO_BUILD
    CARGO_BUILD --> CLI_BINARY
    RUST_SRC --> WASM_BUILD
    WASM_BUILD --> WASM_PKG

    WASM_PKG --> TS_BRIDGE
    TS_BRIDGE --> BRIDGE_BUILD
    BRIDGE_BUILD --> BRIDGE_DIST

    BRIDGE_DIST --> REACT_SRC
    REACT_SRC --> VITE_BUILD
    VITE_BUILD --> WEB_DIST

    classDef rust fill:#dea584
    classDef web fill:#61dafb
    classDef build fill:#ffcc99

    class RUST_SRC,CLI_BINARY,WASM_PKG rust
    class TS_BRIDGE,REACT_SRC,WEB_DIST web
    class CARGO_BUILD,WASM_BUILD,BRIDGE_BUILD,VITE_BUILD build
```

## 📊 Performance Architecture

### Resource Usage Optimization

- **CLI Tool**: ~5MB memory, <0.3% CPU overhead, 20-45ms collection time
- **WASM Module**: ~200KB base size, optimized with `wee_alloc`
- **Web Interface**: Code splitting, lazy loading, memoized components
- **Data Transfer**: Efficient serialization with `serde-wasm-bindgen`

### Scalability Considerations

- **Polling Intervals**: Configurable from 100ms to 60s
- **Data Retention**: Circular buffers for metric history
- **Memory Management**: Automatic cleanup and garbage collection
- **Error Recovery**: Graceful degradation and automatic retry

## 🔒 Security Architecture

### Data Privacy

- **Local Processing**: All metrics collected and processed locally
- **No Network Calls**: CLI tool operates entirely offline
- **Browser Sandbox**: Web interface runs in browser security context
- **Memory Safety**: Rust's ownership system prevents common vulnerabilities

### Access Control

- **System Permissions**: Requires appropriate OS permissions for system metrics
- **File System**: Controlled access to log files and configuration
- **WASM Sandbox**: WebAssembly provides additional security isolation

---

This architecture enables the Frankenstein Soul Collector to serve multiple use cases while maintaining performance, security, and the distinctive retro-CRT aesthetic that makes system monitoring a haunting experience.
