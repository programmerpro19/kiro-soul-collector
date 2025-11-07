# Soul Collector Web Server

Native Rust HTTP/WebSocket server for Soul Collector system metrics.

## Overview

The Soul Collector Web Server is a native Rust backend that provides real-time system metrics through HTTP REST API and WebSocket connections. It runs natively on the host machine with full system access, unlike the WASM-based browser implementation.

Unlike browser-based monitoring tools that are restricted by browser security policies, this server runs with native system privileges and can access:

- Real network interface names (eth0, en0, wlan0) with accurate traffic statistics
- Complete GPU information and utilization metrics
- Detailed process information and resource usage
- Full disk I/O statistics across all mounted volumes
- Unrestricted CPU and memory metrics

## Features

- **Native System Access**: Direct access to all system resources (CPU, memory, disk, network, GPU, processes)
- **Real-time Updates**: WebSocket streaming for live metrics at configurable intervals
- **REST API**: HTTP endpoints for on-demand metrics retrieval
- **Network Accessible**: Access from any device on your network (phones, tablets, other computers)
- **Dual-Mode Frontend**: Supports both WASM (browser-only) and backend-connected modes
- **Configurable**: Multiple configuration sources (CLI, environment variables, config file)
- **Cross-Platform**: Works on Linux, macOS, and Windows

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Usage Examples](#usage-examples)
- [Building from Source](#building-from-source)
- [Build Scripts](#build-scripts)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

## Installation

### Prerequisites

- **Rust**: 1.70 or later (for building from source)
- **Node.js**: 18.17 or later (for building the frontend)
- **npm**: 9.0 or later

### From Source

```bash
# Clone the repository
git clone <repository-url>
cd soul-collector

# Build the frontend
cd soul-collector-web
npm install
npm run build

# Copy frontend to server
bash scripts/copy-to-server.sh

# Build the server
cd ../soul-web-server
cargo build --release

# The binary will be at target/release/soul-web-server
```

### Binary Installation

```bash
# Copy the binary to your PATH
sudo cp target/release/soul-web-server /usr/local/bin/

# Verify installation
soul-web-server --version
```

## Quick Start

### Start the Server

```bash
# Start with default settings (port 8080)
soul-web-server

# Start on a custom port
soul-web-server --port 3000

# Start with debug logging
soul-web-server --log-level debug
```

### Access the Web Interface

Once the server is running, open your browser and navigate to:

- **WASM Mode**: `http://localhost:8080/` - Browser-only metrics (limited)
- **Backend Mode**: `http://localhost:8080/full-soul` - Full native metrics

### Access from Other Devices

The server binds to `0.0.0.0` by default, making it accessible from any device on your network:

```
http://<your-server-ip>:8080/full-soul
```

For example:

- `http://192.168.1.100:8080/full-soul`
- `http://10.0.0.50:8080/full-soul`

## Configuration

The server supports multiple configuration sources with the following priority (highest to lowest):

1. Command-line arguments
2. Environment variables
3. Configuration file (`~/.soul-collector/server.toml`)
4. Default values

### Configuration Options

| Option           | CLI Flag        | Environment Variable           | Default    | Description                  |
| ---------------- | --------------- | ------------------------------ | ---------- | ---------------------------- |
| Host             | `--host`        | `SOUL_SERVER_HOST`             | `0.0.0.0`  | Host address to bind to      |
| Port             | `--port`, `-p`  | `SOUL_SERVER_PORT`             | `8080`     | Port to listen on            |
| Metrics Interval | `--interval`    | `SOUL_SERVER_METRICS_INTERVAL` | `1000`     | Collection interval (ms)     |
| Log Level        | `--log-level`   | `SOUL_SERVER_LOG_LEVEL`        | `info`     | Log verbosity                |
| Static Directory | `--static-dir`  | `SOUL_SERVER_STATIC_DIR`       | `./static` | Frontend files directory     |
| Enable CORS      | `--enable-cors` | `SOUL_SERVER_ENABLE_CORS`      | `true`     | Enable cross-origin requests |

### Configuration File

Create `~/.soul-collector/server.toml`:

```toml
# Soul Collector Web Server Configuration

host = "0.0.0.0"
port = 8080
metrics_interval = 1000
log_level = "info"
static_dir = "./static"
enable_cors = true
```

See [CONFIG.md](CONFIG.md) for detailed configuration documentation.

## API Reference

### REST Endpoints

#### Health Check

```
GET /api/health
```

Returns server health status.

**Response:**

```json
{
  "status": "ok",
  "timestamp": 1699564800000
}
```

#### All Metrics

```
GET /api/metrics
```

Returns all system metrics in a single response.

**Response:**

```json
{
  "timestamp": 1699564800000,
  "cpu_usage": [25.5, 30.2, 28.1, 22.8],
  "memory": {
    "total": 17179869184,
    "used": 12884901888,
    "available": 4294967296,
    "usage_percentage": 75.0
  },
  "network": [
    {
      "interface_name": "en0",
      "bytes_received": 1048576000,
      "bytes_transmitted": 524288000,
      "bytes_received_per_sec": 102400,
      "bytes_transmitted_per_sec": 51200,
      "packets_received": 1000000,
      "packets_transmitted": 500000,
      "is_up": true,
      "speed_bps": 1000000000
    }
  ],
  "disk": [...],
  "gpu": {...},
  "system_info": {...}
}
```

#### CPU Metrics

```
GET /api/metrics/cpu
```

Returns only CPU usage metrics.

**Response:**

```json
{
  "cpu_usage": [25.5, 30.2, 28.1, 22.8],
  "timestamp": 1699564800000
}
```

#### Memory Metrics

```
GET /api/metrics/memory
```

Returns only memory usage metrics.

**Response:**

```json
{
  "memory": {
    "total": 17179869184,
    "used": 12884901888,
    "available": 4294967296,
    "usage_percentage": 75.0,
    "swap_total": 2147483648,
    "swap_used": 1073741824
  },
  "timestamp": 1699564800000
}
```

#### Network Metrics

```
GET /api/metrics/network
```

Returns network interface statistics.

**Response:**

```json
{
  "network": [
    {
      "interface_name": "en0",
      "bytes_received": 1048576000,
      "bytes_transmitted": 524288000,
      "bytes_received_per_sec": 102400,
      "bytes_transmitted_per_sec": 51200,
      "packets_received": 1000000,
      "packets_transmitted": 500000,
      "is_up": true,
      "speed_bps": 1000000000
    }
  ],
  "timestamp": 1699564800000
}
```

#### Disk Metrics

```
GET /api/metrics/disk
```

Returns disk usage for all mounted volumes.

#### GPU Metrics

```
GET /api/metrics/gpu
```

Returns GPU utilization and memory usage (if available).

#### System Information

```
GET /api/metrics/system
```

Returns system information (OS, kernel, hostname, uptime).

### WebSocket Endpoint

```
WS /ws
```

Establishes a WebSocket connection for real-time metrics streaming.

**Connection Flow:**

1. Client connects to `ws://localhost:8080/ws`
2. Server immediately sends current metrics
3. Server sends updated metrics at the configured interval (default: 1000ms)
4. Client can send ping frames to keep connection alive

**Message Format:**

```json
{
  "type": "metrics",
  "data": {
    /* SystemMetrics object */
  },
  "timestamp": 1699564800000
}
```

**Error Messages:**

```json
{
  "type": "error",
  "message": "Failed to collect metrics",
  "code": "COLLECTION_ERROR"
}
```

## Usage Examples

### Basic Usage

```bash
# Start server with defaults
soul-web-server

# Output:
# Soul Collector Web Server starting...
# Configuration:
#   Host: 0.0.0.0
#   Port: 8080
#   Metrics Interval: 1000ms
#   Log Level: info
#
# Server listening on:
#   Local:   http://localhost:8080
#   Network: http://192.168.1.100:8080
#
# Access the web interface:
#   WASM Mode:    http://localhost:8080/
#   Backend Mode: http://localhost:8080/full-soul
```

### Custom Configuration

```bash
# Development: Fast updates, verbose logging
soul-web-server --port 3000 --interval 500 --log-level debug

# Production: Standard port, less frequent updates
soul-web-server --port 80 --interval 2000 --log-level warn

# Local only: Bind to localhost
soul-web-server --host 127.0.0.1 --port 8080
```

### Using Environment Variables

```bash
# Set configuration via environment
export SOUL_SERVER_PORT=3000
export SOUL_SERVER_LOG_LEVEL=debug
export SOUL_SERVER_METRICS_INTERVAL=500

# Run server
soul-web-server
```

### API Usage Examples

#### Fetch Metrics with curl

```bash
# Get all metrics
curl http://localhost:8080/api/metrics

# Get only CPU metrics
curl http://localhost:8080/api/metrics/cpu

# Get network metrics
curl http://localhost:8080/api/metrics/network

# Health check
curl http://localhost:8080/api/health
```

#### Fetch Metrics with JavaScript

```javascript
// Fetch all metrics
const response = await fetch("http://localhost:8080/api/metrics");
const metrics = await response.json();
console.log("CPU Usage:", metrics.cpu_usage);
console.log("Memory:", metrics.memory);

// Fetch specific metrics
const cpuResponse = await fetch("http://localhost:8080/api/metrics/cpu");
const cpuMetrics = await cpuResponse.json();
console.log("CPU Cores:", cpuMetrics.cpu_usage);
```

#### WebSocket Connection

```javascript
// Connect to WebSocket
const ws = new WebSocket("ws://localhost:8080/ws");

ws.onopen = () => {
  console.log("Connected to metrics stream");
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);

  if (message.type === "metrics") {
    console.log("Received metrics:", message.data);
    updateUI(message.data);
  } else if (message.type === "error") {
    console.error("Error:", message.message);
  }
};

ws.onerror = (error) => {
  console.error("WebSocket error:", error);
};

ws.onclose = () => {
  console.log("Disconnected from metrics stream");
};
```

### Integration with Scripts

```bash
#!/bin/bash
# Monitor CPU usage and alert if high

while true; do
  CPU=$(curl -s http://localhost:8080/api/metrics/cpu | jq '.cpu_usage | add / length')

  if (( $(echo "$CPU > 80" | bc -l) )); then
    echo "High CPU usage: ${CPU}%"
    # Send alert
  fi

  sleep 5
done
```

## Building from Source

### Prerequisites

Ensure you have the required tools installed:

```bash
# Check Rust version
rustc --version  # Should be 1.70 or later

# Check Node.js version
node --version   # Should be 18.17 or later

# Check npm version
npm --version    # Should be 9.0 or later
```

### Build Steps

#### 1. Build the Frontend

```bash
cd soul-collector-web

# Install dependencies (first time only)
npm install

# Build WASM module
cd ../soul-core-cli
wasm-pack build --target web --out-dir pkg

# Build frontend
cd ../soul-collector-web
npm run build

# Copy to server
bash scripts/copy-to-server.sh
```

#### 2. Build the Server

```bash
cd soul-web-server

# Development build
cargo build

# Release build (optimized)
cargo build --release

# The binary will be at:
# - Development: target/debug/soul-web-server
# - Release: target/release/soul-web-server
```

#### 3. Run the Server

```bash
# Run development build
cargo run

# Run release build
cargo run --release

# Or run the binary directly
./target/release/soul-web-server
```

### Build Troubleshooting

**Frontend build fails:**

```bash
# Clean and rebuild
cd soul-collector-web
rm -rf node_modules dist
npm install
npm run build
```

**Server build fails:**

```bash
# Clean and rebuild
cd soul-web-server
cargo clean
cargo build --release
```

**Static files not found:**

```bash
# Ensure frontend is copied to static/
cd soul-collector-web
bash scripts/copy-to-server.sh

# Verify files exist
ls -la ../soul-web-server/static/
```

## Build Scripts

The `scripts/` directory contains automated build and release scripts:

### Build Backend

```bash
# Build backend in release mode
./scripts/build-backend.sh --release

# Build with tests
./scripts/build-backend.sh --release --test

# Debug build
./scripts/build-backend.sh --dev
```

### Build Frontend

```bash
# Build frontend and copy to server
./scripts/build-frontend.sh

# Build without reinstalling dependencies
./scripts/build-frontend.sh --skip-install
```

### Build Everything

```bash
# Build both frontend and backend
./scripts/build-all.sh --release

# Build with tests
./scripts/build-all.sh --release --test
```

### Package Release

```bash
# Create release package
./scripts/package-release.sh --version 1.0.0

# Include source code
./scripts/package-release.sh --version 1.0.0 --include-source

# Create zip archive
./scripts/package-release.sh --version 1.0.0 --zip
```

For detailed information about the build and release process, see [RELEASE.md](RELEASE.md).

## Deployment

For production deployment, see the comprehensive [DEPLOYMENT.md](DEPLOYMENT.md) guide which covers:

- **Systemd Service**: Complete Linux service installation and management
- **Docker Deployment**: Containerized deployment options
- **Reverse Proxy**: Nginx, Apache, and Caddy configurations
- **Security**: Firewall, SSL/TLS, and access control
- **Monitoring**: Health checks, logging, and maintenance
- **Production Best Practices**: Performance tuning and optimization

### Quick Systemd Setup

For a quick systemd service installation on Linux:

```bash
# 1. Create service user
sudo useradd -r -s /bin/false soul-collector
sudo mkdir -p /opt/soul-web-server /var/log/soul-collector
sudo chown -R soul-collector:soul-collector /opt/soul-web-server /var/log/soul-collector

# 2. Install binary and static files
sudo cp target/release/soul-web-server /usr/local/bin/
sudo cp -r static /opt/soul-web-server/

# 3. Install and enable service
sudo cp soul-web-server.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable soul-web-server
sudo systemctl start soul-web-server

# 4. Check status
sudo systemctl status soul-web-server
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions, troubleshooting, and advanced configurations.

## Troubleshooting

### Server won't start

**Port already in use:**

```bash
# Check what's using the port
lsof -i :8080

# Use a different port
soul-web-server --port 3000
```

**Permission denied:**

```bash
# Ports below 1024 require root
sudo soul-web-server --port 80

# Or use a higher port
soul-web-server --port 8080
```

### Can't access from other devices

**Firewall blocking:**

```bash
# Check firewall status
sudo ufw status

# Allow the port
sudo ufw allow 8080/tcp
```

**Wrong host binding:**

```bash
# Ensure binding to 0.0.0.0, not 127.0.0.1
soul-web-server --host 0.0.0.0
```

### Metrics not updating

**Check server logs:**

```bash
# Run with debug logging
soul-web-server --log-level debug
```

**Check WebSocket connection:**

```javascript
// In browser console
const ws = new WebSocket("ws://localhost:8080/ws");
ws.onopen = () => console.log("Connected");
ws.onerror = (e) => console.error("Error:", e);
```

### High CPU usage

**Reduce collection frequency:**

```bash
# Collect metrics less frequently
soul-web-server --interval 2000  # Every 2 seconds instead of 1
```

### Memory leaks

**Check for slow clients:**

```bash
# Server will log slow WebSocket clients
# Check logs for "Slow client detected" messages
soul-web-server --log-level debug
```

## Project Structure

```
soul-web-server/
├── src/
│   ├── main.rs              # Entry point and CLI
│   ├── lib.rs               # Library exports
│   ├── error.rs             # Error types
│   ├── config/              # Configuration management
│   │   ├── mod.rs           # Config loading and validation
│   │   └── tests.rs         # Config tests
│   ├── metrics/             # Metrics collection
│   │   ├── mod.rs           # Module exports
│   │   ├── collector.rs     # Metrics collector
│   │   └── broadcaster.rs   # WebSocket broadcaster
│   └── server/              # HTTP/WebSocket server
│       ├── mod.rs           # Module exports
│       ├── app.rs           # Axum app setup
│       ├── handlers.rs      # HTTP request handlers
│       └── websocket.rs     # WebSocket handling
├── static/                  # Frontend static files
│   ├── index.html
│   ├── assets/
│   └── wasm/
├── Cargo.toml               # Rust dependencies
├── README.md                # This file
├── CONFIG.md                # Configuration guide
└── BUILD.md                 # Build instructions
```

## Dependencies

### Core Dependencies

- **axum** (0.7): Web framework for HTTP/WebSocket server
- **tokio** (1.0): Async runtime for concurrent operations
- **tower** (0.4): Middleware framework
- **tower-http** (0.5): HTTP middleware (CORS, static files)
- **serde** (1.0): Serialization/deserialization
- **serde_json** (1.0): JSON support

### Metrics Collection

- **soul-core-cli**: Core metrics collection library (reused from CLI)

### Configuration

- **clap** (4.0): Command-line argument parsing
- **toml** (0.8): TOML configuration file parsing

### Logging

- **tracing** (0.1): Structured logging
- **tracing-subscriber** (0.3): Log formatting and output

## Contributing

Contributions are welcome! Please see the main project README for contribution guidelines.

## License

MIT

## Related Documentation

- [DEPLOYMENT.md](DEPLOYMENT.md) - Production deployment guide (systemd, Docker, security)
- [DOCKER.md](DOCKER.md) - Quick Docker reference guide
- [CONFIG.md](CONFIG.md) - Detailed configuration guide
- [BUILD.md](BUILD.md) - Build and deployment instructions
- [Main Project README](../README.md) - Overall project documentation
- [Design Document](../.kiro/specs/soul-collector-web-server/design.md) - Architecture and design decisions
