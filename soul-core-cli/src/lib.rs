//! Soul Core Library - System Metrics Collection
//!
//! This library provides system metrics collection capabilities for both
//! native CLI usage and WebAssembly compilation for web integration.

#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

// Note: Atomic types imported for future WASM monitoring features
#[allow(unused_imports)]
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Mutex,
};

pub mod cli;
pub mod debug_cpu_investigation;
pub mod debug_test;
pub mod debug_csv_output;
pub mod error;
pub mod logging;
pub mod metrics;
pub mod process;
pub mod utils;
pub mod performance_benchmark;
pub mod performance_optimization;

// Test modules - only included during testing
#[cfg(test)]
pub mod test_percentage_fix;
#[cfg(test)]
pub mod test_disk_percentage_fix;
#[cfg(test)]
pub mod test_display_consistency;
#[cfg(test)]
pub mod test_csv_generation;
#[cfg(test)]
pub mod test_cpu_percentage_unit;
#[cfg(test)]
pub mod test_disk_percentage_unit;
#[cfg(test)]
pub mod test_display_integration;
#[cfg(test)]
pub mod test_output_format_consistency;

// Re-export core types for library users
pub use error::SoulCollectorError;
pub use logging::{LogConfig, MetricLogger};
pub use metrics::{DiskMetrics, MemoryMetrics, NetworkMetrics, SystemMetrics};
pub use process::{HighUsageAlert, ProcessMetrics, ResourceThreshold};



/// Resource logging event structure for FFI protocol compliance
#[cfg(target_arch = "wasm32")]
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct ResourceLog {
    /// Unix timestamp in milliseconds when the event occurred
    pub timestamp: u64,
    /// Time taken for processing in milliseconds
    pub processing_time_ms: u32,
    /// Memory usage in bytes at the time of the event
    pub memory_usage_bytes: u64,
    /// Unique identifier for the source stream or operation
    pub source_stream_id: String,
    /// Type of resource event that occurred
    pub event_type: ResourceEventType,
}

/// Types of resource events that can trigger callbacks
#[cfg(target_arch = "wasm32")]
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub enum ResourceEventType {
    /// Processing time exceeded the configured threshold
    ProcessingThresholdExceeded,
    /// Memory usage exceeded the configured threshold
    MemoryThresholdExceeded,
    /// General system resource alert
    SystemResourceAlert,
    /// Monitoring started event
    MonitoringStarted,
    /// Monitoring stopped event
    MonitoringStopped,
}

// Resource thresholds for callback triggers
#[cfg(target_arch = "wasm32")]
const PROCESSING_THRESHOLD_MS: u32 = 100; // 100ms processing time threshold

#[cfg(target_arch = "wasm32")]
const MEMORY_THRESHOLD_BYTES: u64 = 100 * 1024 * 1024; // 100MB memory threshold



// WASM memory allocator for smaller bundle size
#[cfg(target_arch = "wasm32")]
#[global_allocator]
static ALLOC: wee_alloc::WeeAlloc = wee_alloc::WeeAlloc::INIT;

// Removed unused imports - these were for future monitoring state management

// Global monitoring state for WASM
#[cfg(target_arch = "wasm32")]
static MONITORING_ACTIVE: AtomicBool = AtomicBool::new(false);

#[cfg(target_arch = "wasm32")]
static MONITORING_INTERVAL: Mutex<Option<u32>> = Mutex::new(None);

/// Simple test function to verify WASM exports work
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn test_wasm_export() -> String {
    "WASM export working!".to_string()
}

/// WASM exported function to get system metrics
/// Returns serialized SystemMetrics as JsValue using serde-wasm-bindgen
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn get_system_metrics() -> Result<JsValue, JsValue> {
    let metrics = match metrics::collect_system_metrics() {
        Ok(m) => m,
        Err(e) => {
            let error = SoulCollectorError::SystemMetricsError(e.to_string());
            handle_error_with_callback(error.clone());
            return Err(error.into());
        }
    };

    // Use serde-wasm-bindgen for proper serialization
    match serde_wasm_bindgen::to_value(&metrics) {
        Ok(js_value) => Ok(js_value),
        Err(e) => {
            let error = SoulCollectorError::SerializationError(e.to_string());
            handle_error_with_callback(error.clone());
            Err(error.into())
        }
    }
}

/// WASM exported function to start monitoring with specified interval
/// Returns Result<(), JsValue> following FFI protocol
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn start_monitoring(interval_ms: u32) -> Result<(), JsValue> {
    // Validate interval
    if interval_ms < 100 {
        return Err(SoulCollectorError::ProcessingError(
            "Monitoring interval must be at least 100ms".to_string(),
        )
        .into());
    }

    if interval_ms > 60000 {
        return Err(SoulCollectorError::ProcessingError(
            "Monitoring interval must not exceed 60 seconds".to_string(),
        )
        .into());
    }

    // Set monitoring state
    MONITORING_ACTIVE.store(true, Ordering::SeqCst);

    // Store interval
    if let Ok(mut interval) = MONITORING_INTERVAL.lock() {
        *interval = Some(interval_ms);
    } else {
        return Err(SoulCollectorError::ProcessingError(
            "Failed to set monitoring interval".to_string(),
        )
        .into());
    }

    // Log monitoring start event
    let start_event = serde_json::json!({
        "event_type": "monitoring_started",
        "interval_ms": interval_ms,
        "timestamp": get_current_timestamp_wasm()
    });

    if let Ok(event_js) = serde_wasm_bindgen::to_value(&start_event) {
        log_resource_event(&event_js);
    }

    Ok(())
}

/// WASM exported function to stop monitoring
/// Returns Result<(), JsValue> following FFI protocol
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn stop_monitoring() -> Result<(), JsValue> {
    // Clear monitoring state
    MONITORING_ACTIVE.store(false, Ordering::SeqCst);

    // Clear interval
    if let Ok(mut interval) = MONITORING_INTERVAL.lock() {
        *interval = None;
    }

    // Log monitoring stop event
    let stop_event = serde_json::json!({
        "event_type": "monitoring_stopped",
        "timestamp": get_current_timestamp_wasm()
    });

    if let Ok(event_js) = serde_wasm_bindgen::to_value(&stop_event) {
        log_resource_event(&event_js);
    }

    Ok(())
}

/// Check if monitoring is currently active
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn is_monitoring_active() -> bool {
    MONITORING_ACTIVE.load(Ordering::SeqCst)
}

/// Get current monitoring interval in milliseconds
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn get_monitoring_interval() -> Option<u32> {
    MONITORING_INTERVAL
        .lock()
        .ok()
        .and_then(|interval| *interval)
}

/// Process system data with resource threshold monitoring
/// This function demonstrates the FFI callback protocol for resource logging
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn process_system_data_with_logging(data_size_bytes: u64) -> Result<f64, JsValue> {
    // Use browser-compatible timing for WASM
    let start_time = js_sys::Date::now();
    let timestamp = start_time as u64;

    // Generate a unique stream ID for this operation
    let source_stream_id = format!("stream_{}", timestamp % 1000000);

    // Simulate processing work (in real implementation, this would be actual metrics processing)
    let processing_result = simulate_data_processing(data_size_bytes);

    let processing_time = (js_sys::Date::now() - start_time) as u32;
    let current_memory_usage = get_current_memory_usage();

    // Check processing time threshold
    if processing_time > PROCESSING_THRESHOLD_MS {
        let log_event = ResourceLog {
            timestamp,
            processing_time_ms: processing_time,
            memory_usage_bytes: current_memory_usage,
            source_stream_id: source_stream_id.clone(),
            event_type: ResourceEventType::ProcessingThresholdExceeded,
        };

        // Trigger callback using FFI protocol
        if let Ok(event_js) = serde_wasm_bindgen::to_value(&log_event) {
            log_resource_event(&event_js);
        }
    }

    // Check memory usage threshold
    if current_memory_usage > MEMORY_THRESHOLD_BYTES {
        let log_event = ResourceLog {
            timestamp,
            processing_time_ms: processing_time,
            memory_usage_bytes: current_memory_usage,
            source_stream_id: source_stream_id.clone(),
            event_type: ResourceEventType::MemoryThresholdExceeded,
        };

        // Trigger callback using FFI protocol
        if let Ok(event_js) = serde_wasm_bindgen::to_value(&log_event) {
            log_resource_event(&event_js);
        }
    }

    // Check for system resource alerts (example: high CPU usage)
    if let Ok(metrics) = metrics::collect_system_metrics() {
        let avg_cpu_usage = metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;

        if avg_cpu_usage > 80.0 {
            let alert_event = ResourceLog {
                timestamp,
                processing_time_ms: processing_time,
                memory_usage_bytes: current_memory_usage,
                source_stream_id: source_stream_id,
                event_type: ResourceEventType::SystemResourceAlert,
            };

            // Trigger callback using FFI protocol
            if let Ok(event_js) = serde_wasm_bindgen::to_value(&alert_event) {
                log_resource_event(&event_js);
            }

            // Also trigger high usage alert callback
            let high_usage_alert = process::HighUsageAlert {
                process_name: "System".to_string(),
                pid: 0,
                resource_type: process::ResourceType::CPU,
                usage_percentage: avg_cpu_usage as f32,
                threshold: 80.0,
                timestamp,
            };

            if let Ok(alert_js) = serde_wasm_bindgen::to_value(&high_usage_alert) {
                alert_high_usage(&alert_js);
            }
        }
    }

    Ok(processing_result)
}

/// Simulate data processing for demonstration
#[cfg(target_arch = "wasm32")]
fn simulate_data_processing(data_size_bytes: u64) -> f64 {
    // Simulate some computational work based on data size
    let iterations = (data_size_bytes / 1024).min(10000) as usize;
    let mut result = 0.0;

    for i in 0..iterations {
        result += (i as f64).sin().cos();
    }

    result
}

/// Get current memory usage (simplified implementation for WASM)
#[cfg(target_arch = "wasm32")]
fn get_current_memory_usage() -> u64 {
    // In WASM, we can't directly access system memory usage
    // This is a placeholder that would be replaced with actual memory tracking
    // For now, return a simulated value based on processing activity
    let base_usage = 50 * 1024 * 1024; // 50MB base
    let activity_factor = if MONITORING_ACTIVE.load(Ordering::SeqCst) {
        2
    } else {
        1
    };
    base_usage * activity_factor
}

/// Get current timestamp in milliseconds - WASM implementation using browser APIs
#[cfg(target_arch = "wasm32")]
fn get_current_timestamp_wasm() -> u64 {
    js_sys::Date::now() as u64
}

/// Handle errors with structured error reporting via callbacks
#[cfg(target_arch = "wasm32")]
pub fn handle_error_with_callback(error: SoulCollectorError) {
    let error_report = serde_json::json!({
        "error_type": match error {
            SoulCollectorError::SystemMetricsError(_) => "SystemMetricsError",
            SoulCollectorError::SerializationError(_) => "SerializationError",
            SoulCollectorError::ProcessingError(_) => "ProcessingError",
            SoulCollectorError::ThresholdExceededError(_) => "ThresholdExceededError",
            SoulCollectorError::IoError(_) => "SystemMetricsError",
            SoulCollectorError::JsonError(_) => "SerializationError",
            SoulCollectorError::SystemTimeError(_) => "SystemMetricsError",
        },
        "message": error.to_string(),
        "timestamp": get_current_timestamp_wasm(),
        "source": "soul-core-wasm"
    });

    if let Ok(error_js) = serde_wasm_bindgen::to_value(&error_report) {
        report_error(&error_js);
    }
}

// JavaScript callback imports for FFI protocol
#[cfg(target_arch = "wasm32")]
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
#[cfg(target_arch = "wasm32")]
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

    #[test]
    fn test_system_metrics_serialization() {
        let metrics = metrics::create_test_metrics();

        // Test JSON serialization
        let json = metrics::serialize_metrics_to_json(&metrics).unwrap();
        assert!(json.contains("timestamp"));
        assert!(json.contains("metadata"));
        assert!(json.contains("cpu_usage"));

        // Test JSON deserialization
        let deserialized = metrics::deserialize_metrics_from_json(&json).unwrap();
        assert_eq!(deserialized.timestamp, metrics.timestamp);
        assert_eq!(deserialized.cpu_usage, metrics.cpu_usage);
        assert_eq!(deserialized.memory.total, metrics.memory.total);
    }

    #[test]
    fn test_metrics_metadata() {
        let metrics = metrics::create_test_metrics();
        assert_eq!(metrics.metadata.library_version, "0.1.0");
        assert_eq!(metrics.metadata.platform, "test");
        assert!(metrics.metadata.collection_time_ms > 0.0);
        assert!(metrics.metadata.metrics_count > 0);
    }
}
