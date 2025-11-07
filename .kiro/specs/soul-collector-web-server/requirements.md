# Requirements Document

## Introduction

The Soul Collector Web Server is a native Rust backend server that collects real-time system metrics and serves them to web clients over HTTP/WebSocket. Unlike the current WASM-based approach (which runs in the browser with security restrictions), this server runs natively on the host machine and can access all system resources including network interfaces, GPU, disk, and process information. Any browser on the network can connect to view comprehensive system metrics with the same data quality as the CLI tool.

## Glossary

- **Soul Collector Web Server**: Native Rust HTTP/WebSocket server that collects and serves system metrics
- **System Metrics**: CPU, memory, disk, network, GPU, and process information collected from the host system
- **Web Client**: Browser-based React application that displays metrics from the server
- **Native Collection**: Direct system API access (not WASM) for unrestricted metric gathering
- **Real-time Updates**: Continuous metric streaming via WebSocket connections
- **Network Interface**: Physical or virtual network adapter (eth0, en0, wlan0, etc.)
- **Active Interface**: Network interface with non-zero traffic or UP status
- **Host Machine**: The physical/virtual machine where the server runs

## Requirements

### Requirement 1: Native Backend Server

**User Story:** As a system administrator, I want a native Rust server running on my machine, so that I can collect real system metrics without browser security restrictions.

#### Acceptance Criteria

1. WHEN the server binary is executed, THE Soul Collector Web Server SHALL start an HTTP server on a configurable port (default 8080)
2. WHEN the server starts, THE Soul Collector Web Server SHALL initialize native system metric collection using the existing soul-core-cli library
3. WHEN the server is running, THE Soul Collector Web Server SHALL collect metrics at a configurable interval (default 1000ms)
4. WHEN a client connects, THE Soul Collector Web Server SHALL serve the React frontend as static files
5. WHERE the server is configured with a custom port, THE Soul Collector Web Server SHALL bind to the specified port

### Requirement 2: Real Network Interface Data

**User Story:** As a network administrator, I want to see real network interface metrics (eth0, en0, wlan0), so that I can monitor actual network traffic on the server machine.

#### Acceptance Criteria

1. WHEN network metrics are collected, THE Soul Collector Web Server SHALL use native system calls to gather interface data (not browser APIs)
2. WHEN multiple network interfaces exist, THE Soul Collector Web Server SHALL return all active interfaces with non-zero traffic
3. IF no interfaces have active traffic, THEN THE Soul Collector Web Server SHALL default to showing eth0 on Linux or en0 on macOS
4. WHEN an interface is active, THE Soul Collector Web Server SHALL report bytes received, bytes transmitted, packets, and interface status
5. WHEN calculating traffic rates, THE Soul Collector Web Server SHALL compute bytes per second based on time deltas between collections

### Requirement 3: Complete Metrics Parity with CLI

**User Story:** As a developer, I want the web interface to show the same metrics as the CLI tool, so that I have consistent monitoring across interfaces.

#### Acceptance Criteria

1. WHEN metrics are requested, THE Soul Collector Web Server SHALL provide CPU usage per core and overall average
2. WHEN metrics are requested, THE Soul Collector Web Server SHALL provide memory usage including total, used, available, and swap
3. WHEN metrics are requested, THE Soul Collector Web Server SHALL provide disk usage for all mounted volumes
4. WHEN metrics are requested, THE Soul Collector Web Server SHALL provide network statistics for all interfaces
5. WHERE GPU hardware is present, THE Soul Collector Web Server SHALL provide GPU utilization and memory usage
6. WHEN metrics are requested, THE Soul Collector Web Server SHALL provide system information including OS, kernel, hostname, and uptime
7. WHEN metrics are requested, THE Soul Collector Web Server SHALL provide process information including count and load averages

### Requirement 4: WebSocket Real-time Streaming

**User Story:** As a monitoring user, I want metrics to update automatically in real-time, so that I can see live system performance without manual refreshes.

#### Acceptance Criteria

1. WHEN a client connects via WebSocket, THE Soul Collector Web Server SHALL establish a persistent connection
2. WHEN metrics are collected, THE Soul Collector Web Server SHALL broadcast updated metrics to all connected WebSocket clients
3. WHEN a WebSocket connection is established, THE Soul Collector Web Server SHALL immediately send current metrics
4. IF a WebSocket connection fails, THEN THE Soul Collector Web Server SHALL clean up resources and log the disconnection
5. WHEN multiple clients are connected, THE Soul Collector Web Server SHALL send metrics to all clients simultaneously

### Requirement 5: HTTP REST API Endpoints

**User Story:** As an API consumer, I want HTTP endpoints to fetch metrics on-demand, so that I can integrate with other tools and scripts.

#### Acceptance Criteria

1. WHEN a GET request is made to /api/metrics, THE Soul Collector Web Server SHALL return current system metrics as JSON
2. WHEN a GET request is made to /api/metrics/cpu, THE Soul Collector Web Server SHALL return only CPU metrics
3. WHEN a GET request is made to /api/metrics/memory, THE Soul Collector Web Server SHALL return only memory metrics
4. WHEN a GET request is made to /api/metrics/network, THE Soul Collector Web Server SHALL return only network metrics
5. WHEN a GET request is made to /api/metrics/disk, THE Soul Collector Web Server SHALL return only disk metrics
6. WHEN a GET request is made to /api/health, THE Soul Collector Web Server SHALL return server health status
7. WHEN any API request is made, THE Soul Collector Web Server SHALL include CORS headers to allow cross-origin requests

### Requirement 6: Network Accessibility

**User Story:** As a remote user, I want to access the web interface from any device on my network, so that I can monitor the server from my phone, tablet, or another computer.

#### Acceptance Criteria

1. WHEN the server starts, THE Soul Collector Web Server SHALL bind to 0.0.0.0 to accept connections from any network interface
2. WHEN a remote client connects, THE Soul Collector Web Server SHALL serve the same interface as local clients
3. WHEN the server starts, THE Soul Collector Web Server SHALL log the accessible URLs including LAN IP addresses
4. WHERE firewall rules permit, THE Soul Collector Web Server SHALL accept connections from remote network clients
5. WHEN serving static files, THE Soul Collector Web Server SHALL set appropriate cache headers for performance

### Requirement 7: Configuration Management

**User Story:** As a system operator, I want to configure server settings via command-line arguments or config file, so that I can customize behavior for my environment.

#### Acceptance Criteria

1. WHEN the server is started with --port argument, THE Soul Collector Web Server SHALL use the specified port
2. WHEN the server is started with --interval argument, THE Soul Collector Web Server SHALL collect metrics at the specified interval
3. WHEN the server is started with --host argument, THE Soul Collector Web Server SHALL bind to the specified host address
4. WHERE a config file exists at ~/.soul-collector/server.toml, THE Soul Collector Web Server SHALL load configuration from the file
5. WHEN command-line arguments conflict with config file, THE Soul Collector Web Server SHALL prioritize command-line arguments

### Requirement 8: Frontend Integration

**User Story:** As a web user, I want the existing React UI to work seamlessly with the new backend, so that I get a familiar interface with real data.

#### Acceptance Criteria

1. WHEN the React frontend loads, THE Soul Collector Web Server SHALL serve the built static files
2. WHEN the frontend initializes, THE Soul Collector Web Server SHALL provide a WebSocket endpoint at /ws
3. WHEN the frontend requests metrics, THE Soul Collector Web Server SHALL respond with data in the same format as the current WASM bridge
4. WHEN network data is received, THE Soul Collector Web Server SHALL include real interface names (eth0, en0, wlan0)
5. WHEN the frontend displays metrics, THE Soul Collector Web Server SHALL ensure all data types match the existing TypeScript interfaces

### Requirement 9: Error Handling and Logging

**User Story:** As a system administrator, I want clear error messages and logs, so that I can troubleshoot issues quickly.

#### Acceptance Criteria

1. WHEN the server encounters an error, THE Soul Collector Web Server SHALL log the error with timestamp and context
2. WHEN metric collection fails, THE Soul Collector Web Server SHALL continue serving cached data and log the failure
3. WHEN a client connection fails, THE Soul Collector Web Server SHALL log the failure without crashing
4. WHERE verbose logging is enabled, THE Soul Collector Web Server SHALL log all metric collections and client connections
5. WHEN the server starts, THE Soul Collector Web Server SHALL log the configuration and listening addresses

### Requirement 10: Performance and Resource Management

**User Story:** As a performance-conscious user, I want the server to use minimal resources, so that monitoring doesn't impact system performance.

#### Acceptance Criteria

1. WHEN collecting metrics, THE Soul Collector Web Server SHALL complete collection within 100ms on typical hardware
2. WHEN multiple clients are connected, THE Soul Collector Web Server SHALL use a single metric collection for all clients
3. WHEN memory usage exceeds reasonable limits, THE Soul Collector Web Server SHALL implement backpressure on WebSocket connections
4. WHEN no clients are connected, THE Soul Collector Web Server SHALL continue collecting metrics but reduce broadcast overhead
5. WHEN the server runs continuously, THE Soul Collector Web Server SHALL maintain stable memory usage without leaks
