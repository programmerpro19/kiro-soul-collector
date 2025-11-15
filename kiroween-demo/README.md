# Frankenstein Soul Collector - Kiroween Demo

A haunting system monitoring application that reads the soul of your machine through retro-CRT styled interfaces.

## Quick Links

📖 **[Full Documentation](./KIROWEEN.md)** - Complete project showcase and technical guide

### Main Sections

- **[Introduction](./KIROWEEN.md#introduction)** - Project story and technical overview
- **[Technical Documentation](./KIROWEEN.md#technical-documentation)** - Setup, build, and running instructions
- **[Visual Documentation](./KIROWEEN.md#visual-documentation)** - Screenshots of CLI and web interface
- **[Judging Criteria](./KIROWEEN.md#judging-criteria)** - Demonstration of Kiro features used in development
- **[Repository Context](./KIROWEEN.md#repository-context)** - Project structure and file references

## Quick Start

### CLI Component

```bash
cd soul-core-cli
cargo build --release
./target/release/soul-collector monitor --display-mode in-place --processes --interval 2000
```

### Web Component

```bash
cd soul-collector-web
npm install
npm run dev
# Access at http://localhost:5173
```

## Features

- 🖥️ **Dual Interface**: Command-line tool and web visualization
- 🎨 **Retro-CRT Themes**: Retro Green and Kiro Purple Ghost aesthetics
- ⚡ **High Performance**: Rust core with WebAssembly integration
- 📊 **Comprehensive Metrics**: CPU, memory, disk, network, GPU, and process monitoring
- 🔄 **Real-time Updates**: Live system metrics with configurable intervals

## Project Components

- **soul-core-cli/** - Rust-based CLI monitoring tool
- **soul-collector-web/** - React web interface with WASM integration
- **soul-web-server/** - Optional backend server for remote monitoring

---

For complete documentation, setup instructions, and visual examples, see **[KIROWEEN.md](./KIROWEEN.md)**.
