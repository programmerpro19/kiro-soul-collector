# 👻 Frankenstein Soul Collector

A haunting system monitoring application that bridges high-performance Rust system metrics collection with a retro-CRT styled web interface. Experience the dark art of data-mancy through both command-line tools and an immersive web UI.

## ✨ Features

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

### Prerequisites

- **Rust** (stable toolchain with `wasm32-unknown-unknown` target)
- **Node.js** 18.17.0+ (see `.nvmrc`)
- **wasm-pack** for building WebAssembly modules

### Development Setup

```bash
# Clone the repository
git clone https://github.com/programmerpro19/kiro-soul-collector.git
cd kiro-soul-collector

# Use project Node.js version
nvm use

# Install dependencies (when implemented)
npm ci

# Build Rust WASM module (when implemented)
wasm-pack build --target web --out-dir pkg

# Start development server (when implemented)
npm run dev
```

### CLI Usage (Planned)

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

## 🎨 Themes

### Retro Green
Classic matrix-style green phosphor display with authentic CRT scanlines and glow effects.

### Kiro Purple Ghost
Haunting purple theme with enhanced glitch effects and spectral aesthetics.

## 🛠️ Technology Stack

### Core Technologies
- **Rust**: High-performance system metrics collection
- **WebAssembly**: Rust-to-web compilation target
- **React + TypeScript**: Modern web UI with type safety
- **wasm-bindgen**: Rust-JavaScript FFI bindings

### Key Dependencies
- **sysinfo**: Cross-platform system information
- **tokio**: Async runtime for concurrent operations
- **serde**: Serialization framework
- **Vite**: Fast build tool and dev server

## 📁 Project Structure

```
├── .kiro/                    # Kiro IDE configuration and specs
│   ├── specs/               # Project specifications
│   └── steering/            # AI assistant guidance
├── soul-core-rs/            # Rust system monitoring core (planned)
├── wasm-bridge-ts/          # TypeScript WASM bridge (planned)
├── soul-collector-ui/       # React frontend (planned)
├── LICENSE                  # MIT License
└── README.md               # This file
```

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

### Development Workflow
1. Create a feature branch from `main`
2. Follow the project's coding standards (see `.kiro/steering/`)
3. Ensure all tests pass
4. Submit a pull request with a clear description

### Branch Naming
- Features: `feature/description`
- Bug fixes: `bugfix/description`
- Releases: `release/version-number`

### Code Standards
- **Rust**: Follow `rustfmt` and `clippy` recommendations
- **TypeScript**: Use strict type checking and ESLint rules
- **Themes**: All components must support both theme variants
- **FFI**: Follow the established Rust-WASM-TypeScript protocol

## 📋 Development Status

This project is in active development. Current phase:

- ✅ Project specifications and architecture design
- ✅ Comprehensive steering guides for consistent implementation
- ✅ MIT license for open source distribution
- 🚧 Rust core implementation (upcoming)
- 🚧 WASM bridge development (upcoming)
- 🚧 React UI with CRT themes (upcoming)

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🎯 Vision

The Frankenstein Soul Collector represents the fusion of modern system monitoring capabilities with the nostalgic aesthetics of retro computing. It's designed for developers, system administrators, and anyone who appreciates the haunting beauty of green phosphor displays and the satisfying click of mechanical keyboards echoing through dimly lit server rooms.

*"In the depths of system metrics, we find the soul of the machine."*