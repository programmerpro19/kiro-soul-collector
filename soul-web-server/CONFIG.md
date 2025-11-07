# Configuration Guide

The Soul Collector Web Server supports multiple configuration sources with a clear priority order.

## Configuration Priority

Configuration values are loaded in the following order (highest priority first):

1. **Command-line arguments** (highest priority)
2. **Environment variables**
3. **Configuration file** (`~/.soul-collector/server.toml`)
4. **Default values** (lowest priority)

## Configuration Options

| Option           | CLI Flag               | Environment Variable           | Default    | Description                                 |
| ---------------- | ---------------------- | ------------------------------ | ---------- | ------------------------------------------- |
| Host             | `--host`               | `SOUL_SERVER_HOST`             | `0.0.0.0`  | Host address to bind to                     |
| Port             | `--port` or `-p`       | `SOUL_SERVER_PORT`             | `8080`     | Port to listen on                           |
| Metrics Interval | `--interval` or `-i`   | `SOUL_SERVER_METRICS_INTERVAL` | `1000`     | Metrics collection interval (ms)            |
| Log Level        | `--log-level` or `-l`  | `SOUL_SERVER_LOG_LEVEL`        | `info`     | Log level (trace, debug, info, warn, error) |
| Static Directory | `--static-dir` or `-s` | `SOUL_SERVER_STATIC_DIR`       | `./static` | Directory for static files                  |
| Enable CORS      | `--enable-cors`        | `SOUL_SERVER_ENABLE_CORS`      | `true`     | Enable CORS headers                         |

## Usage Examples

### Using Default Configuration

```bash
soul-web-server
```

This will start the server with all default values:

- Host: `0.0.0.0`
- Port: `8080`
- Metrics Interval: `1000ms`
- Log Level: `info`
- Static Dir: `./static`
- CORS: `enabled`

### Using Command-Line Arguments

```bash
# Custom port and interval
soul-web-server --port 3000 --interval 500

# Custom host and log level
soul-web-server --host 127.0.0.1 --log-level debug

# Multiple options
soul-web-server -p 9000 -i 2000 -l trace
```

### Using Environment Variables

```bash
# Set environment variables
export SOUL_SERVER_PORT=3000
export SOUL_SERVER_HOST=127.0.0.1
export SOUL_SERVER_LOG_LEVEL=debug

# Run server
soul-web-server
```

Or inline:

```bash
SOUL_SERVER_PORT=3000 SOUL_SERVER_LOG_LEVEL=debug soul-web-server
```

### Using Configuration File

1. Create the configuration directory:

```bash
mkdir -p ~/.soul-collector
```

2. Create `~/.soul-collector/server.toml`:

```toml
# Soul Collector Web Server Configuration

host = "0.0.0.0"
port = 8080
metrics_interval = 1000
log_level = "info"
static_dir = "./static"
enable_cors = true
```

3. Run the server (it will automatically load the config file):

```bash
soul-web-server
```

### Combining Configuration Sources

You can combine different sources. CLI arguments will override environment variables, which override the config file:

```bash
# Config file sets port=8080
# Environment variable sets port=3000
# CLI argument sets port=5000
# Result: port=5000 (CLI wins)

export SOUL_SERVER_PORT=3000
soul-web-server --port 5000
```

## Configuration File Format

The configuration file uses TOML format. Here's a complete example:

```toml
# Host address to bind to (default: "0.0.0.0")
host = "0.0.0.0"

# Port to listen on (default: 8080)
port = 8080

# Metrics collection interval in milliseconds (default: 1000)
metrics_interval = 1000

# Log level: trace, debug, info, warn, error (default: "info")
log_level = "info"

# Static files directory (default: "./static")
static_dir = "./static"

# Enable CORS for cross-origin requests (default: true)
enable_cors = true
```

## Example Configurations

### Development Configuration

```bash
# High verbosity, frequent updates
soul-web-server --log-level debug --interval 500
```

### Production Configuration

```bash
# Bind to specific interface, standard port
soul-web-server --host 192.168.1.100 --port 80 --log-level warn
```

### Local Testing

```bash
# Localhost only, custom port
soul-web-server --host 127.0.0.1 --port 3000
```

### Docker/Container Configuration

```bash
# Use environment variables for container configuration
docker run -e SOUL_SERVER_PORT=8080 \
           -e SOUL_SERVER_LOG_LEVEL=info \
           -p 8080:8080 \
           soul-web-server
```

## Validation

The server will validate configuration values on startup and exit with an error if invalid values are provided.

## Getting Help

To see all available options:

```bash
soul-web-server --help
```

To see the version:

```bash
soul-web-server --version
```
