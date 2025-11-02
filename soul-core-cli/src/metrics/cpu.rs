//! CPU Metrics Collection
//! 
//! Collects per-core CPU usage percentages and overall system CPU statistics.

use crate::SoulCollectorError;

/// Collect CPU usage statistics for all cores
pub fn collect_cpu_usage() -> Result<Vec<f32>, SoulCollectorError> {
    // Implementation will be added in task 2.2
    Ok(vec![])
}

/// Get CPU core count
pub fn get_cpu_core_count() -> Result<usize, SoulCollectorError> {
    // Implementation will be added in task 2.2
    Ok(0)
}

/// Get CPU frequency information
pub fn get_cpu_frequency() -> Result<u64, SoulCollectorError> {
    // Implementation will be added in task 2.2
    Ok(0)
}