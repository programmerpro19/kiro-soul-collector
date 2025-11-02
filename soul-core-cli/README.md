# Soul Core CLI - System Monitoring Tool

A high-performance system monitoring CLI tool written in Rust that collects comprehensive system metrics including CPU, memory, disk, network, GPU, and process information. The tool can operate as a standalone CLI application or be compiled to WebAssembly for web integration.

## Current Status

🚧 **This project is under active development** 🚧

### Implemented Features
- ✅ **Project Structure**: Complete Rust project setup with CLI and WASM compilation targets
- ✅ **Command Interface**: CLI argument parsing with `monitor` and `snapshot` commands
- ✅ **WASM Compilation**: WebAssembly build configuration and FFI bindings
- ✅ **Type Definitions**: Complete data structures for all metric types
- ✅ **Error Handling**: Comprehensive error types with WASM-compatible conversion

### In Development
- 🔄 **Metrics Collection**: System metrics gathering implementation (CPU, memory, disk, network, GPU)
- 🔄 **Process Monitoring**: Individual process tracking and resource usage alerts
- 🔄 **CLI Display**: Terminal output formatting and real-time monitoring
- 🔄 **Structured Logging**: JSON-formatted logs with configurable rotation

### Planned Features
- 📋 **Cross-Platform Support**: Full Windows, macOS, and Linux compatibility
- 📋 **Performance Optimization**: Efficient system API usage with minimal overhead
- 📋 **Web Integration**: Complete WASM module for React frontend integration

## Installation

### Development Build

```bash
# Clone the repository
git clone https://github.com/your-org/frankenstein-soul-collector.git
cd frankenstein-soul-collector/soul-core-cli

# Build the CLI tool
cargo build --release

# Run directly
cargo run -- monitor --help
```

### Future Releases

- **From crates.io**: `cargo install soul-core-cli` (planned)
- **Pre-built Binaries**: Available from releases page (planned)

## Usage

### Current CLI Interface

The CLI interface is implemented with command parsing but metrics collection is still in development:

```bash
# Run the monitor command (shows configuration, metrics collection in progress)
cargo run -- monitor --interval 1000 --format table

# Run the snapshot command (shows configuration, implementation in progress)
cargo run -- snapshot --format json --processes

# View help for available options
cargo run -- monitor --help
cargo run -- snapshot --help
```

### Planned Usage (Implementation in Progress)

```bash
# Monitor every 5 seconds with process information
soul-collector monitor --interval 5000 --processes

# Set custom thresholds for alerts
soul-collector monitor --processes --cpu-threshold 75 --memory-threshold 85

# Output to JSON file
soul-collector monitor --format json --output metrics.log

# Take a single snapshot
soul-collector snapshot --processes --format json
```

### Command Options

#### Monitor Command

- `--interval, -i`: Monitoring interval in milliseconds (default: 1000)
- `--format, -f`: Output format - table, json (default: table)
- `--output, -o`: Output file path for logging (optional)
- `--processes, -p`: Enable process monitoring
- `--cpu-threshold`: CPU usage threshold for alerts (default: 80%)
- `--memory-threshold`: Memory usage threshold for alerts (default: 90%)

#### Snapshot Command

- `--format, -f`: Output format - table, json (default: table)
- `--processes, -p`: Include process information

## Data Structures

### SystemMetrics Type Definition

The complete metrics structure is defined and ready for implementation:

```rust
pub struct SystemMetrics {
    pub timestamp: u64,
    pub cpu_usage: Vec<f32>,
    pub memory: MemoryMetrics,
    pub disk: Vec<DiskMetrics>,
    pub network: Vec<NetworkMetrics>,
    pub gpu: Option<GpuMetrics>,
    pub system_info: SystemInfo,
}
```

### Planned Output Formats

**Table Format**: Human-readable terminal display with progress bars and colors
**JSON Format**: Structured output for logging and integration

```json
{
  "timestamp": 1699123456789,
  "cpu_usage": [45.2, 38.7, 52.1, 41.9],
  "memory": {
    "total": 17179869184,
    "used": 8589934592,
    "available": 8589934592,
    "swap_total": 2147483648,
    "swap_used": 0
  },
  "disk": [...],
  "network": [...],
  "processes": [...]
}
```

## Configuration

### Environment Variables

- `RUST_LOG`: Set logging level (error, warn, info, debug)
- `SOUL_COLLECTOR_CONFIG`: Path to configuration file

### Configuration File

Create a configuration file for persistent settings:

```json
{
  "thresholds": {
    "cpu_threshold": 80.0,
    "memory_threshold": 90.0,
    "disk_threshold": 95.0
  },
  "logging": {
    "output_path": "/var/log/soul-collector.log",
    "format": "json",
    "rotation": {
      "max_size_mb": 100,
      "max_files": 5,
      "rotate_daily": true
    }
  }
}
```

## WebAssembly Compilation

The project is configured for WASM compilation with complete FFI bindings:

```bash
# Install wasm-pack (if not already installed)
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh

# Build WASM module
wasm-pack build --target web --out-dir pkg --features wasm

# Generated files are in the pkg/ directory
ls pkg/
# soul_core.js  soul_core.d.ts  soul_core_bg.wasm  package.json
```

### WASM API (Ready for Implementation)

```javascript
import init, { get_system_metrics, start_monitoring } from './pkg/soul_core.js';

async function main() {
  await init();
  
  // Get current metrics (implementation in progress)
  const metrics = get_system_metrics();
  console.log(metrics);
  
  // Start monitoring (implementation in progress)
  start_monitoring(1000); // 1 second interval
}
```

### FFI Protocol Implementation

The WASM module includes complete error handling and callback support:
- Type-safe Rust ↔ TypeScript communication
- JavaScript callback imports for real-time events
- Structured error conversion with detailed error types

## Development

### Prerequisites

- Rust 1.70+ with `wasm32-unknown-unknown` target
- For WASM builds: `wasm-pack`

### Building

```bash
# Native build
cargo build --release

# WASM build
cargo build --target wasm32-unknown-unknown --features wasm --release

# Or use wasm-pack
wasm-pack build --target web --features wasm
```

### Testing

```bash
# Run all tests
cargo test

# Run with output
cargo test -- --nocapture

# Test specific module
cargo test metrics::tests
```

### Cross-compilation

```bash
# Windows (from Linux/macOS)
cargo build --target x86_64-pc-windows-gnu --release

# macOS (from Linux)
cargo build --target x86_64-apple-darwin --release

# Linux (from macOS/Windows)
cargo build --target x86_64-unknown-linux-gnu --release
```

## Performance Goals

The Soul Collector is designed for minimal system impact:

- **Memory Usage**: Target < 10MB typical usage
- **CPU Overhead**: Target < 1% on modern systems  
- **Collection Time**: Target < 50ms per metrics collection cycle
- **WASM Bundle Size**: Target < 500KB optimized (current: ~200KB base)

## Platform Support

| Platform | Native CLI | WASM | Status |
|----------|------------|------|--------|
| Linux    | 🔄         | ✅   | In development |
| macOS    | 🔄         | ✅   | In development |
| Windows  | 📋         | ✅   | Planned |
| FreeBSD  | 📋         | ✅   | Planned |

✅ = Implemented, 🔄 = In Development, 📋 = Planned

## API Reference

### Library Usage (Ready for Implementation)

The Soul Collector can be used as a Rust library with complete type definitions:

```rust
use soul_core::{metrics, process, SoulCollectorError};

#[tokio::main]
async fn main() -> Result<(), SoulCollectorError> {
    // Collect system metrics (implementation in progress)
    let metrics = metrics::collect_system_metrics()?;
    println!("CPU Usage: {:?}", metrics.cpu_usage);
    
    // Collect process metrics (implementation planned)
    // let processes = process::collect_process_metrics()?;
    // println!("Running processes: {}", processes.len());
    
    Ok(())
}
```

### Error Handling (Implemented)

All functions use comprehensive error types with WASM compatibility:

```rust
match metrics::collect_system_metrics() {
    Ok(metrics) => println!("Metrics: {:?}", metrics),
    Err(SoulCollectorError::SystemMetricsError(msg)) => {
        eprintln!("Failed to collect metrics: {}", msg);
    },
    Err(e) => eprintln!("Other error: {}", e),
}
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow Rust naming conventions and formatting (`cargo fmt`)
- Ensure all tests pass (`cargo test`)
- Add tests for new functionality
- Update documentation for API changes
- Use `cargo clippy` for linting

## License

This project is licensed under the MIT License - see the [LICENSE](../LICENSE) file for details.

## Development Progress

### Current Version: 0.1.0-dev

**Completed:**
- ✅ Project structure and build configuration
- ✅ CLI argument parsing and command interface
- ✅ Complete type definitions for all metrics
- ✅ WASM compilation setup and FFI bindings
- ✅ Error handling with WASM compatibility
- ✅ Generated WASM package with TypeScript definitions

**In Progress:**
- 🔄 System metrics collection implementation
- 🔄 CLI display and formatting
- 🔄 Process monitoring functionality

**Next Steps:**
- 📋 Complete metrics collection for all system resources
- 📋 Implement real-time monitoring and alerts
- 📋 Add structured logging with rotation
- 📋 Cross-platform testing and optimization

## Support

- **Issues**: [GitHub Issues](https://github.com/your-org/frankenstein-soul-collector/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-org/frankenstein-soul-collector/discussions)
- **Documentation**: [Project Wiki](https://github.com/your-org/frankenstein-soul-collector/wiki)

## Related Projects

- **Soul Collector Web Interface** (Planned) - React/TypeScript web interface using this WASM module
- **Frankenstein Soul Collector** - Complete project with retro-CRT themed monitoring interface