# Design Document

## Overview

The missing metrics implementation addresses the complete data flow from Rust CLI metrics collection through WASM compilation to React web UI display. The issue is not in the Rust metrics collection (which works correctly) but in the WASM compilation, data serialization, and web UI integration layers.

## Architecture

### Current State Analysis

1. **CLI Metrics Collection**: ✅ Working - All metrics (disk, network, GPU) are properly collected in native Rust
2. **WASM Compilation**: ❌ Issue - WASM versions return empty/mock data instead of real metrics
3. **Data Serialization**: ❌ Issue - WASM bridge may not be properly serializing complex data structures
4. **Web UI Integration**: ❌ Issue - Components show "No data available" due to upstream issues

### Root Cause Analysis

The primary issues identified:

1. **WASM Implementation Gap**: The WASM versions of metrics collection functions return mock/empty data instead of calling the actual system APIs
2. **Browser Security Limitations**: Some system APIs are not available in browser WASM environment
3. **Data Flow Interruption**: The metrics manager may not be properly handling WASM data or initialization
4. **Error Handling Masking**: Errors in the WASM layer may be silently failing without proper error propagation

## Components and Interfaces

### 1. Enhanced WASM Metrics Collection

**Purpose**: Implement proper system metrics collection in WASM environment where possible, with graceful fallbacks

**Interface**:

```rust
// Enhanced WASM exports with proper error handling
#[wasm_bindgen]
pub fn get_system_metrics_detailed() -> Result<JsValue, JsValue>;

#[wasm_bindgen]
pub fn get_disk_metrics() -> Result<JsValue, JsValue>;

#[wasm_bindgen]
pub fn get_network_metrics() -> Result<JsValue, JsValue>;

#[wasm_bindgen]
pub fn get_gpu_metrics() -> Result<JsValue, JsValue>;

#[wasm_bindgen]
pub fn check_metrics_availability() -> JsValue;
```

**Implementation Strategy**:

- Use conditional compilation to provide real metrics where possible in WASM
- Implement proper error handling and availability checking
- Provide detailed error messages for debugging
- Use browser APIs where available (Performance API, Navigator API)

### 2. WASM Bridge Enhancement

**Purpose**: Improve the TypeScript bridge layer to handle metrics data properly

**Interface**:

```typescript
interface WasmBridge {
  getSystemMetrics(): Promise<SystemMetrics>;
  getDiskMetrics(): Promise<DiskMetrics[]>;
  getNetworkMetrics(): Promise<NetworkMetrics[]>;
  getGpuMetrics(): Promise<GpuMetrics | null>;
  checkAvailability(): Promise<MetricsAvailability>;
}

interface MetricsAvailability {
  disk: boolean;
  network: boolean;
  gpu: boolean;
  errors: string[];
}
```

**Implementation Strategy**:

- Add proper error handling and retry logic
- Implement availability checking before attempting to fetch metrics
- Add detailed logging for debugging data flow issues
- Provide fallback mechanisms for unavailable metrics

### 3. Metrics Manager Improvements

**Purpose**: Enhance the metrics manager to handle missing data gracefully and provide better error reporting

**Interface**:

```typescript
class MetricsManager {
  async initializeWithDiagnostics(): Promise<InitializationResult>;
  async validateDataFlow(): Promise<ValidationResult>;
  getAvailabilityStatus(): MetricsAvailability;
  getDiagnosticInfo(): DiagnosticInfo;
}
```

**Implementation Strategy**:

- Add comprehensive initialization diagnostics
- Implement step-by-step data flow validation
- Provide detailed error reporting for each metrics type
- Add retry mechanisms with exponential backoff

### 4. Enhanced UI Components

**Purpose**: Improve error handling and user feedback in metrics display components

**Implementation Strategy**:

- Add detailed error states with diagnostic information
- Implement progressive loading states
- Provide manual retry mechanisms
- Add availability status indicators

## Data Models

### Enhanced Error Reporting

```typescript
interface MetricsError {
  type: "initialization" | "collection" | "serialization" | "unavailable";
  component: "disk" | "network" | "gpu" | "system";
  message: string;
  details?: string;
  timestamp: number;
  retryable: boolean;
}
```

### Diagnostic Information

```typescript
interface DiagnosticInfo {
  wasmInitialized: boolean;
  wasmVersion: string;
  browserCapabilities: BrowserCapabilities;
  metricsAvailability: MetricsAvailability;
  lastErrors: MetricsError[];
  dataFlowStatus: DataFlowStatus;
}
```

## Error Handling

### Layered Error Handling Strategy

1. **WASM Layer**: Detailed error reporting with specific failure reasons
2. **Bridge Layer**: Error translation and retry logic
3. **Manager Layer**: Error aggregation and user-friendly messaging
4. **UI Layer**: Progressive error states and recovery options

### Error Categories

1. **Unavailable**: Metrics not supported in browser environment
2. **Permission**: Browser security restrictions
3. **Initialization**: WASM module loading or setup failures
4. **Collection**: Runtime errors during metrics gathering
5. **Serialization**: Data format or conversion errors

## Testing Strategy

### 1. Unit Testing

- Test each metrics collection function in isolation
- Verify WASM compilation and exports
- Test error handling and edge cases
- Validate data serialization/deserialization

### 2. Integration Testing

- Test complete data flow from WASM to UI
- Verify error propagation through all layers
- Test retry mechanisms and recovery
- Validate browser compatibility

### 3. End-to-End Testing

- Use Chrome DevTools MCP for browser automation
- Test metrics display in actual browser environment
- Verify user interactions and error recovery
- Test across different system configurations

### 4. Diagnostic Testing

- Implement comprehensive diagnostic tools
- Test availability detection accuracy
- Verify error reporting completeness
- Validate performance impact

## Implementation Phases

### Phase 1: Diagnostic and Analysis

- Implement comprehensive diagnostic tools
- Add detailed logging throughout the data flow
- Create availability checking mechanisms
- Identify specific failure points

### Phase 2: WASM Layer Fixes

- Fix WASM metrics collection implementations
- Improve error handling and reporting
- Add proper browser capability detection
- Implement graceful fallbacks

### Phase 3: Bridge and Manager Improvements

- Enhance TypeScript bridge error handling
- Improve metrics manager initialization
- Add retry mechanisms and recovery
- Implement better state management

### Phase 4: UI Enhancements

- Improve error display and user feedback
- Add diagnostic information display
- Implement manual retry mechanisms
- Enhance loading and error states

### Phase 5: Testing and Validation

- Implement comprehensive test suite
- Add browser automation testing
- Validate across different environments
- Performance testing and optimization

## Browser Limitations and Workarounds

### Disk Metrics

- **Limitation**: No direct file system access in browser
- **Workaround**: Use Storage API estimates where available, provide clear messaging about limitations

### Network Metrics

- **Limitation**: No access to system network interfaces
- **Workaround**: Use Network Information API for connection info, explain limitations to users

### GPU Metrics

- **Limitation**: No direct GPU access in browser
- **Workaround**: Use WebGL context for basic GPU detection, provide clear messaging about limitations

## Success Criteria

1. **Data Availability**: All available metrics are properly displayed in the web UI
2. **Error Clarity**: Users receive clear, actionable information about unavailable metrics
3. **Graceful Degradation**: System works properly even when some metrics are unavailable
4. **Diagnostic Capability**: Developers can easily diagnose and troubleshoot metrics issues
5. **Test Coverage**: Comprehensive automated testing validates all scenarios
