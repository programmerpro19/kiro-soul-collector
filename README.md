# 👻 Frankenstein Soul Collector: Data-Mancy Bridge

A haunting system monitoring application that bridges high-performance Rust system metrics collection with a retro-CRT styled web interface. Experience the dark art of data-mancy through both command-line tools and an immersive web UI.

> **⚠️ Project Status**: This project is currently in the **specification and design phase**. No implementation code exists yet. All features listed below are planned for development based on comprehensive specifications.
> 
> **📋 Specifications Complete**: The project includes **over 2,500 lines of detailed specifications** covering requirements, architecture, implementation tasks, and development guidelines.
> 
> **🚀 Ready for Implementation**: All design work is complete with 37 specific implementation tasks, comprehensive FFI protocol, theme system specifications, and project structure guidelines.

## ✨ Planned Features

- **Real-time System Monitoring**: Comprehensive CPU, memory, disk, network, GPU, and process metrics
- **Dual Interface**: Standalone CLI tool for automation + WebAssembly-powered React frontend  
- **Retro-CRT Aesthetic**: Haunting terminal styling with scanlines, glitch effects, and phosphor glow
- **Theme System**: Switch between Retro Green and Kiro Purple Ghost themes
- **High Performance**: Rust core with WASM compilation for efficient web integration
- **Process Alerts**: Configurable resource usage monitoring and alerting
- **Structured Logging**: JSON output for integration with monitoring systems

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

> **Note**: This project is in the specification phase. The setup instructions below are for contributors who want to work on the implementation.

### Prerequisites for Development

- **Rust** (stable toolchain with `wasm32-unknown-unknown` target) - *for future implementation*
- **Node.js** 18.17.0+ - *for future frontend development*
- **wasm-pack** - *for building WebAssembly modules*

### Current Repository Setup

```bash
# Clone the repository
git clone https://github.com/programmerpro19/kiro-soul-collector.git
cd kiro-soul-collector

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
# - product.md (product overview and target users)
# - documentation-sources.md (official documentation references)
```

### Planned CLI Usage (Future Implementation)

```bash
# Build CLI tool
cargo build --release

# Monitor system metrics
cargo run -- monitor --interval 1000

# Generate JSON logs
cargo run -- monitor --output json --file system.log

# Set resource alerts
cargo run -- monitor --cpu-threshold 80 --memory-threshold 90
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

### Core Technologies (Planned)
- **Rust**: High-performance system metrics collection core
- **WebAssembly (WASM)**: Rust compilation target for web integration
- **React + TypeScript**: Modern web UI with type safety and retro-CRT theming
- **wasm-bindgen**: Rust-WASM-JavaScript FFI bindings

### Key Dependencies (Planned)
- **sysinfo**: Cross-platform system information collection
- **clap**: Command-line argument parsing for CLI interface
- **tokio**: Asynchronous runtime for concurrent operations
- **serde**: Serialization/deserialization framework
- **console**: Terminal styling and formatting
- **Vite**: Fast build tool and development server
- **Styled Components**: Dynamic theming system for CRT effects

### Build Tools (Planned)
- **wasm-pack**: Build tool for generating WASM packages
- **Cargo**: Rust package manager and build system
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
├── .prompts/                          # Initial project prompts and documentation
├── LICENSE                            # MIT License for open source distribution
└── README.md                         # This comprehensive project overview
```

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

### Planned Implementation Structure

```
├── soul-core-cli/              # Independent Rust CLI project (not implemented)
│   ├── src/
│   │   ├── main.rs            # CLI binary entry point
│   │   ├── lib.rs             # Library interface and WASM exports
│   │   ├── metrics/           # System metrics collection modules
│   │   ├── process/           # Process monitoring and alerting
│   │   ├── logging/           # Structured logging system
│   │   └── cli/               # Command-line interface implementation
│   ├── Cargo.toml            # Dual compilation targets (CLI + WASM)
│   └── README.md             # CLI-specific documentation
├── soul-collector-web/        # Web interface project (not implemented)
│   ├── wasm-bridge/          # TypeScript WASM bridge layer
│   │   ├── src/
│   │   │   ├── index.ts      # Main bridge interface
│   │   │   ├── types.ts      # TypeScript type definitions
│   │   │   └── wasm-loader.ts # WASM module initialization
│   │   └── package.json      # Bridge-specific dependencies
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
│   │   └── package.json      # React dependencies
│   └── README.md             # Web interface documentation
└── docs/                     # Additional documentation (not implemented)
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

# 2. Read the comprehensive specifications
cat .kiro/specs/frankenstein-soul-collector/requirements.md  # 7 requirements, 37 criteria
cat .kiro/specs/frankenstein-soul-collector/design.md       # Architecture and data models
cat .kiro/specs/frankenstein-soul-collector/tasks.md        # 37 implementation tasks

# 3. Review development guidelines
cat .kiro/steering/ffi-protocol.md      # Rust-WASM-TypeScript integration rules
cat .kiro/steering/aesthetic-guide.md   # Necro-CRT theme system requirements
cat .kiro/steering/project-config.md    # Project-local development setup

# 4. Pick your first task (we recommend starting with Task 1)
# Task 1: Set up independent soul-core-cli/ Rust project with dual compilation targets

# 5. Create your feature branch
git checkout -b feature/task-1-independent-cli-project-setup

# 6. Begin implementation following the steering guidelines
```

## 📋 Development Status

This project is in the **specification and planning phase**. Implementation has not yet begun.

### Completed ✅
- **Comprehensive Requirements**: 7 major requirements with 37 detailed acceptance criteria covering all system aspects
- **Detailed Architecture Design**: Component diagrams, data models, independent project structure, and integration patterns
- **Complete Implementation Roadmap**: 37 specific tasks organized into 14 phases with clear dependencies
- **Comprehensive Development Guidelines**: 5 steering documents covering FFI protocol, theme system, project configuration, and code organization
- **FFI Protocol Specification**: Detailed Rust-WASM-TypeScript integration rules using wasm-bindgen and serde
- **Necro-CRT Theme System**: Complete aesthetic guidelines for Retro Green and Kiro Purple Ghost themes with mandatory CRT effects
- **Project-Local Configuration**: Reproducible development environment with version pinning and no global dependencies
- **MIT License**: Open source distribution ready

### Ready for Implementation 🚀
- **Task 1**: Set up Rust core project structure and dependencies
- **Task 2**: Implement core system metrics collection (CPU, memory, disk, network, GPU)
- **Task 3**: Add process monitoring and alerting system
- **Task 4**: Implement CLI interface and logging system
- **Task 5**: Implement WASM compilation and exports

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

**Next Step**: Contributors should start with **Task 1** - setting up the independent `soul-core-cli/` Rust project with dual compilation targets (CLI binary + WASM library). This task includes:
- Creating standalone Rust project structure with `src/` directory and module organization
- Configuring Cargo.toml with dual compilation targets (cdylib for WASM, rlib for native, bin for CLI)
- Adding CLI dependencies (sysinfo, clap, serde, tokio, console) and optional WASM dependencies with feature flags
- Setting up rust-toolchain.toml and .cargo/config.toml for project-local configuration
- Creating README.md with CLI installation and usage instructions

**Implementation Priority**: The 37 tasks are designed to be implemented sequentially, with each phase building on the previous ones. Task 1 is the foundation that enables all subsequent development.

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