# Soul Collector E2E Testing Framework

Comprehensive end-to-end testing framework for the Frankenstein Soul Collector project using MCP (Model Context Protocol) tools for browser automation and CLI validation.

## Overview

This testing framework validates the complete Soul Collector system including:

- **CLI functionality** - System monitoring, output formats, argument parsing
- **Web interface** - Theme switching, responsive design, CRT effects
- **WASM integration** - Bridge layer, real-time data flow, error handling
- **Cross-platform compatibility** - Different OS support, error scenarios
- **Performance** - Metric collection times, UI responsiveness

## Test Suites

### 1. Browser Automation Tests (`browser-automation.test.ts`)

Tests web interface functionality using Chrome DevTools MCP:

- ✅ Theme switching (Retro Green ↔ Kiro Purple Ghost)
- ✅ CRT effects validation (scanlines, phosphor glow, screen flicker)
- ✅ Responsive design across viewport sizes (mobile, tablet, desktop, wide)
- ✅ Scrollable container functionality
- ✅ Touch interaction support
- ✅ Component rendering validation

**Requirements Covered:** 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.8

### 2. CLI Validation Tests (`cli-validation.test.ts`)

Tests CLI tool functionality using bash execution:

- ✅ Command execution (help, version, invalid commands)
- ✅ System monitoring (snapshot, monitor with intervals)
- ✅ Output format validation (JSON, table, CSV)
- ✅ Real system monitoring accuracy
- ✅ Error handling and edge cases
- ✅ Performance and resource usage

**Requirements Covered:** 8.1, 8.5

### 3. Integrated System Tests (`integrated-system.test.ts`)

Tests CLI + Web interface integration:

- ✅ WASM bridge initialization and data flow
- ✅ Real-time metric display in web interface
- ✅ Process monitoring with scrollable lists
- ✅ Alert system integration
- ✅ Feature parity validation between CLI and web
- ✅ Performance testing with high-frequency updates

**Requirements Covered:** 8.1, 8.4, 8.6, 9.4, 9.6

### 4. Cross-Platform & Error Tests (`cross-platform-error.test.ts`)

Tests platform compatibility and error scenarios:

- ✅ Cross-platform CLI functionality
- ✅ WASM initialization error handling
- ✅ System access error scenarios
- ✅ Resource unavailability graceful degradation
- ✅ Error recovery mechanisms

**Requirements Covered:** 8.5, 8.7

## Prerequisites

### System Requirements

- **Node.js** >= 18.17.0
- **Rust** with Cargo (latest stable)
- **wasm-pack** (for WASM compilation)
- **Chrome/Chromium** (for browser automation via MCP)

### MCP Tools Required

The tests use MCP (Model Context Protocol) tools for browser automation and system interaction:

- **Chrome DevTools MCP** - Browser automation, screenshot capture, DOM interaction
- **Bash Execution MCP** - CLI command execution, process management

## Installation

1. **Install test dependencies:**

   ```bash
   cd tests
   npm install
   ```

2. **Setup test directories:**

   ```bash
   npm run setup
   ```

3. **Ensure MCP tools are configured** in your Kiro environment

## Running Tests

### Quick Start

Run all tests with the comprehensive test runner:

```bash
./run-e2e-tests.sh
```

### Individual Test Suites

```bash
# CLI tests only
./run-e2e-tests.sh cli

# Web interface tests only
./run-e2e-tests.sh web

# Integration tests only
./run-e2e-tests.sh integration

# Error scenario tests only
./run-e2e-tests.sh error
```

### Using npm Scripts

```bash
# Run all tests
npm test

# Run specific test file
npm run test:browser
npm run test:cli
npm run test:integration
npm run test:cross-platform

# Watch mode for development
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Test Configuration

### Environment Variables

```bash
# Test timeouts (optional)
export TEST_TIMEOUT=300          # 5 minutes
export BROWSER_TIMEOUT=15000     # 15 seconds
export CLI_BUILD_TIMEOUT=60000   # 60 seconds

# Test URLs (optional)
export WEB_URL=http://localhost:5173
export CLI_PATH=../soul-core-cli
export WEB_PATH=../soul-collector-web
```

### Mock Mode

If MCP tools are not available, the framework automatically enables mock mode for development:

```bash
# Force mock mode
export FORCE_MOCK_MODE=true
npm test
```

## Test Output

### Screenshots

Browser automation tests capture screenshots in `screenshots/`:

- `theme-before.png` / `theme-after.png` - Theme switching validation
- `responsive-mobile.png` / `responsive-desktop.png` - Responsive design validation

### Test Reports

Comprehensive test reports are generated in markdown format:

- Test execution summary
- Coverage information
- Screenshot references
- Performance metrics

### Logs

Test execution logs include:

- System requirement checks
- Build process output
- Test execution details
- Error diagnostics

## Development

### Adding New Tests

1. **Create test file** in appropriate directory (`e2e/`)
2. **Follow naming convention** (`*.test.ts`)
3. **Use MCP tools** for browser/system interaction
4. **Add to test runner** script if needed

### Test Structure

```typescript
describe("Test Suite Name", () => {
  beforeAll(async () => {
    // Setup (build CLI, start servers, etc.)
  });

  afterAll(async () => {
    // Cleanup (stop processes, close browsers, etc.)
  });

  describe("Feature Category", () => {
    it("should validate specific behavior", async () => {
      // Test implementation using MCP tools
      const result = await mcp_chrome_devtools_evaluate_script({
        function: `() => { /* test logic */ }`,
      });

      expect(result).toBe(expectedValue);
    });
  });
});
```

### MCP Tool Usage

#### Browser Automation

```typescript
// Create new page
await mcp_chrome_devtools_new_page({ url: "http://localhost:5173" });

// Take screenshot
await mcp_chrome_devtools_take_screenshot({
  filePath: "screenshots/test.png",
});

// Execute JavaScript
const result = await mcp_chrome_devtools_evaluate_script({
  function: `() => document.title`,
});

// Click elements
await mcp_chrome_devtools_click({ uid: "theme-switcher" });
```

#### CLI Testing

```typescript
// Execute CLI commands
const result = await executeBash({
  command: "cargo run --release --bin soul-collector -- --help",
  path: "../soul-core-cli",
});

// Start background processes
const process = await controlBashProcess({
  action: "start",
  command: "cargo run --release --bin soul-collector -- monitor",
  path: "../soul-core-cli",
});

// Get process output
const output = await getProcessOutput({
  processId: process.processId,
});
```

## Troubleshooting

### Common Issues

1. **MCP tools not found**

   - Ensure MCP Chrome DevTools is configured in Kiro
   - Check that bash execution MCP is available
   - Tests will use mocks if MCP tools are unavailable

2. **CLI build failures**

   - Verify Rust/Cargo installation
   - Check that soul-core-cli project exists
   - Ensure all dependencies are available

3. **Web server startup issues**

   - Check that port 5173 is available
   - Verify Node.js/npm installation
   - Ensure soul-collector-web project is set up

4. **Browser automation failures**
   - Verify Chrome/Chromium is installed
   - Check that MCP Chrome DevTools is working
   - Tests may timeout if system is slow

### Debug Mode

Enable verbose logging:

```bash
DEBUG=true npm test
```

### Manual Testing

Test individual components manually:

```bash
# Test CLI directly
cd ../soul-core-cli
cargo run --release --bin soul-collector -- --help

# Test web interface
cd ../soul-collector-web
npm run dev
# Open http://localhost:5173
```

#### Manual Test Reports

When conducting comprehensive manual testing, create verification reports using the timestamp naming convention:

- **Format**: `MANUAL_TEST_YYYY_MM_DD_HH_mm_ss.md`
- **Example**: `MANUAL_TEST_2025_11_09_20_07_10.md`
- **Content**: Include CLI testing results, web interface screenshots, network accessibility verification, and component functionality validation

## Contributing

When adding new tests:

1. **Follow existing patterns** for consistency
2. **Use appropriate MCP tools** for the test type
3. **Include proper cleanup** in afterAll/afterEach
4. **Add meaningful assertions** that validate requirements
5. **Update documentation** if adding new test categories

## Performance Considerations

- Tests run with reasonable timeouts (60s for builds, 15s for browser operations)
- Screenshots and logs are cleaned up automatically
- Background processes are properly terminated
- Memory usage is monitored during performance tests

## Integration with CI/CD

The test framework is designed to work in CI/CD environments:

- Supports headless browser mode
- Provides detailed exit codes
- Generates machine-readable reports
- Handles missing dependencies gracefully

Example CI configuration:

```yaml
- name: Run E2E Tests
  run: |
    cd tests
    npm install
    ./run-e2e-tests.sh
```

This comprehensive testing framework ensures the Soul Collector system works correctly across all supported platforms and usage scenarios.
