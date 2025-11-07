# Design Document

## Overview

The Soul Collector Web Server is a native Rust application that provides full-featured web-based monitoring with real system access. It consists of three main components:

1. **Backend Server** (`soul-web-server`) - Native Rust HTTP/WebSocket server using Axum framework
2. **Metrics Collection** - Reuses existing `soul-core-cli` library for native system access
3. **Dual-Mode Frontend** - React UI supporting both WASM (browser-only) and Backend (native) modes

The server runs natively on the host machine, collects real system metrics using the same code as the CLI, and serves both a REST API and WebSocket endpoint for real-time updates. The React frontend supports two routes:

- **`/`** - WASM-based metrics (existing, browser-only, limited by browser security)
- **`/full-soul`** - Backend-connected metrics (new, native access, full network interfaces)

This dual-mode approach allows users to see the difference between browser-restricted metrics and full native metrics, while providing a migration path and fallback option.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Host Machine                             │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │         Soul Collector Web Server                   │    │
│  │                                                      │    │
│  │  ┌──────────────┐      ┌─────────────────────┐    │    │
│  │  │   Axum HTTP  │◄────►│  Metrics Collector  │    │    │
│  │  │   Server     │      │  (soul-core-cli)    │    │    │
│  │  │              │      │                     │    │    │
│  │  │  - REST API  │      │  - CPU/Memory       │    │    │
│  │  │  - WebSocket │      │  - Network (eth0)   │    │    │
│  │  │  - Static    │      │  - Disk/GPU         │    │    │
│  │  │    Files     │      │  - Processes        │    │    │
│  │  └──────┬───────┘      └─────────────────────┘    │    │
│  │         │                                           │    │
│  └─────────┼───────────────────────────────────────────┘    │
│            │                                                 │
│            │ :8080                                           │
└────────────┼─────────────────────────────────────────────────┘
             │
             │ HTTP/WebSocket
             │
    ┌────────┴────────┐
    │                 │
┌───▼────┐      ┌────▼─────┐      ┌─────────┐
│Browser │      │ Browser  │      │ Mobile  │
│(Local) │      │ (Remote) │      │ Browser │
└────────┘      └──────────┘      └─────────┘
```

### Component Architecture

```
soul-web-server/
├── src/
│   ├── main.rs              # Entry point, CLI parsing, server startup
│   ├── server/
│   │   ├── mod.rs           # Server module exports
│   │   ├── app.rs           # Axum app setup, routing
│   │   ├── handlers.rs      # HTTP request handlers
│   │   └── websocket.rs     # WebSocket connection handling
│   ├── metrics/
│   │   ├── mod.rs           # Metrics module exports
│   │   ├── collector.rs     # Metrics collection orchestration
│   │   └── broadcaster.rs   # WebSocket broadcast manager
│   ├── config/
│   │   ├── mod.rs           # Configuration module
│   │   └── settings.rs      # Settings struct and loading
│   └── error.rs             # Error types and handling
├── static/                  # Built React frontend files
│   ├── index.html
│   ├── assets/
│   └── ...
└── Cargo.toml
```

## Components and Interfaces

### 1. Backend Server (Axum)

**Technology:** Axum web framework (async Rust)

**Responsibilities:**

- Serve HTTP REST API endpoints
- Manage WebSocket connections
- Serve static frontend files
- Handle CORS for cross-origin requests
- Manage server lifecycle and graceful shutdown

**Key Dependencies:**

```toml
axum = "0.7"           # Web framework
tokio = "1.0"          # Async runtime
tower = "0.4"          # Middleware
tower-http = "0.5"     # HTTP middleware (CORS, static files)
serde = "1.0"          # Serialization
serde_json = "1.0"     # JSON support
```

### 2. Metrics Collector

**Technology:** Reuses `soul-core-cli` library

**Responsibilities:**

- Collect system metrics at configured intervals
- Cache latest metrics in memory
- Provide thread-safe access to metrics
- Handle collection errors gracefully

**Interface:**

```rust
pub struct MetricsCollector {
    interval: Duration,
    cache: Arc<RwLock<SystemMetrics>>,
    shutdown: CancellationToken,
}

impl MetricsCollector {
    pub fn new(interval: Duration) -> Self;
    pub async fn start(&self);
    pub fn get_current(&self) -> SystemMetrics;
    pub fn shutdown(&self);
}
```

### 3. WebSocket Broadcaster

**Responsibilities:**

- Manage active WebSocket connections
- Broadcast metrics updates to all clients
- Handle client disconnections
- Implement backpressure if clients are slow

**Interface:**

```rust
pub struct MetricsBroadcaster {
    clients: Arc<RwLock<HashMap<Uuid, WebSocketSender>>>,
}

impl MetricsBroadcaster {
    pub fn new() -> Self;
    pub async fn add_client(&self, id: Uuid, sender: WebSocketSender);
    pub async fn remove_client(&self, id: Uuid);
    pub async fn broadcast(&self, metrics: &SystemMetrics);
    pub fn client_count(&self) -> usize;
}
```

### 4. HTTP API Handlers

**REST Endpoints:**

```
GET  /                          → Serve WASM-based UI (existing)
GET  /full-soul                 → Serve backend-connected UI (new)
GET  /assets/*                  → Serve static assets
GET  /api/health                → Health check
GET  /api/metrics               → All metrics (JSON)
GET  /api/metrics/cpu           → CPU metrics only
GET  /api/metrics/memory        → Memory metrics only
GET  /api/metrics/network       → Network metrics only
GET  /api/metrics/disk          → Disk metrics only
GET  /api/metrics/gpu           → GPU metrics only
GET  /api/metrics/system        → System info only
GET  /ws                        → WebSocket upgrade for /full-soul
```

**Dual UI Mode:**

- `/` serves the existing WASM-based UI (client-side metrics collection)
- `/full-soul` serves a backend-connected UI (server-side metrics via WebSocket/API)
- Both UIs share the same React components, just different data sources

**Response Format:**

```json
{
  "timestamp": 1699564800000,
  "cpu_usage": [25.5, 30.2, 28.1, ...],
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

### 5. WebSocket Protocol

**Connection Flow:**

1. Client sends HTTP GET to `/ws` with `Upgrade: websocket` header
2. Server upgrades connection to WebSocket
3. Server immediately sends current metrics
4. Server sends metrics updates every collection interval
5. Client can send ping frames to keep connection alive

**Message Format:**

```json
{
  "type": "metrics",
  "data": {
    /* SystemMetrics */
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

### 6. Configuration System

**Configuration Sources (priority order):**

1. Command-line arguments
2. Environment variables
3. Config file (`~/.soul-collector/server.toml`)
4. Default values

**Configuration Structure:**

```rust
pub struct ServerConfig {
    pub host: String,           // Default: "0.0.0.0"
    pub port: u16,              // Default: 8080
    pub metrics_interval: u64,  // Default: 1000ms
    pub log_level: String,      // Default: "info"
    pub static_dir: PathBuf,    // Default: "./static"
    pub enable_cors: bool,      // Default: true
}
```

**Config File Format (TOML):**

```toml
[server]
host = "0.0.0.0"
port = 8080
metrics_interval = 1000
log_level = "info"
static_dir = "./static"
enable_cors = true
```

### 7. Frontend Integration

**Dual-Mode Frontend Strategy:**

The React frontend will support **two modes** based on the route:

1. **WASM Mode** (`/`) - Existing behavior, WASM-based metrics (browser-only, limited)
2. **Backend Mode** (`/full-soul`) - New backend-connected metrics (native, full access)

**Implementation Approach:**

1. **Keep WASM Bridge** - Existing WASM code remains for `/` route
2. **Add Backend Client** - New HTTP/WebSocket client for `/full-soul` route
3. **Route-Based Data Source** - Switch data source based on current route
4. **Shared Components** - Same UI components work with both data sources

**New Frontend Architecture:**

```typescript
// src/services/backend-client.ts
export class BackendApiClient {
  constructor(baseUrl: string);
  async getMetrics(): Promise<SystemMetrics>;
  async getCpuMetrics(): Promise<CpuMetrics>;
  async getNetworkMetrics(): Promise<NetworkMetrics>;
  // ... other endpoints
}

// src/services/backend-websocket.ts
export class BackendWebSocketClient {
  constructor(wsUrl: string);
  connect(): void;
  disconnect(): void;
  onMetrics(callback: (metrics: SystemMetrics) => void): void;
  onError(callback: (error: Error) => void): void;
}

// src/hooks/useMetricsSource.ts
export function useMetricsSource() {
  const location = useLocation();
  const isBackendMode = location.pathname === "/full-soul";

  // Use backend client for /full-soul, WASM for /
  if (isBackendMode) {
    return useBackendMetrics();
  } else {
    return useWasmMetrics();
  }
}

// src/hooks/useBackendMetrics.ts
export function useBackendMetrics() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const ws = new BackendWebSocketClient(WS_URL);
    ws.connect();
    ws.onMetrics(setMetrics);
    return () => ws.disconnect();
  }, []);

  return { metrics, isConnected };
}

// src/hooks/useWasmMetrics.ts (existing)
export function useWasmMetrics() {
  // Existing WASM bridge logic
  return useMetricsManager();
}
```

**Routing Structure:**

```typescript
// src/App.tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<WasmDashboard />} />
    <Route path="/full-soul" element={<BackendDashboard />} />
  </Routes>
</BrowserRouter>

// Both dashboards use the same components, just different data sources
```

**Benefits of Dual Mode:**

- Users can compare WASM vs native metrics
- Gradual migration path
- Fallback if backend server isn't running
- Educational: shows difference between browser and native access
- `/` works offline, `/full-soul` requires backend server

## Data Models

### SystemMetrics (Reused from soul-core-cli)

```rust
pub struct SystemMetrics {
    pub timestamp: u64,
    pub cpu_usage: Vec<f64>,
    pub memory: MemoryMetrics,
    pub disk: Vec<DiskMetrics>,
    pub network: Vec<NetworkMetrics>,
    pub gpu: Option<GpuMetrics>,
    pub system_info: SystemInfo,
    pub metadata: MetricsMetadata,
}
```

### Network Interface Selection Logic

```rust
pub fn select_network_interfaces(
    all_interfaces: Vec<NetworkMetrics>
) -> Vec<NetworkMetrics> {
    // 1. Filter to active interfaces (is_up = true)
    let active: Vec<_> = all_interfaces.iter()
        .filter(|i| i.is_up)
        .collect();

    // 2. Filter to interfaces with traffic
    let with_traffic: Vec<_> = active.iter()
        .filter(|i| i.bytes_received > 0 || i.bytes_transmitted > 0)
        .collect();

    // 3. If we have interfaces with traffic, return them
    if !with_traffic.is_empty() {
        return with_traffic.cloned().collect();
    }

    // 4. Otherwise, look for default interface (en0 or eth0)
    if let Some(default) = active.iter()
        .find(|i| i.interface_name == "en0" || i.interface_name == "eth0") {
        return vec![default.clone()];
    }

    // 5. Fall back to first active interface
    if let Some(first) = active.first() {
        return vec![first.clone()];
    }

    // 6. Return all interfaces if nothing else works
    all_interfaces
}
```

## Error Handling

### Error Types

```rust
#[derive(Debug, thiserror::Error)]
pub enum ServerError {
    #[error("Failed to bind to {0}:{1}: {2}")]
    BindError(String, u16, std::io::Error),

    #[error("Metrics collection failed: {0}")]
    MetricsError(#[from] soul_core_cli::SoulCollectorError),

    #[error("WebSocket error: {0}")]
    WebSocketError(String),

    #[error("Configuration error: {0}")]
    ConfigError(String),

    #[error("IO error: {0}")]
    IoError(#[from] std::io::Error),
}
```

### Error Handling Strategy

1. **Metrics Collection Errors** - Log error, continue serving cached data
2. **WebSocket Errors** - Close connection, clean up resources, log error
3. **HTTP Errors** - Return appropriate status code with error JSON
4. **Startup Errors** - Log error and exit with non-zero status code

## Testing Strategy

### Unit Tests

- Configuration loading and validation
- Network interface selection logic
- Metrics caching and retrieval
- Error type conversions

### Integration Tests

- HTTP endpoint responses
- WebSocket connection lifecycle
- Metrics collection and broadcasting
- Static file serving

### End-to-End Tests

- Start server, connect browser, verify metrics display
- Multiple client connections
- Network interface data accuracy
- Real-time update latency

### Performance Tests

- Metrics collection latency (target: <100ms)
- WebSocket broadcast performance with 10+ clients
- Memory usage over 24 hours
- CPU overhead of monitoring

## Deployment

### Build Process

```bash
# Build backend server
cd soul-web-server
cargo build --release

# Build frontend
cd ../soul-collector-web/ui
npm run build

# Copy frontend to server static directory
cp -r dist/* ../soul-web-server/static/
```

### Running the Server

```bash
# Default configuration
./soul-web-server

# Custom port and interval
./soul-web-server --port 3000 --interval 500

# With config file
./soul-web-server --config ~/.soul-collector/server.toml

# Verbose logging
RUST_LOG=debug ./soul-web-server
```

### Systemd Service (Linux)

```ini
[Unit]
Description=Soul Collector Web Server
After=network.target

[Service]
Type=simple
User=soul-collector
ExecStart=/usr/local/bin/soul-web-server --port 8080
Restart=on-failure
RestartSec=5s

[Install]
WantedBy=multi-user.target
```

### Docker Deployment

```dockerfile
FROM rust:1.70 as builder
WORKDIR /app
COPY . .
RUN cargo build --release

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates
COPY --from=builder /app/target/release/soul-web-server /usr/local/bin/
COPY --from=builder /app/static /usr/local/share/soul-web-server/static
EXPOSE 8080
CMD ["soul-web-server", "--host", "0.0.0.0", "--port", "8080"]
```

## Security Considerations

1. **Network Exposure** - Server binds to 0.0.0.0, ensure firewall rules are appropriate
2. **CORS** - Enabled by default, can be restricted via configuration
3. **Rate Limiting** - Consider adding rate limiting for API endpoints
4. **Authentication** - Future enhancement: add basic auth or token-based auth
5. **HTTPS** - Future enhancement: TLS support for encrypted connections

## Performance Optimization

1. **Single Collection** - One metrics collection serves all clients
2. **Async I/O** - Tokio async runtime for efficient concurrency
3. **Zero-Copy** - Arc<RwLock> for shared metrics without cloning
4. **Backpressure** - Drop slow WebSocket clients to prevent memory buildup
5. **Static File Caching** - Set appropriate cache headers for assets

## Future Enhancements

1. **Historical Data** - Store metrics in time-series database
2. **Alerts** - Configurable thresholds with notifications
3. **Authentication** - User login and access control
4. **HTTPS** - TLS certificate support
5. **Clustering** - Monitor multiple machines from one dashboard
6. **Plugins** - Custom metric collectors
7. **Export** - Prometheus/Grafana integration
