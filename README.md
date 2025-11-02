# 👻 Frankenstein Soul Collector: Data-Mancy Bridge

A haunting system monitoring application that bridges high-performance Rust system metrics collection with a retro-CRT styled web interface. Experience the dark art of data-mancy through both command-line tools and an immersive web UI.

> **🚧 Project Status**: This project is currently in **active development**. The core CLI infrastructure has been implemented and basic system metrics collection is functional.
> 
> **✅ Core Infrastructure Complete**: The independent Rust CLI project structure is fully implemented with dual compilation targets (CLI binary + WASM library).
> 
> **🔧 Current Implementation**: Tasks 1-2 partially complete - CLI project setup with comprehensive module structure, WASM compilation support, and **working CPU/memory metrics collection**.
> 
> **📋 Comprehensive Specifications**: The project includes **over 2,500 lines of detailed specifications** covering requirements, architecture, implementation tasks, and development guidelines.

## ✨ Features

### ✅ Implemented
- **Independent CLI Project**: Complete Rust project structure with dual compilation targets
- **WASM Compilation**: WebAssembly build pipeline with wasm-pack integration and TypeScript definitions
- **Module Architecture**: Comprehensive module structure for metrics, process monitoring, logging, and CLI
- **Build System**: Project-local configuration with Cargo optimization and cross-compilation support
- **FFI Protocol**: Type-safe Rust-WASM-JavaScript bindings with serde serialization
- **CPU Metrics**: Fully functional per-core CPU usage collection with sysinfo integration
- **Memory Metrics**: Complete RAM and swap memory statistics with usage calculations
- **CLI Display**: Terminal output with colored progress bars and formatted tables
- **Basic CLI Commands**: Functional snapshot command with JSON and table output formats

### 🚧 In Development
- **Disk & Network Metrics**: Collection modules implemented but need full functionality
- **GPU Monitoring**: Module structure in place, implementation in progress
- **Process Monitoring**: Data structures defined, collection logic being implemented
- **Real-time Monitoring**: CLI monitor command structure exists, needs implementation
- **Alert System**: Threshold configuration and alert generation framework ready

### 📋 Planned
- **Web Interface**: React frontend with TypeScript WASM bridge
- **Retro-CRT Aesthetic**: Haunting terminal styling with scanlines, glitch effects, and phosphor glow
- **Theme System**: Switch between Retro Green and Kiro Purple Ghost themes
- **Real-time Visualization**: Live system metrics display with CRT effects

## 🏗️ Architecture

The system is designed as **two independent projects** that can be used separately or together:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          Independent Projects                                │
├─────────────────────────────────┬───────────────────────────────────────────┤
│        soul-core-cli/           │         soul-collector-web/               │
│   ┌─────────────────────────┐   │   ┌─────────────────────────────────────┐ │
│   │     CLI Binary          │   │   │          wasm-bridge/               │ │
│   │ • Standalone Tool       │   │   │ • TypeScript WASM Bridge            │ │
│   │ • JSON Logging          │   │   │ • FFI Protocol Implementation       │ │
│   │ • Cross-platform        │   │   │ • Type-safe Interfaces              │ │
│   └─────────────────────────┘   │   └─────────────────────────────────────┘ │
│   ┌─────────────────────────┐   │   ┌─────────────────────────────────────┐ │
│   │    Library Core         │   │   │             ui/                     │ │
│   │ • System Metrics        │◄──┼───┤ • React Components                  │ │
│   │ • Process Monitoring    │   │   │ • Necro-CRT Themes                  │ │
│   │ • WASM Compilation      │   │   │ • Real-time Visualizations          │ │
│   └─────────────────────────┘   │   └─────────────────────────────────────┘ │
└─────────────────────────────────┴───────────────────────────────────────────┘

Distribution Options:
• CLI: cargo install soul-core-cli (standalone system monitoring tool)
• Web: npm package or static deployment (includes WASM compilation)
• Library: Rust crate for integration into other monitoring systems
```

## 🚀 Getting Started

### Prerequisites

- **Rust** (stable toolchain with `wasm32-unknown-unknown` target)
- **wasm-pack** - for building WebAssembly modules
- **Node.js** 18.17.0+ - *for future frontend development*

### Installation & Setup

```bash
# Clone the repository
git clone https://github.com/programmerpro19/kiro-soul-collector.git
cd kiro-soul-collector

# Navigate to the CLI project
cd soul-core-cli

# Build the CLI tool
cargo build --release

# Run the CLI (currently shows help/structure)
cargo run -- --help
```

### Building WASM Module

```bash
# Build WebAssembly module for web integration
cd soul-core-cli
wasm-pack build --target web --out-dir pkg --features wasm

# The generated WASM files will be in soul-core-cli/pkg/
ls pkg/
# - soul_core.js (JavaScript bindings)
# - soul_core_bg.wasm (WebAssembly binary)
# - soul_core.d.ts (TypeScript definitions)
```

### Development Commands

```bash
# Check code (fast compilation check)
cargo check

# Run tests (CPU and memory metrics have comprehensive test coverage)
cargo test

# Build with optimizations
cargo build --release

# Build WASM with size optimizations (generates TypeScript definitions)
wasm-pack build --target web --out-dir pkg --features wasm

# Cross-compile for different platforms
cargo build --target x86_64-pc-windows-gnu --release

# Run the CLI tool directly
cargo run -- snapshot --format table

# Test WASM compilation and check generated files
ls pkg/  # Should show soul_core.js, soul_core.d.ts, soul_core_bg.wasm
```

### Current Build Status

The project builds successfully with some warnings for unimplemented functionality:

- ✅ **Rust CLI**: Compiles successfully with 41 warnings for stub implementations
- ✅ **WASM Module**: Builds successfully with wasm-pack, generates TypeScript definitions
- ✅ **Cross-compilation**: Supports multiple target platforms
- ✅ **Core Metrics**: CPU and memory collection fully functional with tests
- 🚧 **Advanced Features**: Process monitoring, alerting, and real-time display in progress

The remaining warnings are expected as some module functions contain placeholder implementations that will be completed in upcoming tasks.

### Current CLI Usage

The CLI infrastructure is implemented with working system metrics collection:

```bash
# View available commands
cargo run -- --help

# Take a system metrics snapshot (fully functional)
cargo run -- snapshot --format table

# Take a snapshot with JSON output
cargo run -- snapshot --format json

# Monitor command structure (implementation in progress)
cargo run -- monitor --interval 1000 --format json

# Include process information (structure ready, implementation in progress)
cargo run -- snapshot --format table --processes
```

**Working Features:**
- System information display (OS, hostname, uptime, CPU architecture)
- Real-time CPU usage per core with colored progress bars
- Memory usage statistics (RAM and swap) with visual indicators
- Disk usage information for all mounted drives
- Network interface statistics (bytes sent/received, status)
- GPU information (when available)
- Formatted table output with colors and progress bars
- JSON export of all collected metrics
- Cross-platform compatibility (tested on macOS, supports Linux/Windows)
- Comprehensive test coverage for CPU and memory modules

**Example Output:**
```
=== SOUL COLLECTOR SYSTEM METRICS ===

System Information:
  OS: Darwin 15.7.1
  Hostname: computer
  Uptime: 1000727 seconds
  CPU Architecture: aarch64

CPU Usage:
  Overall: 13.4%
  Core 0: [██████              ] 33.3%
  Core 1: [█████               ] 26.3%
  Core 2: [█████████           ] 45.0%
  ...

Memory Usage:
  Total: 24.00 GB
  Used:  16.54 GB
  Usage: [█████████████       ] 68.9%
```

### Project Structure Exploration

```bash
# Explore the comprehensive project specifications
ls .kiro/specs/frankenstein-soul-collector/
# - requirements.md (7 major requirements with 37 acceptance criteria)
# - design.md (complete architecture and component design)
# - tasks.md (37 implementation tasks across 14 phases)

# Review development guidelines and protocols
ls .kiro/steering/
# - tech.md (technology stack and build commands)
# - structure.md (project organization and naming conventions)
# - aesthetic-guide.md (Necro-CRT theme system with mandatory effects)
# - ffi-protocol.md (strict Rust-WASM-TypeScript integration rules)
# - project-config.md (project-local development environment)
```

## 📋 Comprehensive Specifications

This project includes extensive documentation to guide implementation:

### Requirements & Design (2,500+ lines of specifications)
- **7 Major Requirements** with 37 detailed acceptance criteria covering system monitoring, CLI interface, web UI, theming, WASM integration, logging, and process monitoring
- **Detailed Architecture Design** with component diagrams, data models, and integration patterns  
- **37 Implementation Tasks** organized into 14 phases with clear dependencies and requirements mapping
- **Independent Project Structure** supporting both standalone CLI distribution and web interface integration

### Development Guidelines & Protocols
- **FFI Protocol**: Strict rules for type-safe Rust-WASM-TypeScript communication using wasm-bindgen and serde
- **Necro-CRT Theme System**: Complete aesthetic guidelines with scanlines, glitch effects, and phosphor glow for both Retro Green and Kiro Purple Ghost themes
- **Project-Local Configuration**: Reproducible development environment with version pinning and no global dependencies
- **Code Organization**: Comprehensive naming conventions, file structure, and import/export patterns
- **Documentation Standards**: Official source requirements and implementation validation protocols

## 🎨 Planned Themes

### Retro Green Theme
- **Colors**: Bright matrix green (`#00ff41`) on pure black background
- **Effects**: Classic CRT scanlines, phosphor glow, subtle screen flicker
- **Typography**: Courier New monospace with 0.5px letter spacing
- **Aesthetic**: Authentic terminal experience with low-contrast, glitching text

### Kiro Purple Ghost Theme  
- **Colors**: Soft purple (`#b794f6`) on dark purple-black background (`#1a0b2e`)
- **Effects**: Enhanced glitch effects, stronger phosphor glow, ghostly visual elements
- **Typography**: Fira Code monospace with 0.8px letter spacing
- **Aesthetic**: Spectral haunting experience with enhanced visual effects

Both themes feature:
- **Mandatory CRT Effects**: Scanlines, screen flicker, phosphor glow on all components
- **Interactive Glitch**: Hover effects with glitch animations on buttons and controls
- **Instant Theme Switching**: CSS custom properties for immediate theme changes
- **Theme Persistence**: localStorage integration for session continuity

## 🛠️ Technology Stack

### Core Technologies ✅
- **Rust**: High-performance system metrics collection core with stable toolchain
- **WebAssembly (WASM)**: Functional compilation target with wasm-pack integration
- **wasm-bindgen**: Implemented Rust-WASM-JavaScript FFI bindings with serde support

### Implemented Dependencies ✅
- **sysinfo** (0.29): Cross-platform system information collection
- **clap** (4.0): Command-line argument parsing with derive features
- **tokio** (1.0): Asynchronous runtime for concurrent operations
- **serde** (1.0): Serialization/deserialization framework with derive features
- **console** (0.15): Terminal styling and formatting
- **thiserror** (1.0): Error handling with custom error types
- **chrono** (0.4): Date and time handling with serde support

### WASM-Specific Dependencies ✅
- **wasm-bindgen** (0.2): Core WASM bindings with serde-serialize feature
- **serde-wasm-bindgen** (0.4): Efficient serialization between Rust and JavaScript
- **js-sys** (0.3): JavaScript standard library bindings
- **web-sys** (0.3): Web API bindings
- **wee_alloc** (0.4): Memory allocator optimized for WASM bundle size
- **console_error_panic_hook** (0.1): Better error reporting in WASM

### Build Tools ✅
- **wasm-pack**: Functional WASM package generation with TypeScript definitions
- **Cargo**: Rust package manager with dual compilation targets (CLI + WASM)
- **Project-local configuration**: rust-toolchain.toml and .cargo/config.toml

### Planned Frontend Technologies 📋
- **React + TypeScript**: Modern web UI with type safety and retro-CRT theming
- **Vite**: Fast build tool and development server with WASM integration
- **Styled Components**: Dynamic theming system for CRT effects
- **npm**: JavaScript package management

## 📁 Current Project Structure

```
├── .kiro/                              # Kiro IDE configuration and comprehensive specs
│   ├── hooks/                         # Development automation hooks
│   ├── specs/frankenstein-soul-collector/  # Complete project specifications
│   │   ├── requirements.md            # 7 major requirements with 37 acceptance criteria
│   │   ├── design.md                  # Detailed architecture, data models, and component design
│   │   └── tasks.md                   # Complete implementation roadmap (37 tasks in 14 phases)
│   └── steering/                      # Comprehensive development guidelines
│       ├── aesthetic-guide.md         # Necro-CRT theme system with mandatory CRT effects
│       ├── ffi-protocol.md           # Strict Rust-WASM-TypeScript integration protocol
│       ├── product.md                # Product overview and target user personas
│       ├── project-config.md         # Project-local development environment setup
│       ├── structure.md              # Independent project organization and naming conventions
│       └── tech.md                   # Technology stack, dependencies, and build commands
├── soul-core-cli/                     # ✅ IMPLEMENTED: Independent Rust CLI project
│   ├── src/
│   │   ├── lib.rs                    # ✅ Library entry point and WASM exports
│   │   ├── main.rs                   # ✅ CLI application entry point
│   │   ├── metrics/                  # 🚧 System metrics collection modules
│   │   │   ├── mod.rs               # Module definitions and exports
│   │   │   ├── cpu.rs               # CPU metrics collection
│   │   │   ├── memory.rs            # Memory metrics collection
│   │   │   ├── disk.rs              # Disk usage and I/O metrics
│   │   │   ├── network.rs           # Network interface metrics
│   │   │   ├── gpu.rs               # GPU usage and memory stats
│   │   │   └── system_info.rs       # System information collection
│   │   ├── process/                  # 🚧 Process monitoring and alerting
│   │   │   ├── mod.rs               # Process monitoring interface
│   │   │   ├── monitor.rs           # Process metrics collection
│   │   │   ├── alerts.rs            # High usage alert generation
│   │   │   └── thresholds.rs        # Configurable threshold system
│   │   ├── logging/                  # 🚧 Structured logging system
│   │   │   ├── mod.rs               # Logging interface and MetricLogger
│   │   │   ├── logger.rs            # Log formatting and output
│   │   │   ├── config.rs            # Log configuration management
│   │   │   └── rotation.rs          # Log rotation and cleanup
│   │   └── cli/                      # 🚧 Command-line interface implementation
│   │       ├── mod.rs               # CLI module exports
│   │       ├── runner.rs            # Command execution logic
│   │       ├── display.rs           # Terminal output formatting
│   │       └── output.rs            # Output format handling
│   ├── pkg/                          # ✅ Generated WASM package
│   │   ├── soul_core.js             # JavaScript WASM bindings
│   │   ├── soul_core_bg.wasm        # WebAssembly binary
│   │   ├── soul_core.d.ts           # TypeScript definitions
│   │   └── package.json             # NPM package configuration
│   ├── Cargo.toml                    # ✅ Dual compilation targets (CLI + WASM)
│   ├── rust-toolchain.toml           # ✅ Rust version pinning
│   ├── .cargo/config.toml            # ✅ Project-local Cargo configuration
│   └── README.md                     # ✅ CLI-specific documentation
├── .prompts/                          # Initial project prompts and documentation
├── LICENSE                            # MIT License for open source distribution
└── README.md                         # This comprehensive project overview
```

### Implementation Status Legend
- ✅ **Implemented**: Fully functional and tested
- 🚧 **In Development**: Structure exists, implementation in progress
- 📋 **Planned**: Specified but not yet implemented

### Specification Highlights

The project includes **over 2,500 lines of detailed specifications** covering:

- **Requirements Engineering**: 7 major requirements broken down into 37 specific, testable acceptance criteria
- **Architecture Design**: Independent project structure supporting both CLI distribution and web integration  
- **Implementation Roadmap**: 37 tasks organized into 14 phases with clear dependencies and requirements mapping
- **FFI Protocol**: Comprehensive rules for type-safe Rust-WASM-TypeScript communication using wasm-bindgen and serde
- **Necro-CRT Theme System**: Complete aesthetic guidelines with scanlines, phosphor glow, and glitch effects for both Retro Green and Kiro Purple Ghost themes
- **Development Standards**: Project-local configuration, naming conventions, and code organization patterns
- **Performance Guidelines**: WASM optimization, React component memoization, and efficient polling strategies
- **Testing Strategy**: Unit, integration, and performance testing approaches for both Rust and TypeScript components

### Planned Web Interface Structure

```
├── soul-collector-web/        # Web interface project (planned)
│   ├── wasm-bridge/          # TypeScript WASM bridge layer
│   │   ├── src/
│   │   │   ├── index.ts      # Main bridge interface
│   │   │   ├── types.ts      # TypeScript type definitions matching Rust structs
│   │   │   └── wasm-loader.ts # WASM module initialization and callbacks
│   │   ├── package.json      # Bridge-specific dependencies
│   │   └── tsconfig.json     # TypeScript configuration with WASM imports
│   ├── ui/                   # React frontend application
│   │   ├── src/
│   │   │   ├── components/   # React UI components
│   │   │   │   ├── metrics/  # System metrics display components
│   │   │   │   ├── process/  # Process monitoring components
│   │   │   │   ├── themes/   # CRT theme system components
│   │   │   │   └── common/   # Shared UI components
│   │   │   ├── hooks/        # Custom React hooks for WASM integration
│   │   │   ├── styles/       # Theme definitions and CRT effects
│   │   │   └── App.tsx       # Main application component
│   │   ├── package.json      # React dependencies
│   │   ├── vite.config.ts    # Vite build configuration with WASM support
│   │   └── .nvmrc           # Node.js version pinning
│   ├── package.json          # Root web project configuration
│   └── README.md             # Web interface documentation
└── docs/                     # Additional documentation (planned)
```

## 🤝 Contributing

We welcome contributors to help implement this haunting system monitoring application! Since this project is in the specification phase, there are excellent opportunities to be involved from the ground up.

### How to Contribute

#### 1. Review the Specifications
- **Requirements**: Read `.kiro/specs/frankenstein-soul-collector/requirements.md` for 7 major requirements with 37 acceptance criteria
- **Architecture**: Study `.kiro/specs/frankenstein-soul-collector/design.md` for component design and data models
- **Implementation**: Check `.kiro/specs/frankenstein-soul-collector/tasks.md` for the complete 37-task roadmap

#### 2. Choose an Implementation Task
The project is organized into **37 specific tasks across 14 major phases**:

**Core Infrastructure (Phases 1-5)**
- **Phase 1**: Independent CLI project setup (Task 1)
- **Phase 2**: Core system metrics collection (Tasks 2.1-2.4) 
- **Phase 3**: Process monitoring and alerting (Tasks 3.1-3.3)
- **Phase 4**: CLI interface and logging (Tasks 4.1-4.3)
- **Phase 5**: WASM compilation with FFI protocol (Tasks 5.1-5.3)

**Web Interface (Phases 6-9)**
- **Phase 6**: Web project structure (Task 6)
- **Phase 7**: TypeScript WASM bridge (Tasks 7.1-7.4)
- **Phase 8**: React application setup (Tasks 8.1-8.4)
- **Phase 9**: Theme-aware UI components (Tasks 9.1-9.3)

**Advanced Features (Phases 10-12)**
- **Phase 10**: Process monitoring UI (Tasks 10.1-10.3)
- **Phase 11**: Log viewer and export (Tasks 11.1-11.2)
- **Phase 12**: WASM-React integration (Tasks 12.1-12.3)

**Finalization (Phases 13-14)**
- **Phase 13**: Documentation and distribution (Tasks 13.1-13.2)
- **Phase 14**: Final integration and optimization (Tasks 14.1-14.3)

#### 3. Follow Development Guidelines
- **Project Structure**: See `.kiro/steering/structure.md` for independent project organization and naming conventions
- **Technology Stack**: Review `.kiro/steering/tech.md` for Rust, WASM, and React dependencies
- **Necro-CRT Theming**: Follow `.kiro/steering/aesthetic-guide.md` for consistent scanlines, glitch effects, and theme switching
- **FFI Protocol**: Adhere to `.kiro/steering/ffi-protocol.md` for type-safe Rust-WASM-TypeScript communication
- **Project Configuration**: Use `.kiro/steering/project-config.md` for project-local tools and reproducible builds

### Development Workflow
1. **Pick a Task**: Choose from the 37 tasks in `tasks.md` (we recommend starting with Task 1)
2. **Create Branch**: `feature/task-X-description` (e.g., `feature/task-1-independent-cli-project-setup`)
3. **Follow Guidelines**: Implement according to the steering documents in `.kiro/steering/`
4. **Test Implementation**: Ensure code meets the specific acceptance criteria listed for each task
5. **Submit PR**: Include task completion checklist and testing details

### Code Standards (Future Implementation)
- **Rust**: Follow `rustfmt` and `clippy` recommendations, use `Result<T, E>` pattern, implement proper WASM exports with serde serialization
- **TypeScript**: Strict type checking, project-local ESLint/Prettier, structured error handling for WASM calls using `handleWasmCall` wrapper
- **React**: All components must support instant theme switching between Retro Green and Kiro Purple Ghost with mandatory CRT effects (scanlines, phosphor glow, glitch animations)
- **FFI Protocol**: Use `wasm-bindgen` and `serde-wasm-bindgen` exclusively, implement JavaScript callbacks for real-time events, follow strict type-safe communication rules
- **Project Configuration**: Use project-local tools only (no global dependencies), pin exact versions, support independent project distribution

### Getting Started as a Contributor
```bash
# 1. Fork and clone the repository
git clone https://github.com/your-username/kiro-soul-collector.git
cd kiro-soul-collector

# 2. Set up the development environment
cd soul-core-cli
cargo build  # Build the CLI project
wasm-pack build --target web --features wasm  # Build WASM module

# 3. Read the comprehensive specifications
cat .kiro/specs/frankenstein-soul-collector/requirements.md  # 7 requirements, 37 criteria
cat .kiro/specs/frankenstein-soul-collector/design.md       # Architecture and data models
cat .kiro/specs/frankenstein-soul-collector/tasks.md        # 37 implementation tasks

# 4. Review development guidelines
cat .kiro/steering/ffi-protocol.md      # Rust-WASM-TypeScript integration rules
cat .kiro/steering/aesthetic-guide.md   # Necro-CRT theme system requirements
cat .kiro/steering/project-config.md    # Project-local development setup

# 5. Pick a task to work on (Tasks 2-4 are ready for implementation)
# Task 2: Implement core system metrics collection
# Task 3: Add process monitoring and alerting system  
# Task 4: Complete CLI interface and logging system

# 6. Create your feature branch
git checkout -b feature/task-2-system-metrics-collection

# 7. Begin implementation following the steering guidelines
# The module structure is already in place in soul-core-cli/src/
```

## 📋 Development Status

This project is in **active development** with core infrastructure complete and feature implementation underway.

### Completed ✅
- **Task 1 Complete**: Independent CLI project structure with dual compilation targets
- **CPU Metrics Collection**: Fully functional per-core usage monitoring with sysinfo integration
- **Memory Metrics Collection**: Complete RAM and swap statistics with usage calculations and pressure levels
- **CLI Display System**: Colored terminal output with progress bars and formatted tables
- **WASM Build Pipeline**: Functional WebAssembly compilation with TypeScript definitions
- **Basic CLI Commands**: Working snapshot command with JSON and table output formats
- **Comprehensive Requirements**: 7 major requirements with 37 detailed acceptance criteria covering all system aspects
- **Detailed Architecture Design**: Component diagrams, data models, independent project structure, and integration patterns
- **Complete Implementation Roadmap**: 37 specific tasks organized into 14 phases with clear dependencies
- **Comprehensive Development Guidelines**: 7 steering documents covering FFI protocol, theme system, project configuration, and code organization
- **FFI Protocol Specification**: Detailed Rust-WASM-TypeScript integration rules using wasm-bindgen and serde
- **Project-Local Configuration**: Reproducible development environment with version pinning and no global dependencies
- **Module Architecture**: Complete module structure for metrics, process monitoring, logging, and CLI
- **MIT License**: Open source distribution ready

### In Progress 🚧
- **Task 2**: Core system metrics collection - *CPU/memory complete, disk/network/GPU modules need implementation*
- **Task 3**: Process monitoring and alerting system - *data structures ready, collection logic needed*
- **Task 4**: CLI interface and logging system - *snapshot working, monitor command and logging need completion*

### Next Up 🚀
- **Task 5**: Complete WASM compilation with FFI protocol compliance
- **Task 6**: Set up web project structure with TypeScript bridge
- **Task 7**: Implement React application with Necro-CRT theme system

### Implementation Phases (37 Total Tasks)

#### Phase 1: Independent CLI Project Setup (Task 1)
- **Task 1**: Set up soul-core-cli/ as standalone Rust project with dual compilation targets (CLI binary + WASM library)

#### Phase 2: Core System Metrics (Tasks 2-4)  
- **Task 2**: Implement comprehensive system metrics collection (CPU, memory, disk, network, GPU, system info)
- **Task 3**: Add process monitoring with configurable resource thresholds and high usage alerts
- **Task 4**: Build CLI interface with real-time display, JSON logging, and structured output

#### Phase 3: WASM Integration (Task 5)
- **Task 5**: Implement WASM compilation with strict FFI protocol compliance and JavaScript callbacks

#### Phase 4: Web Project Structure (Tasks 6-8)
- **Task 6**: Set up soul-collector-web/ with independent wasm-bridge/ and ui/ subdirectories
- **Task 7**: Build TypeScript WASM bridge with proper error handling and resource management
- **Task 8**: Create React application with Necro-CRT theme system and VS Code workspace configuration

#### Phase 5: Theme-Aware UI Components (Tasks 9-13)
- **Tasks 9-13**: Implement CPU, memory, disk, network, GPU, and process monitoring components with consistent CRT styling and theme integration

#### Phase 6: Final Integration (Task 14)
- **Task 14**: Cross-project optimization, comprehensive error handling, and testing with project-local tools

**Current Focus**: Contributors should work on **Tasks 2-4** - completing the core system functionality:

**Task 2**: Core system metrics collection (**Partially Complete**)
- ✅ CPU metrics: Fully implemented with per-core usage and frequency detection
- ✅ Memory metrics: Complete RAM and swap statistics with pressure calculation
- 🚧 Disk metrics: Module structure ready, needs full sysinfo integration
- 🚧 Network metrics: Interface detection implemented, needs traffic statistics
- 🚧 GPU metrics: Framework in place, needs platform-specific implementation
- ✅ System info: OS, hostname, uptime, and architecture collection working

**Task 3**: Process monitoring and alerting (**Ready for Implementation**)
- 🚧 Process metrics: Data structures defined, needs sysinfo process enumeration
- 🚧 Threshold system: Configuration framework ready, needs validation logic
- 🚧 Alert generation: Alert structures defined, needs threshold checking

**Task 4**: CLI interface and logging (**Partially Complete**)
- ✅ Snapshot command: Fully functional with table and JSON output
- 🚧 Monitor command: Structure exists, needs real-time loop implementation
- 🚧 Logging system: Framework ready, needs file output and rotation
- ✅ Display formatting: Colored terminal output with progress bars working

**Implementation Priority**: CPU and memory metrics are production-ready. Focus on completing disk/network collection, then process monitoring.

See `.kiro/specs/frankenstein-soul-collector/tasks.md` for detailed task descriptions and acceptance criteria.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🎯 Vision

The Frankenstein Soul Collector will represent the fusion of modern system monitoring capabilities with the nostalgic aesthetics of retro computing. It's being designed for developers, system administrators, and anyone who appreciates the haunting beauty of green phosphor displays and the satisfying click of mechanical keyboards echoing through dimly lit server rooms.

This project aims to bridge the gap between high-performance system monitoring and immersive user experience, creating a tool that is both functionally powerful and aesthetically captivating.

### Target Users
- **System Administrators**: Monitoring server health with comprehensive metrics
- **Developers**: Integrating monitoring into scripts and automation workflows  
- **Retro Computing Enthusiasts**: Users who appreciate authentic CRT terminal aesthetics
- **Performance Engineers**: Analyzing system resource usage and process behavior

### Core Philosophy
*"In the depths of system metrics, we find the soul of the machine."*

The application will treat system monitoring as a form of digital necromancy—bringing life and meaning to raw performance data through haunting visualizations and immersive retro-CRT aesthetics.