# Soul Collector - End-to-End Testing Plan

## Overview

This document outlines a comprehensive integration testing strategy for the Soul Collector system, ensuring proper validation of the CLI-to-Web data flow with automatic cleanup and error handling.

## Testing Philosophy

- **Sequential Phase Execution**: Each phase must pass before proceeding
- **Automatic Cleanup**: All processes and resources cleaned up regardless of test outcome
- **Comprehensive Coverage**: Test individual components and full integration
- **Error Recovery**: Proper handling of failures with detailed reporting

## Phase 1: Pre-Test Setup & Validation

### Environment Check

- [ ] Verify Rust toolchain with `wasm32-unknown-unknown` target
- [ ] Confirm Node.js version matches `.nvmrc` requirements
- [ ] Check `wasm-pack` availability
- [ ] Validate port availability (3000 for web server)
- [ ] Ensure Chrome/Chromium available for DevTools testing

### Clean State Preparation

```bash
# Stop existing processes
pkill -f "soul-collector" 2>/dev/null || true
pkill -f "npm run dev" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true

# Clean ports
lsof -ti:3000 | xargs kill -9 2>/dev/null || true

# Remove build artifacts
rm -rf soul-collector-web/wasm-bridge/pkg
rm -rf soul-collector-web/ui/dist
rm -rf soul-core-cli/target/wasm32-unknown-unknown

# Reset test data
rm -rf temp_test_files/
mkdir -p temp_test_files/logs
```

## Phase 2: Component Testing (Sequential)

### 2A: CLI Standalone Testing

**Objective**: Verify CLI functionality in isolation

**Test Steps**:

1. Build CLI in release mode
2. Test system metrics collection
3. Validate JSON output format
4. Test process monitoring with thresholds
5. Verify performance benchmarks

**Success Criteria**:

- [ ] `cargo build --release` completes without errors
- [ ] `cargo test` passes all 44+ unit tests
- [ ] CLI produces valid system metrics JSON
- [ ] Process monitoring generates alerts when thresholds exceeded
- [ ] Memory usage remains under 50MB during operation
- [ ] Metrics collection completes within 2 seconds

**Test Commands**:

```bash
cd soul-core-cli
cargo build --release
cargo test
./target/release/soul-collector snapshot --format json > test_output.json
./target/release/soul-collector monitor --interval 1000 --cpu-threshold 80 --memory-threshold 90 &
CLI_PID=$!
sleep 10
kill $CLI_PID
```

### 2B: WASM Module Testing

**Objective**: Validate WASM compilation and browser compatibility

**Test Steps**:

1. Compile Rust to WASM with browser-compatible timing
2. Test WASM exports in Node.js environment
3. Verify FFI protocol compliance
4. Check memory management

**Success Criteria**:

- [ ] `wasm-pack build` completes without errors
- [ ] All WASM exports are accessible
- [ ] No runtime panics in browser environment
- [ ] TypeScript definitions generated correctly
- [ ] Memory usage stable during repeated calls

**Test Commands**:

```bash
cd soul-core-cli
wasm-pack build --target web --out-dir ../soul-collector-web/wasm-bridge/pkg --features wasm
node -e "
const wasm = require('./soul-collector-web/wasm-bridge/pkg/soul_core.js');
wasm.default().then(() => {
  console.log('WASM test:', wasm.test_wasm_export());
  console.log('Monitoring active:', wasm.is_monitoring_active());
});
"
```

### 2C: Web UI Component Testing

**Objective**: Test React components and theme system

**Test Steps**:

1. Build web components
2. Test theme switching functionality
3. Verify error handling and retry mechanisms
4. Validate component rendering

**Success Criteria**:

- [ ] `npm run build` completes without errors
- [ ] All React component tests pass
- [ ] Theme switching works between RETRO GREEN and KIRO PURPLE GHOST
- [ ] Error states display correctly
- [ ] Retry buttons function properly
- [ ] CRT aesthetic renders correctly

**Test Commands**:

```bash
cd soul-collector-web
npm install
npm run build
npm test
```

## Phase 3: Integration Testing (Full Stack)

### 3A: WASM-Web Integration

**Objective**: Test WASM module loading in browser environment

**Background Processes Required**:

- Development server on port 3000
- Chrome DevTools for browser automation

**Test Steps**:

1. Start development server in background
2. Load web UI in headless Chrome
3. Test WASM module initialization
4. Verify callback registration
5. Test basic WASM function calls

**Success Criteria**:

- [ ] Development server starts without errors
- [ ] Web UI loads in browser
- [ ] WASM bridge initializes successfully
- [ ] No JavaScript console errors
- [ ] Basic WASM functions execute

**Implementation**:

```bash
# Start development server
start_dev_server() {
    cd soul-collector-web
    npm run dev:ui > temp_test_files/logs/dev_server.log 2>&1 &
    DEV_SERVER_PID=$!

    # Wait for server ready
    timeout 30 bash -c 'until curl -s http://localhost:3000 > /dev/null; do sleep 1; done'
    echo "✅ Dev server started (PID: $DEV_SERVER_PID)"
}

# Test with Chrome DevTools
test_wasm_integration() {
    google-chrome --headless --remote-debugging-port=9222 &
    CHROME_PID=$!

    # Add to cleanup trap
    trap "kill $CHROME_PID $DEV_SERVER_PID 2>/dev/null || true; cleanup" EXIT ERR

    # Run browser tests
    node test_scripts/chrome_wasm_test.js
}
```

### 3B: Mock Data Flow Testing

**Objective**: Verify data flows through React components

**Test Steps**:

1. Inject mock system metrics into WASM bridge
2. Verify data propagation to React components
3. Test real-time updates simulation
4. Validate error state handling

**Success Criteria**:

- [ ] Mock data displays in UI components
- [ ] Real-time updates work correctly
- [ ] Error states trigger and recover properly
- [ ] Theme switching works during data updates
- [ ] Performance remains smooth with frequent updates

### 3C: CLI-Web Bridge Testing (Future Enhancement)

**Objective**: Test live data streaming from CLI to Web UI

**Background Processes Required**:

- CLI monitor process
- Development server
- WebSocket/HTTP bridge (when implemented)

**Test Steps**:

1. Start CLI in monitoring mode
2. Establish communication channel
3. Test real-time data streaming
4. Verify alert generation and display

**Success Criteria**:

- [ ] CLI generates continuous metrics
- [ ] Data streams to web UI in real-time
- [ ] Alerts appear in web interface
- [ ] Connection recovery works after interruption

## Phase 4: End-to-End Scenarios

### 4A: User Workflow Testing

**Test Scenarios**:

1. **Theme Switching During Updates**

   - Start monitoring
   - Switch themes while data updates
   - Verify no visual glitches or data loss

2. **Error Recovery Flow**

   - Simulate WASM errors
   - Test retry button functionality
   - Verify automatic recovery

3. **Browser Refresh Persistence**

   - Load UI with active monitoring
   - Refresh browser
   - Verify state restoration

4. **Long-Running Session**
   - Run monitoring for 10+ minutes
   - Check for memory leaks
   - Verify performance stability

### 4B: Stress Testing

**Performance Benchmarks**:

- [ ] Handle 100+ metric updates per second
- [ ] Support multiple browser tabs simultaneously
- [ ] Memory usage remains under 200MB after 1 hour
- [ ] CPU usage stays below 10% during normal operation
- [ ] UI remains responsive under high load

**Test Implementation**:

```bash
# Stress test script
stress_test() {
    # Start high-frequency monitoring
    ./soul-collector monitor --interval 100 &
    CLI_PID=$!

    # Monitor resource usage
    top -p $CLI_PID -b -n 360 > temp_test_files/logs/performance.log &

    # Run for 1 hour
    sleep 3600

    # Analyze results
    analyze_performance_log temp_test_files/logs/performance.log
}
```

## Phase 5: Cleanup & Reporting

### Automatic Cleanup (Always Executed)

**Process Cleanup**:

```bash
cleanup() {
    echo "🧹 Cleaning up processes and resources..."

    # Kill background processes
    [[ -n $DEV_SERVER_PID ]] && kill $DEV_SERVER_PID 2>/dev/null || true
    [[ -n $CLI_MONITOR_PID ]] && kill $CLI_MONITOR_PID 2>/dev/null || true
    [[ -n $CHROME_PID ]] && kill $CHROME_PID 2>/dev/null || true

    # Clean by process name
    pkill -f "soul-collector" 2>/dev/null || true
    pkill -f "npm run dev" 2>/dev/null || true
    pkill -f "vite" 2>/dev/null || true
    pkill -f "chrome.*remote-debugging" 2>/dev/null || true

    # Clean ports
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    lsof -ti:9222 | xargs kill -9 2>/dev/null || true

    # Clean temporary files
    rm -rf temp_test_files/
    rm -rf soul-collector-web/wasm-bridge/pkg

    echo "✅ Cleanup completed"
}

# Set trap for cleanup on exit/error
trap cleanup EXIT ERR INT TERM
```

### Test Execution Framework

**Main Test Script Structure**:

```bash
#!/bin/bash
set -e  # Exit on any error

# Global variables for process tracking
DEV_SERVER_PID=""
CLI_MONITOR_PID=""
CHROME_PID=""
TEST_START_TIME=$(date +%s)

# Test phase execution
run_phase() {
    local phase_name=$1
    local phase_function=$2

    echo "🔍 Starting Phase: $phase_name"
    echo "⏰ $(date)"

    if $phase_function; then
        echo "✅ Phase $phase_name: PASSED"
        return 0
    else
        echo "❌ Phase $phase_name: FAILED"
        return 1
    fi
}

# Main execution
main() {
    echo "🚀 Starting Soul Collector End-to-End Testing"
    echo "📅 $(date)"

    run_phase "Pre-Test Setup" setup_environment
    run_phase "CLI Testing" test_cli_standalone
    run_phase "WASM Testing" test_wasm_module
    run_phase "Web UI Testing" test_web_components
    run_phase "WASM Integration" test_wasm_web_integration
    run_phase "Mock Data Flow" test_mock_data_flow
    run_phase "User Workflows" test_user_workflows
    run_phase "Stress Testing" run_stress_tests

    generate_test_report
    echo "🎉 All tests completed successfully!"
}

# Execute main function
main "$@"
```

### Reporting & Metrics

**Test Report Generation**:

```bash
generate_test_report() {
    local test_end_time=$(date +%s)
    local test_duration=$((test_end_time - TEST_START_TIME))

    cat > temp_test_files/test_report.md << EOF
# Soul Collector Test Report

**Test Date**: $(date)
**Duration**: ${test_duration} seconds
**Status**: $([ $? -eq 0 ] && echo "✅ PASSED" || echo "❌ FAILED")

## Phase Results
$(cat temp_test_files/logs/phase_results.log)

## Performance Metrics
- CLI Build Time: $(grep "build_time" temp_test_files/logs/metrics.log)
- WASM Compile Time: $(grep "wasm_time" temp_test_files/logs/metrics.log)
- Web Build Time: $(grep "web_time" temp_test_files/logs/metrics.log)

## Error Summary
$(cat temp_test_files/logs/errors.log 2>/dev/null || echo "No errors detected")

## Resource Usage
$(cat temp_test_files/logs/performance.log | tail -10)
EOF

    echo "📊 Test report generated: temp_test_files/test_report.md"
}
```

## Usage Instructions

### Running the Full Test Suite

```bash
# Make script executable
chmod +x run_e2e_tests.sh

# Execute all tests
./run_e2e_tests.sh

# Run specific phase only
./run_e2e_tests.sh --phase cli

# Run with verbose output
./run_e2e_tests.sh --verbose

# Generate report only
./run_e2e_tests.sh --report-only
```

### Continuous Integration Integration

```yaml
# .github/workflows/e2e-tests.yml
name: End-to-End Tests
on: [push, pull_request]

jobs:
  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version-file: ".nvmrc"
      - name: Setup Rust
        uses: actions-rs/toolchain@v1
        with:
          toolchain: stable
          target: wasm32-unknown-unknown
      - name: Run E2E Tests
        run: ./run_e2e_tests.sh
      - name: Upload Test Report
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-report
          path: temp_test_files/test_report.md
```

## Troubleshooting Guide

### Common Issues

**Port Already in Use**:

```bash
# Kill processes using port 3000
lsof -ti:3000 | xargs kill -9
```

**WASM Compilation Fails**:

```bash
# Reinstall wasm-pack
cargo install wasm-pack --force
rustup target add wasm32-unknown-unknown
```

**Chrome DevTools Connection Issues**:

```bash
# Check Chrome process
ps aux | grep chrome
# Kill existing Chrome instances
pkill -f chrome
```

**Memory Issues During Testing**:

```bash
# Monitor memory usage
watch -n 1 'free -h && ps aux --sort=-%mem | head -10'
```

This comprehensive testing plan ensures reliable validation of the entire Soul Collector system with proper cleanup and detailed reporting.
