# Backend-Frontend Integration Tests

This directory contains integration tests that verify the compatibility and functionality between the Rust backend server and the React frontend.

## Test Files

### 1. data-format-compatibility.test.ts

**Requirements: 2.4, 8.5**

Tests that verify the backend server's JSON responses match the TypeScript interfaces expected by the frontend:

- SystemMetrics structure validation
- MetricsMetadata structure validation
- CPU, Memory, Disk, Network, GPU, and SystemInfo structure validation
- Network interface data format (interface_name field)
- Serialization/deserialization compatibility
- Field naming consistency (snake_case)
- Individual metrics endpoints

### 2. websocket-lifecycle.test.ts

**Requirements: 4.1, 4.2, 4.3, 4.4, 4.5**

Tests that verify the WebSocket connection lifecycle:

- Connection establishment
- Initial metrics delivery
- Continuous metrics streaming
- Client disconnection handling
- Multiple concurrent client connections
- Reconnection after disconnect
- Message format consistency

### 3. http-api-endpoints.test.ts

**Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7**

Tests that verify all REST API endpoints return valid JSON, handle errors correctly, and include proper CORS headers:

- Health check endpoint (/api/health)
- Full metrics endpoint (/api/metrics)
- Individual metrics endpoints (CPU, memory, network, disk, GPU, system)
- Error responses for non-existent endpoints
- CORS headers on all endpoints
- OPTIONS preflight request handling
- Response performance

### 4. websocket-functionality.test.ts

**Requirements: 4.1, 4.2, 4.3, 4.4, 4.5**

Tests that verify WebSocket upgrade, metrics broadcast, and client disconnection handling:

- WebSocket upgrade from HTTP
- Connection acceptance at /ws endpoint
- Rejection of non-WebSocket endpoints
- Metrics broadcast to all connected clients
- Regular interval broadcasting
- Complete metrics data in broadcasts
- Graceful and abrupt client disconnection
- Resource cleanup after disconnection
- Continued service to other clients
- Message format and JSON structure
- Ping/pong keep-alive
- Support for 10+ concurrent connections

### 5. metrics-collection.test.ts

**Requirements: 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 9.2, 10.1**

Tests that verify metrics collection interval, network interface selection logic, and error handling:

- Collection at configured interval (default 1000ms)
- Consistent collection over time
- Active network interface selection
- Prioritization of interfaces with traffic
- Default interface inclusion (eth0/en0)
- Interface status reporting
- Traffic rate calculations
- Multiple network interface handling
- Error handling and cached data serving
- Rapid successive request handling
- Collection performance (<100ms target)
- Consistent collection performance

## Running the Tests

### Prerequisites

1. **Build the backend server:**

   ```bash
   cd soul-web-server
   cargo build --release
   ```

2. **Start the server on port 8081:**

   ```bash
   ./soul-web-server/target/release/soul-web-server --port 8081
   ```

   Or from the soul-web-server directory:

   ```bash
   ./target/release/soul-web-server --port 8081
   ```

### Run All Integration Tests

```bash
cd tests
npx vitest run integration/
```

### Run Specific Test Files

```bash
# Data format compatibility tests
cd tests
npx vitest run integration/data-format-compatibility.test.ts

# WebSocket lifecycle tests
cd tests
npx vitest run integration/websocket-lifecycle.test.ts

# HTTP API endpoints tests
cd tests
npx vitest run integration/http-api-endpoints.test.ts

# WebSocket functionality tests
cd tests
npx vitest run integration/websocket-functionality.test.ts

# Metrics collection tests
cd tests
npx vitest run integration/metrics-collection.test.ts
```

### Run Tests in Watch Mode (for development)

```bash
cd tests
npx vitest integration/
```

## Test Configuration

The tests use the following configuration:

- **Server Port:** 8081 (to avoid conflicts with default 8080)
- **Server Host:** localhost
- **HTTP Base URL:** http://localhost:8081
- **WebSocket URL:** ws://localhost:8081/ws

## Expected Test Results

All tests should pass when:

1. The backend server is running and accessible
2. The server is collecting metrics successfully
3. The WebSocket endpoint is functioning correctly
4. The data format matches the TypeScript interfaces

## Troubleshooting

### Server Not Running Error

If you see:

```
❌ Server is not running on http://localhost:8081.
Please start the server first:
  cd soul-web-server && cargo build --release
  ./target/release/soul-web-server --port 8081
```

**Solution:** Start the server as described in the Prerequisites section.

### Connection Timeout

If tests timeout:

1. Verify the server is running: `curl http://localhost:8081/api/health`
2. Check server logs for errors
3. Ensure port 8081 is not blocked by firewall
4. Try restarting the server

### WebSocket Connection Failures

If WebSocket tests fail:

1. Verify WebSocket endpoint: `wscat -c ws://localhost:8081/ws` (requires wscat: `npm install -g wscat`)
2. Check server logs for WebSocket errors
3. Ensure the server's WebSocket handler is properly configured

### Data Format Mismatches

If data format tests fail:

1. Check the Rust struct definitions in `soul-core-cli/src/metrics/`
2. Verify TypeScript interfaces in the test files match the Rust structs
3. Ensure serde serialization is using snake_case (default)
4. Check for any recent changes to the metrics structures

## Continuous Integration

These tests can be integrated into CI/CD pipelines:

```yaml
# Example GitHub Actions workflow
- name: Build backend server
  run: |
    cd soul-web-server
    cargo build --release

- name: Start server
  run: |
    ./soul-web-server/target/release/soul-web-server --port 8081 &
    sleep 2

- name: Run integration tests
  run: |
    cd tests
    npm ci
    npx vitest run integration/

- name: Stop server
  run: pkill soul-web-server
```

## Test Coverage

These integration tests verify:

- ✅ Backend-Frontend data format compatibility
- ✅ HTTP REST API endpoints (all endpoints)
- ✅ WebSocket connection establishment and upgrade
- ✅ Real-time metrics streaming
- ✅ Multiple client support (10+ concurrent connections)
- ✅ Connection lifecycle management
- ✅ Network interface data format (Requirement 2.4)
- ✅ Network interface selection logic (Requirements 2.1-2.5)
- ✅ TypeScript interface compatibility (Requirement 8.5)
- ✅ WebSocket protocol (Requirements 4.1-4.5)
- ✅ CORS headers (Requirement 5.7)
- ✅ Error handling (Requirement 9.2)
- ✅ Collection interval (Requirement 1.3)
- ✅ Collection performance (Requirement 10.1)
- ✅ Metrics broadcast functionality
- ✅ Client disconnection handling
- ✅ Resource cleanup
- ✅ Response performance

## Related Documentation

- [Backend Server README](../../soul-web-server/README.md)
- [Backend Server Configuration](../../soul-web-server/CONFIG.md)
- [Backend Server Build Guide](../../soul-web-server/BUILD.md)
- [Design Document](../../.kiro/specs/soul-collector-web-server/design.md)
- [Requirements Document](../../.kiro/specs/soul-collector-web-server/requirements.md)
