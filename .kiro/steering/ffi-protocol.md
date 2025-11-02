# FFI Protocol: Rust ↔ TypeScript Interoperability

## Core Principle: Type-Safe Cross-Boundary Communication

All Foreign Function Interface (FFI) interactions between the Rust WASM core and TypeScript bridge must follow strict protocols to ensure memory safety, performance, and maintainable code.

## Binding Tool Requirements

### wasm-bindgen as Single Source of Truth
```rust
// Required: All FFI bindings must use wasm-bindgen
use wasm_bindgen::prelude::*;

// Export functions to JavaScript
#[wasm_bindgen]
pub fn get_system_metrics() -> Result<JsValue, JsValue> {
    // Implementation
}

// Import JavaScript functions
#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_namespace = console)]
    fn log(s: &str);
    
    // Custom callback imports
    #[wasm_bindgen(js_name = logResourceEvent)]
    fn log_resource_event(event: &JsValue);
}
```

### Build Configuration
```toml
# Cargo.toml - Required wasm-bindgen setup
[dependencies]
wasm-bindgen = "0.2"
serde-wasm-bindgen = "0.4"
serde = { version = "1.0", features = ["derive"] }
js-sys = "0.3"
web-sys = "0.3"

[dependencies.wasm-bindgen]
version = "0.2"
features = [
  "serde-serialize",
]
```

## Data Transfer Protocol (Rust → TypeScript)

### Complex Data Serialization
```rust
use serde::{Deserialize, Serialize};
use serde_wasm_bindgen::{to_value, from_value};

// Required: Use serde for all structured data
#[derive(Serialize, Deserialize)]
pub struct SystemMetrics {
    pub timestamp: u64,
    pub cpu_usage: Vec<f64>,
    pub memory_usage: MemoryMetrics,
    pub disk_usage: Vec<DiskMetrics>,
    pub network_usage: NetworkMetrics,
}

#[wasm_bindgen]
pub fn get_system_metrics() -> Result<JsValue, JsValue> {
    let metrics = collect_system_metrics()
        .map_err(|e| JsValue::from_str(&format!("Failed to collect metrics: {}", e)))?;
    
    // Required: Use serde-wasm-bindgen for serialization
    to_value(&metrics)
        .map_err(|e| JsValue::from_str(&format!("Serialization error: {}", e)))
}
```

### TypeScript Interface Alignment
```typescript
// Required: TypeScript interfaces must match Rust structs exactly
interface SystemMetrics {
  timestamp: number;
  cpu_usage: number[];
  memory_usage: MemoryMetrics;
  disk_usage: DiskMetrics[];
  network_usage: NetworkMetrics;
}

// Required: Use serde-wasm-bindgen on TypeScript side
import { SystemMetrics } from '../soul-core-rs/pkg';

const metrics: SystemMetrics = await wasmModule.get_system_metrics();
```

### Forbidden Data Transfer Patterns
```rust
// ❌ Never use manual string manipulation for structured data
#[wasm_bindgen]
pub fn get_metrics_as_string() -> String {
    format!("{{\"cpu\": {}, \"memory\": {}}}", cpu, memory) // FORBIDDEN
}

// ❌ Never use raw pointers or unsafe memory access
#[wasm_bindgen]
pub fn get_metrics_ptr() -> *const u8 { // FORBIDDEN
    // Unsafe memory operations
}

// ✅ Always use serde-wasm-bindgen for structured data
#[wasm_bindgen]
pub fn get_metrics() -> Result<JsValue, JsValue> {
    let metrics = SystemMetrics::collect()?;
    to_value(&metrics).map_err(|e| JsValue::from_str(&e.to_string()))
}
```

## Resource Logging Protocol (Rust → JavaScript Callback)

### JavaScript Function Import Pattern
```rust
// Required: Import JavaScript callback functions
#[wasm_bindgen]
extern "C" {
    // Resource logging callback
    #[wasm_bindgen(js_name = logResourceEvent)]
    fn log_resource_event(event: &JsValue);
    
    // High usage alert callback
    #[wasm_bindgen(js_name = alertHighUsage)]
    fn alert_high_usage(alert: &JsValue);
    
    // Error reporting callback
    #[wasm_bindgen(js_name = reportError)]
    fn report_error(error: &JsValue);
}

// Required: ResourceLog event structure
#[derive(Serialize)]
pub struct ResourceLog {
    pub timestamp: u64,
    pub processing_time_ms: u32,
    pub memory_usage_bytes: u64,
    pub source_stream_id: String,
    pub event_type: ResourceEventType,
}

#[derive(Serialize)]
pub enum ResourceEventType {
    ProcessingThresholdExceeded,
    MemoryThresholdExceeded,
    SystemResourceAlert,
}
```

### Callback Implementation Pattern
```rust
// Required: Use callbacks for real-time events, not return values
pub fn process_system_data(data: &str) -> Result<f64, ProcessingError> {
    let start_time = std::time::Instant::now();
    
    // Perform processing
    let result = calculate_soul_metric(data)?;
    
    let processing_time = start_time.elapsed().as_millis() as u32;
    
    // Required: Check thresholds and trigger callbacks
    if processing_time > PROCESSING_THRESHOLD_MS {
        let log_event = ResourceLog {
            timestamp: current_timestamp(),
            processing_time_ms: processing_time,
            memory_usage_bytes: get_current_memory_usage(),
            source_stream_id: generate_stream_id(),
            event_type: ResourceEventType::ProcessingThresholdExceeded,
        };
        
        // Required: Use callback, not return value
        if let Ok(event_js) = to_value(&log_event) {
            log_resource_event(&event_js);
        }
    }
    
    Ok(result)
}
```

### TypeScript Callback Registration
```typescript
// Required: Register callbacks before WASM initialization
interface ResourceLog {
  timestamp: number;
  processing_time_ms: number;
  memory_usage_bytes: number;
  source_stream_id: string;
  event_type: 'ProcessingThresholdExceeded' | 'MemoryThresholdExceeded' | 'SystemResourceAlert';
}

// Required: Global callback functions for WASM to call
(window as any).logResourceEvent = (event: ResourceLog) => {
  console.log('Resource Event:', event);
  // Forward to React state management
  resourceEventEmitter.emit('resourceLog', event);
};

(window as any).alertHighUsage = (alert: any) => {
  // Handle high usage alerts
  alertManager.showAlert(alert);
};

(window as any).reportError = (error: any) => {
  // Handle error reporting
  errorHandler.reportError(error);
};
```

## Error Handling Protocol

### Rust Error Conversion
```rust
use wasm_bindgen::JsValue;

// Required: Custom error types with proper conversion
#[derive(Debug)]
pub enum SoulCollectorError {
    SystemMetricsError(String),
    SerializationError(String),
    ProcessingError(String),
    ThresholdExceededError(String),
}

impl From<SoulCollectorError> for JsValue {
    fn from(error: SoulCollectorError) -> Self {
        let error_obj = js_sys::Object::new();
        
        let (error_type, message) = match error {
            SoulCollectorError::SystemMetricsError(msg) => ("SystemMetricsError", msg),
            SoulCollectorError::SerializationError(msg) => ("SerializationError", msg),
            SoulCollectorError::ProcessingError(msg) => ("ProcessingError", msg),
            SoulCollectorError::ThresholdExceededError(msg) => ("ThresholdExceededError", msg),
        };
        
        js_sys::Reflect::set(&error_obj, &"type".into(), &error_type.into()).unwrap();
        js_sys::Reflect::set(&error_obj, &"message".into(), &message.into()).unwrap();
        
        error_obj.into()
    }
}

// Required: All exported functions must use Result<T, JsValue>
#[wasm_bindgen]
pub fn start_monitoring(interval_ms: u32) -> Result<(), JsValue> {
    validate_interval(interval_ms)
        .map_err(|e| SoulCollectorError::ProcessingError(e.to_string()))?;
    
    initialize_monitoring(interval_ms)
        .map_err(|e| SoulCollectorError::SystemMetricsError(e.to_string()))?;
    
    Ok(())
}
```

### TypeScript Error Handling
```typescript
// Required: Structured error handling for WASM calls
interface WasmError {
  type: 'SystemMetricsError' | 'SerializationError' | 'ProcessingError' | 'ThresholdExceededError';
  message: string;
}

const handleWasmCall = async <T>(wasmFunction: () => Promise<T>): Promise<T> => {
  try {
    return await wasmFunction();
  } catch (error) {
    // Required: Parse structured error from WASM
    if (error && typeof error === 'object' && 'type' in error && 'message' in error) {
      const wasmError = error as WasmError;
      throw new Error(`WASM ${wasmError.type}: ${wasmError.message}`);
    }
    
    // Fallback for unexpected errors
    throw new Error(`WASM Error: ${String(error)}`);
  }
};

// Usage example
try {
  const metrics = await handleWasmCall(() => wasmModule.get_system_metrics());
  updateUI(metrics);
} catch (error) {
  errorHandler.handleWasmError(error);
}
```

## Memory Management Protocol

### Rust Memory Safety
```rust
// Required: Use proper memory management for WASM
#[wasm_bindgen]
pub struct MetricsCollector {
    interval_ms: u32,
    is_running: bool,
}

#[wasm_bindgen]
impl MetricsCollector {
    #[wasm_bindgen(constructor)]
    pub fn new(interval_ms: u32) -> Result<MetricsCollector, JsValue> {
        Ok(MetricsCollector {
            interval_ms,
            is_running: false,
        })
    }
    
    // Required: Explicit cleanup methods
    #[wasm_bindgen]
    pub fn stop(&mut self) {
        self.is_running = false;
        // Cleanup resources
    }
}
```

### TypeScript Resource Management
```typescript
// Required: Proper WASM resource cleanup
class WasmBridge {
  private metricsCollector?: MetricsCollector;
  
  async initialize(): Promise<void> {
    this.metricsCollector = new MetricsCollector(1000);
  }
  
  // Required: Cleanup method
  cleanup(): void {
    if (this.metricsCollector) {
      this.metricsCollector.stop();
      this.metricsCollector.free(); // Free WASM memory
      this.metricsCollector = undefined;
    }
  }
}
```

## Performance Optimization Rules

### Minimize FFI Calls
```rust
// ✅ Batch operations to reduce FFI overhead
#[wasm_bindgen]
pub fn get_all_metrics() -> Result<JsValue, JsValue> {
    let metrics = AllSystemMetrics {
        system: collect_system_metrics()?,
        processes: collect_process_metrics()?,
        alerts: collect_recent_alerts()?,
    };
    to_value(&metrics).map_err(|e| e.into())
}

// ❌ Avoid multiple separate calls
// get_cpu_metrics(), get_memory_metrics(), get_disk_metrics()
```

### Efficient Data Structures
```rust
// Required: Use efficient serialization-friendly types
#[derive(Serialize)]
pub struct OptimizedMetrics {
    // Use Vec instead of HashMap for better serialization performance
    pub cpu_cores: Vec<CpuCore>,
    // Use fixed-size arrays where possible
    pub memory_stats: [u64; 4], // [total, used, available, cached]
}
```

This FFI protocol ensures reliable, performant, and maintainable communication between the Rust WASM core and TypeScript bridge layer while maintaining type safety and proper error handling across the boundary.