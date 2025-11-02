//! CPU Metrics Collection
//! 
//! Collects per-core CPU usage percentages and overall system CPU statistics.

use sysinfo::{System, SystemExt, CpuExt};
use crate::SoulCollectorError;
use std::thread;
use std::time::Duration;

/// Collect CPU usage statistics for all cores
/// 
/// This function performs two measurements with a small interval to calculate
/// accurate CPU usage percentages. The first call to refresh_cpu() initializes
/// the CPU data, and the second call after a brief sleep provides the actual usage.
pub fn collect_cpu_usage() -> Result<Vec<f32>, SoulCollectorError> {
    let mut system = System::new();
    
    // First refresh to initialize CPU data
    system.refresh_cpu();
    
    // Sleep briefly to allow for CPU usage calculation
    thread::sleep(Duration::from_millis(200));
    
    // Second refresh to get actual CPU usage
    system.refresh_cpu();
    
    let cpu_usage: Vec<f32> = system.cpus()
        .iter()
        .map(|cpu| cpu.cpu_usage())
        .collect();
    
    if cpu_usage.is_empty() {
        return Err(SoulCollectorError::SystemMetricsError(
            "Failed to collect CPU usage data".to_string()
        ));
    }
    
    Ok(cpu_usage)
}

/// Get CPU core count
pub fn get_cpu_core_count() -> Result<usize, SoulCollectorError> {
    let system = System::new();
    let core_count = system.physical_core_count()
        .unwrap_or_else(|| {
            // Fallback to logical core count if physical count is not available
            let mut sys = System::new();
            sys.refresh_cpu();
            sys.cpus().len()
        });
    
    if core_count == 0 {
        return Err(SoulCollectorError::SystemMetricsError(
            "Failed to determine CPU core count".to_string()
        ));
    }
    
    Ok(core_count)
}

/// Get CPU frequency information (in Hz)
pub fn get_cpu_frequency() -> Result<u64, SoulCollectorError> {
    let mut system = System::new();
    system.refresh_cpu();
    
    // Get frequency from the first CPU core
    if let Some(cpu) = system.cpus().first() {
        Ok(cpu.frequency())
    } else {
        Err(SoulCollectorError::SystemMetricsError(
            "Failed to get CPU frequency information".to_string()
        ))
    }
}

/// Calculate overall CPU usage percentage from per-core usage
pub fn calculate_overall_cpu_usage(per_core_usage: &[f32]) -> f32 {
    if per_core_usage.is_empty() {
        return 0.0;
    }
    
    let total: f32 = per_core_usage.iter().sum();
    total / per_core_usage.len() as f32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cpu_core_count() {
        let core_count = get_cpu_core_count().unwrap();
        assert!(core_count > 0, "CPU core count should be greater than 0");
    }

    #[test]
    fn test_cpu_usage_collection() {
        let cpu_usage = collect_cpu_usage().unwrap();
        assert!(!cpu_usage.is_empty(), "CPU usage data should not be empty");
        
        // Check that all usage values are within valid range (0.0 to 100.0)
        for usage in &cpu_usage {
            assert!(*usage >= 0.0 && *usage <= 100.0, 
                "CPU usage should be between 0.0 and 100.0, got: {}", usage);
        }
    }

    #[test]
    fn test_overall_cpu_calculation() {
        let per_core = vec![10.0, 20.0, 30.0, 40.0];
        let overall = calculate_overall_cpu_usage(&per_core);
        assert_eq!(overall, 25.0);
        
        let empty: Vec<f32> = vec![];
        let overall_empty = calculate_overall_cpu_usage(&empty);
        assert_eq!(overall_empty, 0.0);
    }

    #[test]
    fn test_cpu_frequency() {
        // CPU frequency might not be available on all systems, so we just test that it doesn't panic
        let _result = get_cpu_frequency();
        // We don't assert on the result since frequency might not be available on all platforms
    }
}