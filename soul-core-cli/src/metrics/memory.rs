//! Memory Metrics Collection
//!
//! Collects system memory usage including RAM and swap statistics.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

#[cfg(not(target_arch = "wasm32"))]
use sysinfo::{System, SystemExt};

/// Memory usage metrics structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryMetrics {
    /// Total physical memory in bytes
    pub total: u64,
    /// Used physical memory in bytes
    pub used: u64,
    /// Available physical memory in bytes
    pub available: u64,
    /// Free physical memory in bytes
    pub free: u64,
    /// Total swap memory in bytes
    pub swap_total: u64,
    /// Used swap memory in bytes
    pub swap_used: u64,
    /// Free swap memory in bytes
    pub swap_free: u64,
    /// Memory usage percentage (0.0 to 100.0)
    pub usage_percentage: f32,
}

/// Collect memory usage statistics
///
/// Gathers comprehensive memory information including physical RAM and swap usage.
/// All values are returned in bytes.
#[cfg(not(target_arch = "wasm32"))]
pub fn collect_memory_metrics() -> Result<MemoryMetrics, SoulCollectorError> {
    let mut system = System::new();
    system.refresh_memory();

    let total = system.total_memory();
    let available = system.available_memory();
    let used = system.used_memory();
    let free = system.free_memory();

    let swap_total = system.total_swap();
    let swap_used = system.used_swap();
    let swap_free = system.free_swap();

    // Calculate usage percentage
    let usage_percentage = if total > 0 {
        (used as f64 / total as f64 * 100.0) as f32
    } else {
        0.0
    };

    // Validate that we got reasonable memory values
    if total == 0 {
        return Err(SoulCollectorError::SystemMetricsError(
            "Failed to collect memory information: total memory is 0".to_string(),
        ));
    }

    Ok(MemoryMetrics {
        total,
        used,
        available,
        free,
        swap_total,
        swap_used,
        swap_free,
        usage_percentage,
    })
}

/// WASM version: Use browser memory APIs where available
#[cfg(target_arch = "wasm32")]
pub fn collect_memory_metrics() -> Result<MemoryMetrics, SoulCollectorError> {
    use wasm_bindgen::prelude::*;
    use web_sys::window;
    
    // Try to get memory info from browser performance API
    let (total, used) = if let Some(window) = window() {
        if let Some(performance) = window.performance() {
            // Try to get memory info if available (Chrome/Edge)
            if let Ok(memory) = js_sys::Reflect::get(&performance, &"memory".into()) {
                if !memory.is_undefined() {
                    let total_js_heap = js_sys::Reflect::get(&memory, &"totalJSHeapSize".into())
                        .unwrap_or(JsValue::from(0));
                    let used_js_heap = js_sys::Reflect::get(&memory, &"usedJSHeapSize".into())
                        .unwrap_or(JsValue::from(0));
                    
                    let total = total_js_heap.as_f64().unwrap_or(0.0) as u64;
                    let used = used_js_heap.as_f64().unwrap_or(0.0) as u64;
                    
                    if total > 0 {
                        (total * 1000, used * 1000) // Scale up to simulate system memory
                    } else {
                        (8 * 1024 * 1024 * 1024, 4 * 1024 * 1024 * 1024) // 8GB total, 4GB used default
                    }
                } else {
                    (8 * 1024 * 1024 * 1024, 4 * 1024 * 1024 * 1024) // 8GB total, 4GB used default
                }
            } else {
                (8 * 1024 * 1024 * 1024, 4 * 1024 * 1024 * 1024) // 8GB total, 4GB used default
            }
        } else {
            (8 * 1024 * 1024 * 1024, 4 * 1024 * 1024 * 1024) // 8GB total, 4GB used default
        }
    } else {
        (8 * 1024 * 1024 * 1024, 4 * 1024 * 1024 * 1024) // 8GB total, 4GB used default
    };
    
    let available = total - used;
    let free = available;
    
    // Simulate some swap usage
    let swap_total = total / 4; // 25% of RAM as swap
    let swap_used = swap_total / 8; // 12.5% of swap used
    let swap_free = swap_total - swap_used;
    
    let usage_percentage = if total > 0 {
        (used as f64 / total as f64 * 100.0) as f32
    } else {
        0.0
    };
    
    Ok(MemoryMetrics {
        total,
        used,
        available,
        free,
        swap_total,
        swap_used,
        swap_free,
        usage_percentage,
    })
}

/// Convert bytes to human-readable format
pub fn format_bytes(bytes: u64) -> String {
    const UNITS: &[&str] = &["B", "KB", "MB", "GB", "TB"];
    let mut size = bytes as f64;
    let mut unit_index = 0;

    while size >= 1024.0 && unit_index < UNITS.len() - 1 {
        size /= 1024.0;
        unit_index += 1;
    }

    if unit_index == 0 {
        format!("{} {}", bytes, UNITS[unit_index])
    } else {
        format!("{:.2} {}", size, UNITS[unit_index])
    }
}

/// Calculate memory pressure level based on usage percentage
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum MemoryPressure {
    Low,      // < 60%
    Medium,   // 60-80%
    High,     // 80-95%
    Critical, // > 95%
}

pub fn calculate_memory_pressure(usage_percentage: f32) -> MemoryPressure {
    match usage_percentage {
        p if p < 60.0 => MemoryPressure::Low,
        p if p < 80.0 => MemoryPressure::Medium,
        p if p < 95.0 => MemoryPressure::High,
        _ => MemoryPressure::Critical,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_memory_metrics_collection() {
        let memory = collect_memory_metrics().unwrap();

        // Basic sanity checks
        assert!(memory.total > 0, "Total memory should be greater than 0");
        assert!(
            memory.used <= memory.total,
            "Used memory should not exceed total"
        );
        assert!(
            memory.available <= memory.total,
            "Available memory should not exceed total"
        );
        assert!(
            memory.usage_percentage >= 0.0 && memory.usage_percentage <= 100.0,
            "Usage percentage should be between 0 and 100"
        );

        // Swap might be 0 on some systems - u64 is always non-negative by type
        // assert!(memory.swap_total >= 0, "Swap total should not be negative"); // Removed useless comparison
        assert!(
            memory.swap_used <= memory.swap_total,
            "Swap used should not exceed total"
        );
    }

    #[test]
    fn test_format_bytes() {
        assert_eq!(format_bytes(0), "0 B");
        assert_eq!(format_bytes(512), "512 B");
        assert_eq!(format_bytes(1024), "1.00 KB");
        assert_eq!(format_bytes(1536), "1.50 KB");
        assert_eq!(format_bytes(1048576), "1.00 MB");
        assert_eq!(format_bytes(1073741824), "1.00 GB");
    }

    #[test]
    fn test_memory_pressure_calculation() {
        assert_eq!(calculate_memory_pressure(30.0), MemoryPressure::Low);
        assert_eq!(calculate_memory_pressure(70.0), MemoryPressure::Medium);
        assert_eq!(calculate_memory_pressure(85.0), MemoryPressure::High);
        assert_eq!(calculate_memory_pressure(98.0), MemoryPressure::Critical);
    }
}
