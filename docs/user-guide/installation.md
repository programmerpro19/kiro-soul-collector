# Soul Collector - Installation Guide

Welcome to the Soul Collector: Data-Mancy Bridge installation guide. This document will help you install and set up both the CLI tool and web interface for comprehensive system monitoring.

## Overview

Soul Collector provides two complementary interfaces:

- **CLI Tool**: Standalone command-line system monitoring tool
- **Web Interface**: Modern React-based dashboard with retro-CRT styling

You can use either interface independently or both together for complete system monitoring coverage.

## CLI Tool Installation

### Option 1: Install from Crates.io (Recommended)

The easiest way to install the CLI tool is through Rust's package manager:

```bash
# Install the latest version
cargo install soul-core-cli

# Verify installation
soul-collector --version
```

### Option 2: Install from Source

If you want the latest development version or need to customize the build:

```bash
# Clone the repository
git clone https://github.com/your-org/frankenstein-soul-collector.git
cd frankenstein-soul-collector/soul-core-cli

# Build and install
cargo install --path .

# Verify installation
soul-collector --version
```

### Option 3: Download Pre-built Binaries

Download platform-specific binaries from the [releases page](https://github.com/your-org/frankenstein-soul-collector/releases):

#### Linux (x86_64)

```bash
# Download and extract
wget https://github.com/your-org/frankenstein-soul-collector/releases/latest/download/soul-collector-x86_64-unknown-linux-gnu.tar.gz
tar -xzf soul-collector-x86_64-unknown-linux-gnu.tar.gz

# Make executable and move to PATH
chmod +x soul-collector
sudo mv soul-collector /usr/local/bin/
```

#### macOS (Intel)

```bash
# Download and extract
curl -L https://github.com/your-org/frankenstein-soul-collector/releases/latest/download/soul-collector-x86_64-apple-darwin.tar.gz | tar -xz

# Make executable and move to PATH
chmod +x soul-collector
sudo mv soul-collector /usr/local/bin/
```

#### macOS (Apple Silicon)

```bash
# Download and extract
curl -L https://github.com/your-org/frankenstein-soul-collector/releases/latest/download/soul-collector-aarch64-apple-darwin.tar.gz | tar -xz

# Make executable and move to PATH
chmod +x soul-collector
sudo mv soul-collector /usr/local/bin/
```

#### Windows

1. Download `soul-collector-x86_64-pc-windows-gnu.zip`
2. Extract to a folder (e.g., `C:\Program Files\SoulCollector\`)
3. Add the folder to your system PATH

### System Requirements

#### Minimum Requirements

- **Operating System**: Linux, macOS, or Windows
- **Architecture**: x86_64 or ARM64
- **RAM**: 50MB available memory
- **Disk**: 10MB free space

#### Supported Platforms

- Linux (Ubuntu 18.04+, CentOS 7+, Debian 9+)
- macOS (10.14+)
- Windows (10+)

## Web Interface Installation

### Option 1: Use Hosted Version

Visit our hosted version at [https://soul-collector.vercel.app](https://soul-collector.vercel.app) for immediate access without installation.

### Option 2: Deploy Your Own Instance

#### Deploy to Vercel (Recommended)

1. Fork the repository on GitHub
2. Connect your GitHub account to Vercel
3. Import the project and deploy
4. The web interface will be available at your Vercel URL

#### Deploy to Netlify

1. Fork the repository on GitHub
2. Connect your GitHub account to Netlify
3. Set build command: `npm run build:production`
4. Set publish directory: `soul-collector-web/dist`
5. Deploy the site

#### Deploy to GitHub Pages

1. Fork the repository
2. Enable GitHub Actions in your repository
3. Copy `.github/workflows/deploy.yml` to your repository
4. Push to main branch to trigger deployment
5. Enable GitHub Pages in repository settings

### Option 3: Local Development Setup

For local development or self-hosting:

```bash
# Clone the repository
git clone https://github.com/your-org/frankenstein-soul-collector.git
cd frankenstein-soul-collector

# Install dependencies
cd soul-collector-web
npm install

# Build and serve
npm run build:production
npm run serve
```

The web interface will be available at `http://localhost:3000`.

## Quick Start Guide

### CLI Tool Usage

#### Basic Commands

```bash
# Show help
soul-collector --help

# Display version
soul-collector --version

# Take a system snapshot
soul-collector snapshot

# Start real-time monitoring
soul-collector monitor

# Monitor with custom interval (milliseconds)
soul-collector monitor --interval 2000

# Output in JSON format
soul-collector snapshot --format json

# Save output to file
soul-collector monitor --output metrics.log
```

#### Advanced Usage

```bash
# Monitor with process tracking
soul-collector monitor --processes

# Set resource usage thresholds
soul-collector monitor --cpu-threshold 80 --memory-threshold 90

# Monitor specific metrics only
soul-collector monitor --metrics cpu,memory,disk

# Run performance benchmark
soul-collector benchmark
```

### Web Interface Usage

1. **Open the Application**: Navigate to your deployed URL or local instance
2. **Choose Theme**: Click the theme switcher to choose between Retro Green and Kiro Purple Ghost themes
3. **View Metrics**: The dashboard displays real-time system metrics including:
   - CPU usage per core
   - Memory usage and availability
   - Disk usage and I/O statistics
   - Network interface traffic
   - GPU usage (when available)
   - System information
4. **Process Monitoring**: View running processes with resource usage details
5. **Alerts**: Receive notifications when processes exceed resource thresholds
6. **Export Data**: Export metrics and logs in various formats

## Configuration

### CLI Configuration

Create a configuration file at `~/.config/soul-collector/config.toml`:

```toml
[monitoring]
default_interval = 1000  # milliseconds
output_format = "json"
log_rotation_size = "10MB"
log_retention_days = 30

[thresholds]
cpu_warning = 70.0
cpu_critical = 90.0
memory_warning = 80.0
memory_critical = 95.0
disk_warning = 85.0
disk_critical = 95.0

[output]
timestamp_format = "iso8601"
include_metadata = true
compress_logs = true
```

### Web Interface Configuration

The web interface automatically detects system capabilities and adjusts accordingly. No additional configuration is required for basic usage.

## Verification

### Verify CLI Installation

```bash
# Check version
soul-collector --version
# Expected output: soul-collector 0.1.0

# Test basic functionality
soul-collector snapshot --format json
# Should output JSON with system metrics

# Test monitoring (run for 10 seconds)
timeout 10s soul-collector monitor --interval 1000
# Should display real-time metrics
```

### Verify Web Interface

1. Open the web interface in your browser
2. Verify the page loads without errors
3. Check browser console for any JavaScript errors
4. Test theme switching functionality
5. Verify metrics are displaying (may show demo data if WASM isn't supported)

## Troubleshooting

### CLI Tool Issues

#### "Command not found" Error

```bash
# Check if cargo bin directory is in PATH
echo $PATH | grep -q "$HOME/.cargo/bin" || echo "Add ~/.cargo/bin to PATH"

# Add to PATH (bash/zsh)
echo 'export PATH="$HOME/.cargo/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

#### Permission Denied Errors

```bash
# On Linux/macOS, ensure binary is executable
chmod +x /path/to/soul-collector

# On Linux, you may need additional permissions for system metrics
sudo setcap cap_sys_admin+ep /path/to/soul-collector
```

#### Missing System Dependencies

```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install build-essential

# CentOS/RHEL
sudo yum groupinstall "Development Tools"

# macOS (install Xcode command line tools)
xcode-select --install
```

### Web Interface Issues

#### WASM Loading Errors

- Ensure your browser supports WebAssembly (Chrome 57+, Firefox 52+, Safari 11+)
- Check browser console for CORS errors
- Verify server serves `.wasm` files with correct MIME type (`application/wasm`)

#### Theme Not Loading

- Clear browser cache and reload
- Check if localStorage is enabled
- Verify CSS files are loading correctly

#### Metrics Not Displaying

- Check browser console for JavaScript errors
- Verify WASM module initialization
- Ensure no ad blockers are interfering with the application

### Performance Issues

#### High CPU Usage

```bash
# Increase monitoring interval
soul-collector monitor --interval 5000

# Monitor fewer metrics
soul-collector monitor --metrics cpu,memory
```

#### High Memory Usage

```bash
# Enable log rotation
soul-collector monitor --log-rotation-size 5MB

# Reduce log retention
soul-collector monitor --log-retention-days 7
```

## Getting Help

### Documentation

- [User Guide](./user-guide.md) - Comprehensive usage guide
- [API Documentation](./api-reference.md) - CLI and library API reference
- [Troubleshooting Guide](./troubleshooting.md) - Common issues and solutions

### Community Support

- [GitHub Issues](https://github.com/your-org/frankenstein-soul-collector/issues) - Bug reports and feature requests
- [Discussions](https://github.com/your-org/frankenstein-soul-collector/discussions) - Community Q&A
- [Discord Server](https://discord.gg/soul-collector) - Real-time community support

### Professional Support

For enterprise deployments and professional support, contact us at [support@soulcollector.dev](mailto:support@soulcollector.dev).

## Next Steps

After successful installation:

1. **Explore Features**: Try different monitoring options and export formats
2. **Customize Configuration**: Adjust thresholds and output formats to your needs
3. **Integrate with Tools**: Use JSON output with monitoring systems like Prometheus or Grafana
4. **Automate Monitoring**: Set up scheduled monitoring with cron jobs or systemd timers
5. **Deploy Web Interface**: Set up the web dashboard for visual monitoring

Welcome to the haunting world of system monitoring with Soul Collector! 👻📊
