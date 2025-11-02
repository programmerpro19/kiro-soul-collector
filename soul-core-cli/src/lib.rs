//! Soul Core Library - System Metrics Collection
//! 
//! This library provides system metrics collection capabilities for both
//! native CLI usage and WebAssembly compilation for web integration.

#[cfg(feature = "wasm")]
use wasm_bindgen::prelude::*;

#[cfg(feature = "wasm")]
use serde_wasm_bindgen::{to_value, from_value};

pub mod metrics;
pub mod process;
pub mod logging;
pub mod cli;

// Re-export core types for library users
pub use metrics::{SystemMetrics, MemoryMetrics, DiskMetrics, NetworkMetrics};
pub use process::{ProcessMetrics, HighUsageAlert, ResourceThreshold};
pub use logging::{MetricLogger, LogConfig};

/// Core error type for the Soul Collector system
#[derive(Debug, thiserror::Error)]
pub enum SoulCollectorError {
    #[error("System metrics collection failed: {0}")]
    SystemMetricsError(String),
    #[error("Serialization error: {0}")]
    SerializationError(String),
    #[error("Process monitoring error: {0}")]
    ProcessingError(String),
    #[error("Resource threshold exceeded: {0}")]
    ThresholdExceededError(String),
}

#[cfg(feature = "wasm")]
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

// WASM memory allocator for smaller bundle size
#[cfg(feature = "wasm")]
#[global_allocator]
static ALLOC: wee_alloc::WeeAlloc = wee_alloc::WeeAlloc::INIT;

/// WASM exported function to get system metrics
#[cfg(feature = "wasm")]
#[wasm_bindgen]
pub fn get_system_metrics() -> Result<JsValue, JsValue> {
    let metrics = metrics::collect_system_metrics()
        .map_err(|e| SoulCollectorError::SystemMetricsError(e.to_string()))?;
    
    to_value(&metrics)
        .map_err(|e| SoulCollectorError::SerializationError(e.to_string()).into())
}

/// WASM exported function to start monitoring
#[cfg(feature = "wasm")]
#[wasm_bindgen]
pub fn start_monitoring(interval_ms: u32) -> Result<(), JsValue> {
    // Implementation will be added in later tasks
    Ok(())
}

/// WASM exported function to stop monitoring
#[cfg(feature = "wasm")]
#[wasm_bindgen]
pub fn stop_monitoring() -> Result<(), JsValue> {
    // Implementation will be added in later tasks
    Ok(())
}

// JavaScript callback imports for FFI protocol
#[cfg(feature = "wasm")]
#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_namespace = console)]
    fn log(s: &str);
    
    #[wasm_bindgen(js_name = logResourceEvent)]
    fn log_resource_event(event: &JsValue);
    
    #[wasm_bindgen(js_name = alertHighUsage)]
    fn alert_high_usage(alert: &JsValue);
    
    #[wasm_bindgen(js_name = reportError)]
    fn report_error(error: &JsValue);
}

/// Initialize the WASM module
#[cfg(feature = "wasm")]
#[wasm_bindgen(start)]
pub fn init() {
    // Set up panic hook for better error reporting
    console_error_panic_hook::set_once();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_error_conversion() {
        let error = SoulCollectorError::SystemMetricsError("test error".to_string());
        assert!(error.to_string().contains("test error"));
    }
}