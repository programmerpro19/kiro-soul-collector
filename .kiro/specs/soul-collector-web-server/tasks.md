# Implementation Plan

## Overview

This implementation plan creates a native Rust backend server that provides full system metrics access via HTTP/WebSocket, while maintaining the existing WASM-based frontend as a fallback. The dual-mode approach allows users to compare browser-restricted metrics (WASM) with full native metrics (backend server).

---

## Backend Server Implementation

- [x] 1. Create soul-web-server Rust project structure

  - Create new Cargo workspace member at `soul-web-server/`
  - Set up `Cargo.toml` with Axum, Tokio, Tower, and other dependencies
  - Create module structure: `server/`, `metrics/`, `config/`, `error.rs`
  - Add workspace member to root `Cargo.toml`
  - _Requirements: 1.1, 1.2, 7.4_

- [x] 2. Implement configuration system

  - [x] 2.1 Create configuration structs and defaults

    - Define `ServerConfig` struct with host, port, metrics_interval, log_level, static_dir, enable_cors
    - Implement default values (host: "0.0.0.0", port: 8080, interval: 1000ms)
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 2.2 Implement configuration loading from multiple sources
    - Add TOML config file parsing from `~/.soul-collector/server.toml`
    - Add environment variable support
    - Add command-line argument parsing with clap
    - Implement priority order: CLI args > env vars > config file > defaults
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 3. Implement metrics collection module

  - [x] 3.1 Create MetricsCollector with soul-core-cli integration

    - Reuse `soul_core_cli::metrics::collect_system_metrics()` function
    - Implement `Arc<RwLock<SystemMetrics>>` for thread-safe caching
    - Add configurable collection interval
    - Implement graceful shutdown with `CancellationToken`
    - _Requirements: 1.2, 1.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 10.1, 10.2_

  - [x] 3.2 Implement network interface selection logic
    - Filter to active interfaces (is_up = true)
    - Prioritize interfaces with non-zero traffic
    - Default to eth0 (Linux) or en0 (macOS) if no traffic
    - Return all interfaces as fallback
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 4. Implement WebSocket broadcaster

  - [x] 4.1 Create WebSocket connection manager

    - Implement `MetricsBroadcaster` with client connection tracking
    - Use `HashMap<Uuid, WebSocketSender>` for client management
    - Add client connection/disconnection handlers
    - Implement broadcast to all connected clients
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 10.2_

  - [x] 4.2 Implement WebSocket protocol and message format
    - Define JSON message format with type and data fields
    - Send immediate metrics on connection establishment
    - Broadcast metrics updates at collection interval
    - Handle ping/pong for connection keep-alive
    - Implement error message format
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 5. Implement HTTP REST API handlers

  - [x] 5.1 Create health check and full metrics endpoints

    - Implement `GET /api/health` endpoint
    - Implement `GET /api/metrics` for all metrics
    - Return JSON with proper error handling
    - _Requirements: 5.1, 5.6_

  - [x] 5.2 Create individual metrics endpoints

    - Implement `GET /api/metrics/cpu` for CPU metrics only
    - Implement `GET /api/metrics/memory` for memory metrics only
    - Implement `GET /api/metrics/network` for network metrics only
    - Implement `GET /api/metrics/disk` for disk metrics only
    - Implement `GET /api/metrics/gpu` for GPU metrics only
    - Implement `GET /api/metrics/system` for system info only
    - _Requirements: 5.2, 5.3, 5.4, 5.5_

  - [x] 5.3 Add CORS support for cross-origin requests
    - Configure Tower CORS middleware
    - Allow all origins by default (configurable)
    - Set appropriate CORS headers
    - _Requirements: 5.7_

- [x] 6. Implement Axum server setup and routing

  - [x] 6.1 Create Axum application with routing

    - Set up Axum router with all API endpoints
    - Add WebSocket upgrade handler at `/ws`
    - Configure static file serving for frontend
    - Add middleware for logging and CORS
    - _Requirements: 1.1, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.5, 8.1, 8.2_

  - [x] 6.2 Implement server lifecycle management
    - Bind server to configured host and port
    - Log startup information including accessible URLs
    - Implement graceful shutdown on SIGTERM/SIGINT
    - Clean up resources on shutdown
    - _Requirements: 1.1, 6.1, 6.2, 6.3, 9.5_

- [x] 7. Implement error handling and logging

  - [x] 7.1 Create error types and conversions

    - Define `ServerError` enum with variants for different error types
    - Implement conversions from soul-core-cli errors
    - Implement Display and Error traits
    - _Requirements: 9.1, 9.2, 9.3_

  - [x] 7.2 Add structured logging
    - Configure tracing/log for structured logging
    - Log server startup with configuration
    - Log metric collection errors without crashing
    - Log WebSocket connection events
    - Support verbose logging mode
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 8. Create main.rs entry point
  - Parse command-line arguments
  - Load configuration from all sources
  - Initialize metrics collector
  - Start Axum server
  - Handle startup errors gracefully
  - _Requirements: 1.1, 7.1, 7.2, 7.3, 9.5_

---

## Frontend Dual-Mode Implementation

- [x] 9. Add React Router for dual-mode routing

  - [x] 9.1 Install react-router-dom dependency

    - Add `react-router-dom` to package.json
    - Install dependencies
    - _Requirements: 8.1_

  - [x] 9.2 Implement routing structure in App.tsx
    - Wrap app with `BrowserRouter`
    - Create routes: `/` for WASM mode, `/full-soul` for backend mode
    - Keep existing WASM-based dashboard at `/`
    - Create new backend-connected dashboard at `/full-soul`
    - _Requirements: 8.1, 8.2, 8.3_

- [x] 10. Create backend API client

  - [x] 10.1 Implement HTTP client for REST API

    - Create `BackendApiClient` class with fetch-based methods
    - Implement `getMetrics()`, `getCpuMetrics()`, `getMemoryMetrics()`, etc.
    - Add error handling and retry logic
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 8.3_

  - [x] 10.2 Implement WebSocket client for real-time updates
    - Create `BackendWebSocketClient` class
    - Implement connection management (connect, disconnect, reconnect)
    - Add message parsing and callback system
    - Handle connection errors and reconnection
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 8.2, 8.3_

- [x] 11. Create backend metrics hooks

  - [x] 11.1 Implement useBackendMetrics hook

    - Connect to WebSocket on mount
    - Update metrics state on WebSocket messages
    - Handle connection status
    - Clean up on unmount
    - _Requirements: 4.1, 4.2, 8.3, 8.4_

  - [x] 11.2 Implement useMetricsSource hook
    - Detect current route (/ or /full-soul)
    - Return WASM metrics for `/` route
    - Return backend metrics for `/full-soul` route
    - Provide unified interface for both modes
    - _Requirements: 8.3, 8.4_

- [x] 12. Update UI components for dual-mode support

  - [x] 12.1 Create BackendDashboard component

    - Use same UI components as WASM dashboard
    - Connect to backend metrics via useBackendMetrics hook
    - Display connection status indicator
    - Show real network interface names (eth0, en0, wlan0)
    - _Requirements: 8.1, 8.4, 8.5_

  - [x] 12.2 Add mode indicator to UI
    - Display "WASM Mode" or "Backend Mode" in header
    - Add navigation links to switch between modes
    - Show connection status for backend mode
    - _Requirements: 8.1, 8.4_

- [x] 13. Update build process for static file serving

  - [x] 13.1 Configure frontend build output

    - Ensure Vite builds to `dist/` directory
    - Configure base path for both routes
    - _Requirements: 6.5, 8.1_

  - [x] 13.2 Create script to copy frontend to server
    - Add build script to copy `ui/dist/*` to `soul-web-server/static/`
    - Update documentation with build instructions
    - _Requirements: 6.5, 8.1_

---

## Integration and Testing

- [x] 14. Create integration between backend and frontend

  - [x] 14.1 Verify data format compatibility

    - Ensure backend JSON matches TypeScript interfaces
    - Test serialization/deserialization
    - Validate network interface data format
    - _Requirements: 2.4, 8.5_

  - [x] 14.2 Test WebSocket connection lifecycle
    - Test connection establishment
    - Test metrics streaming
    - Test reconnection on disconnect
    - Test multiple client connections
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 15. Write integration tests

  - [x] 15.1 Test HTTP API endpoints

    - Test all REST endpoints return valid JSON
    - Test error responses
    - Test CORS headers
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [x] 15.2 Test WebSocket functionality

    - Test WebSocket upgrade
    - Test metrics broadcast
    - Test client disconnection handling
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 15.3 Test metrics collection
    - Test metrics collection interval
    - Test network interface selection logic
    - Test error handling in collection
    - _Requirements: 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 9.2_

---

## Documentation and Deployment

- [x] 16. Create documentation

  - [x] 16.1 Write README for soul-web-server

    - Document installation and setup
    - Document configuration options
    - Document API endpoints
    - Provide usage examples
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 16.2 Update main project README
    - Document dual-mode architecture
    - Explain WASM vs Backend modes
    - Add network accessibility instructions
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 17. Create deployment configurations

  - [x] 17.1 Create systemd service file

    - Write service file for Linux systems
    - Document installation steps
    - _Requirements: 1.1, 6.1_

  - [x] 17.2 Create Docker configuration
    - Write Dockerfile for containerized deployment
    - Build both backend and frontend in container
    - Document Docker deployment
    - _Requirements: 1.1, 6.1, 6.5_

- [x] 18. Create build and release scripts
  - Create script to build backend server
  - Create script to build frontend
  - Create script to package release
  - Document release process
  - _Requirements: 1.1, 6.5_

---

## Performance and Optimization

- [ ] 19. Implement performance optimizations

  - [ ] 19.1 Optimize metrics collection

    - Ensure single collection serves all clients
    - Implement efficient caching with Arc<RwLock>
    - Verify collection completes within 100ms
    - _Requirements: 10.1, 10.2_

  - [ ] 19.2 Implement backpressure for slow clients

    - Detect slow WebSocket clients
    - Drop slow clients to prevent memory buildup
    - Log dropped connections
    - _Requirements: 10.3_

  - [ ] 19.3 Optimize static file serving
    - Set appropriate cache headers
    - Enable compression if available
    - _Requirements: 6.5_

- [ ] 20. Performance testing and validation

  - [ ] 20.1 Test metrics collection performance

    - Measure collection latency (target: <100ms)
    - Test with multiple concurrent clients
    - Monitor memory usage over time
    - _Requirements: 10.1, 10.4, 10.5_

  - [ ] 20.2 Test WebSocket broadcast performance
    - Test with 10+ concurrent clients
    - Measure broadcast latency
    - Verify no memory leaks
    - _Requirements: 10.2, 10.5_

---

## Notes

- The backend server reuses the existing `soul-core-cli` library for metrics collection, ensuring consistency between CLI and web interfaces
- The dual-mode frontend allows users to compare WASM (browser-restricted) vs native (full access) metrics
- The `/` route maintains backward compatibility with the existing WASM-based UI
- The `/full-soul` route provides the new backend-connected experience with real network interfaces
- All tasks are required for a comprehensive implementation from the start
