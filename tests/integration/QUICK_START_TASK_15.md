# Quick Start Guide: Task 15 Integration Tests

## Overview

Task 15 adds 50 new integration tests across 3 test files to verify HTTP API endpoints, WebSocket functionality, and metrics collection.

## Prerequisites

### 1. Build the Server

```bash
cd soul-web-server
cargo build --release
```

### 2. Start the Server

```bash
# From soul-web-server directory
./target/release/soul-web-server --port 8081

# Or from project root
./soul-web-server/target/release/soul-web-server --port 8081
```

**Important:** The server must be running on port 8081 before running the tests.

## Running the Tests

### Run All Task 15 Tests

```bash
cd tests
npx vitest run integration/http-api-endpoints.test.ts integration/websocket-functionality.test.ts integration/metrics-collection.test.ts
```

### Run Individual Test Files

```bash
cd tests

# HTTP API endpoints (24 tests)
npx vitest run integration/http-api-endpoints.test.ts

# WebSocket functionality (13 tests)
npx vitest run integration/websocket-functionality.test.ts

# Metrics collection (13 tests)
npx vitest run integration/metrics-collection.test.ts
```

### Run All Integration Tests (Including Task 14)

```bash
cd tests
npx vitest run integration/
```

## Test Files

### 1. http-api-endpoints.test.ts (24 tests)

Tests all REST API endpoints:

- Health check endpoint
- Full metrics endpoint
- Individual metrics endpoints (CPU, memory, network, disk, GPU, system)
- Error handling
- CORS headers
- Response performance

### 2. websocket-functionality.test.ts (13 tests)

Tests WebSocket functionality:

- WebSocket upgrade
- Metrics broadcast
- Client disconnection handling
- Message format
- Connection limits (10+ concurrent)

### 3. metrics-collection.test.ts (13 tests)

Tests metrics collection:

- Collection interval (1000ms)
- Network interface selection
- Error handling
- Collection performance (<100ms)

## Expected Results

When the server is running correctly, all tests should pass:

```
✓ integration/http-api-endpoints.test.ts (24)
✓ integration/websocket-functionality.test.ts (13)
✓ integration/metrics-collection.test.ts (13)

Test Files  3 passed (3)
     Tests  50 passed (50)
```

## Troubleshooting

### Server Not Running

If you see:

```
❌ Server is not running on http://localhost:8081.
Please start the server first:
  cd soul-web-server && cargo build --release
  ./target/release/soul-web-server --port 8081
```

**Solution:** Start the server as shown in the Prerequisites section.

### Port Already in Use

If port 8081 is already in use:

```bash
# Find the process using port 8081
lsof -i :8081

# Kill the process
kill -9 <PID>

# Or use a different port (requires updating test files)
./target/release/soul-web-server --port 8082
```

### Connection Timeout

If tests timeout:

1. Verify the server is running: `curl http://localhost:8081/api/health`
2. Check server logs for errors
3. Ensure port 8081 is not blocked by firewall
4. Try restarting the server

### WebSocket Connection Failures

If WebSocket tests fail:

1. Verify WebSocket endpoint: `wscat -c ws://localhost:8081/ws` (requires wscat)
2. Check server logs for WebSocket errors
3. Ensure the server's WebSocket handler is properly configured

## Test Coverage

Task 15 tests cover:

- ✅ 18 requirements (1.3, 2.1-2.5, 4.1-4.5, 5.1-5.7, 9.2, 10.1)
- ✅ All HTTP REST API endpoints
- ✅ WebSocket upgrade and protocol
- ✅ Metrics broadcast functionality
- ✅ Client disconnection handling
- ✅ Network interface selection logic
- ✅ Collection interval and performance
- ✅ Error handling
- ✅ CORS headers
- ✅ Concurrent connections (10+)

## Next Steps

After running the tests successfully:

1. Review test output for any warnings
2. Check server logs for any errors
3. Integrate tests into CI/CD pipeline
4. Use tests for regression testing before releases

## Documentation

For more details, see:

- [Integration Tests README](./README.md)
- [Task 15 Summary](./TASK_15_SUMMARY.md)
- [Integration Summary](./INTEGRATION_SUMMARY.md)
