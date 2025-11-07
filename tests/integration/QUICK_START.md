# Quick Start: Integration Tests

## TL;DR

```bash
# Terminal 1: Start the server
cd soul-web-server && cargo build --release
./target/release/soul-web-server --port 8081

# Terminal 2: Run tests
cd tests
npx vitest run integration/
```

## What These Tests Do

### Data Format Tests

Verify that JSON from the backend matches TypeScript interfaces in the frontend.

**Key Checks:**

- ✅ All fields present and correct types
- ✅ Network interfaces use `interface_name` field
- ✅ Snake_case naming (cpu_usage, not cpuUsage)
- ✅ Serialization works correctly

### WebSocket Tests

Verify that WebSocket connections work correctly.

**Key Checks:**

- ✅ Connection establishes
- ✅ Metrics stream continuously
- ✅ Multiple clients supported
- ✅ Reconnection works

## Quick Troubleshooting

### "Server is not running"

```bash
# Check if server is running
curl http://localhost:8081/api/health

# If not, start it
cd soul-web-server
./target/release/soul-web-server --port 8081
```

### "Connection timeout"

```bash
# Check if port is in use
lsof -i :8081

# Kill existing process if needed
pkill soul-web-server

# Restart server
./soul-web-server/target/release/soul-web-server --port 8081
```

### "WebSocket connection failed"

```bash
# Test WebSocket manually (requires wscat)
npm install -g wscat
wscat -c ws://localhost:8081/ws

# You should see metrics streaming
```

## Test Output

### Success

```
✓ integration/data-format-compatibility.test.ts (11)
✓ integration/websocket-lifecycle.test.ts (7)

Test Files  2 passed (2)
     Tests  18 passed (18)
```

### Failure

If tests fail, check:

1. Is the server running?
2. Is it on port 8081?
3. Are there any errors in server logs?
4. Did the backend code change recently?

## CI/CD Integration

```yaml
# .github/workflows/integration-tests.yml
- name: Run Integration Tests
  run: |
    cd soul-web-server && cargo build --release
    ./target/release/soul-web-server --port 8081 &
    sleep 2
    cd ../tests && npx vitest run integration/
    pkill soul-web-server
```

## Files

- `data-format-compatibility.test.ts` - HTTP API tests
- `websocket-lifecycle.test.ts` - WebSocket tests
- `README.md` - Full documentation
- `INTEGRATION_SUMMARY.md` - Detailed summary

## Requirements Tested

- **2.4** - Network interface data format
- **4.1** - WebSocket connection
- **4.2** - Metrics broadcasting
- **4.3** - Immediate metrics
- **4.4** - Connection failure handling
- **4.5** - Multiple clients
- **8.5** - Frontend integration

## Need Help?

See `README.md` for detailed documentation and troubleshooting.
