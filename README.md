# 👻 Frankenstein Soul Collector: Data-Mancy Bridge

A haunting system monitoring application that will bridge high-performance Rust system metrics collection with a retro-CRT styled web interface. Experience the dark art of data-mancy through both command-line tools and an immersive web UI.

> **⚠️ Project Status**: This project is currently in the **specification and design phase**. No implementation code exists yet. All features listed below are planned for development.

## ✨ Planned Features

- **Real-time System Monitoring**: Comprehensive CPU, memory, disk, network, GPU, and process metrics
- **Dual Interface**: Standalone CLI tool for automation + WebAssembly-powered React frontend  
- **Retro-CRT Aesthetic**: Haunting terminal styling with scanlines, glitch effects, and phosphor glow
- **Theme System**: Switch between Retro Green and Kiro Purple Ghost themes
- **High Performance**: Rust core with WASM compilation for efficient web integration
- **Process Alerts**: Configurable resource usage monitoring and alerting
- **Structured Logging**: JSON output for integration with monitoring systems

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Rust Core     │───▶│  WASM Bridge     │───▶│   React UI      │
│  (soul-core-rs) │    │ (wasm-bridge-ts) │    │(soul-collector- │
│                 │    │                  │    │       ui)       │
│ • System Metrics│    │ • FFI Protocol   │    │ • CRT Themes    │
│ • CLI Tool      │    │ • Type Safety    │    │ • Real-time UI  │
│ • Process Mon.  │    │ • Error Handling │    │ • Visualizations│
└─────────────────┘    └──────────────────┘    └─────────────────┘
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

# Explore the project specifications
ls .kiro/specs/frankenstein-soul-collector/
# - requirements.md (detailed requirements)
# - design.md (architecture and design)
# - tasks.md (implementation roadmap)

# Review development guidelines
ls .kiro/steering/
# - tech.md (technology stack)
# - structure.md (project organization)
# - aesthetic-guide.md (UI/UX guidelines)
# - ffi-protocol.md (Rust-WASM-TypeScript integration)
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

### Requirements & Design
- **7 Major Requirements** with detailed acceptance criteria covering system monitoring, CLI interface, web UI, theming, WASM integration, logging, and process monitoring
- **Detailed Architecture Design** with component diagrams, data models, and integration patterns
- **37 Implementation Tasks** organized into 12 phases with clear dependencies and requirements mapping

### Development Guidelines  
- **FFI Protocol**: Strict rules for type-safe Rust-WASM-TypeScript communication
- **Theme System**: Complete Necro-CRT aesthetic guidelines with scanlines, glitch effects, and phosphor glow
- **Code Organization**: Naming conventions, file structure, and import/export patterns
- **Project Configuration**: Reproducible development environment setup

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
├── .kiro/                              # Kiro IDE configuration and specs
│   ├── hooks/                         # Development automation hooks
│   ├── specs/frankenstein-soul-collector/  # Project specifications
│   │   ├── requirements.md            # Detailed requirements (7 major requirements)
│   │   ├── design.md                  # Architecture and component design
│   │   └── tasks.md                   # Implementation roadmap (37 tasks)
│   └── steering/                      # AI assistant guidance documents
│       ├── aesthetic-guide.md         # Necro-CRT theme system guidelines
│       ├── ffi-protocol.md           # Rust-WASM-TypeScript integration rules
│       ├── product.md                # Product overview and target users
│       ├── project-config.md         # Development environment setup
│       ├── structure.md              # Code organization patterns
│       └── tech.md                   # Technology stack and commands
├── .prompts/                          # Initial project prompts
├── LICENSE                            # MIT License
└── README.md                         # This file
```

### Planned Implementation Structure

```
├── soul-core-rs/            # Rust system monitoring core (not implemented)
├── wasm-bridge-ts/          # TypeScript WASM bridge (not implemented)  
├── soul-collector-ui/       # React frontend (not implemented)
└── docs/                    # Additional documentation (not implemented)
```

## 🤝 Contributing

We welcome contributors to help implement this haunting system monitoring application! Since this project is in the specification phase, there are excellent opportunities to be involved from the ground up.

### How to Contribute

#### 1. Review the Specifications
- Read `.kiro/specs/frankenstein-soul-collector/requirements.md` for detailed requirements
- Study `.kiro/specs/frankenstein-soul-collector/design.md` for architecture understanding  
- Check `.kiro/specs/frankenstein-soul-collector/tasks.md` for the implementation roadmap

#### 2. Choose an Implementation Task
The project is organized into 37 specific tasks across 12 major phases:
- **Phase 1-5**: Rust core system metrics collection
- **Phase 6-7**: WASM bridge and TypeScript integration
- **Phase 8-12**: React UI with retro-CRT theming

#### 3. Follow Development Guidelines
- **Code Organization**: See `.kiro/steering/structure.md` for naming conventions and file organization
- **Technology Stack**: Review `.kiro/steering/tech.md` for required dependencies and commands
- **Theme System**: Follow `.kiro/steering/aesthetic-guide.md` for consistent CRT styling
- **FFI Protocol**: Adhere to `.kiro/steering/ffi-protocol.md` for Rust-WASM-TypeScript integration
- **Project Config**: Use `.kiro/steering/project-config.md` for reproducible development setup

### Development Workflow
1. **Pick a Task**: Choose from the 37 tasks in `tasks.md`
2. **Create Branch**: `feature/task-X-description` (e.g., `feature/task-1-rust-project-setup`)
3. **Follow Guidelines**: Implement according to the steering documents
4. **Test Implementation**: Ensure code meets the acceptance criteria
5. **Submit PR**: Include task completion checklist and testing details

### Code Standards (Future Implementation)
- **Rust**: Follow `rustfmt` and `clippy` recommendations, use `Result<T, E>` pattern
- **TypeScript**: Strict type checking, follow ESLint rules, use proper error handling
- **React**: All components must support both Retro Green and Kiro Purple Ghost themes
- **FFI**: Use `wasm-bindgen` and `serde-wasm-bindgen` for all Rust-JavaScript communication

### Getting Started as a Contributor
```bash
# 1. Fork and clone the repository
git clone https://github.com/your-username/kiro-soul-collector.git
cd kiro-soul-collector

# 2. Read the specifications
cat .kiro/specs/frankenstein-soul-collector/requirements.md
cat .kiro/specs/frankenstein-soul-collector/tasks.md

# 3. Pick your first task (we recommend starting with Task 1)
# Task 1: Set up Rust core project structure and dependencies

# 4. Create your feature branch
git checkout -b feature/task-1-rust-project-setup

# 5. Begin implementation following the guidelines
```

## 📋 Development Status

This project is in the **specification and planning phase**. Implementation has not yet begun.

### Completed ✅
- **Project Specifications**: Comprehensive requirements document with 7 major requirements and 37 acceptance criteria
- **Architecture Design**: Detailed component design with data models, interfaces, and integration patterns
- **Implementation Roadmap**: 12 major phases broken down into 37 specific implementation tasks
- **Development Guidelines**: Complete steering guides for consistent implementation across all components
- **FFI Protocol**: Detailed Rust-WASM-TypeScript integration specifications
- **Theme System**: Comprehensive Necro-CRT aesthetic guidelines with two theme variants
- **MIT License**: Open source distribution ready

### Ready for Implementation 🚀
- **Task 1**: Set up Rust core project structure and dependencies
- **Task 2**: Implement core system metrics collection (CPU, memory, disk, network, GPU)
- **Task 3**: Add process monitoring and alerting system
- **Task 4**: Implement CLI interface and logging system
- **Task 5**: Implement WASM compilation and exports

### Implementation Phases (37 Total Tasks)

#### Phase 1: Rust Core Foundation (Tasks 1-5)
- **Task 1**: Set up Rust project structure and dependencies
- **Task 2**: Implement core system metrics collection (CPU, memory, disk, network, GPU)
- **Task 3**: Add process monitoring and alerting system  
- **Task 4**: Implement CLI interface and logging system
- **Task 5**: Implement WASM compilation and exports

#### Phase 2: WASM Bridge (Tasks 6-7)  
- **Task 6**: Build TypeScript WASM bridge layer
- **Task 7**: Create React application structure and theme system

#### Phase 3: UI Components (Tasks 8-12)
- **Task 8**: Implement core UI components for metrics display
- **Task 9**: Implement process monitoring and alert UI
- **Task 10**: Build log viewer and data export features
- **Task 11**: Integrate WASM bridge with React components
- **Task 12**: Final integration and optimization

**Next Step**: Contributors should start with **Task 1** - setting up the Rust core project structure. See `.kiro/specs/frankenstein-soul-collector/tasks.md` for detailed task descriptions and acceptance criteria.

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