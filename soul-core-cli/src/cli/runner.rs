//! CLI Command Runner
//! 
//! Executes CLI commands and manages the monitoring loop.

use crate::SoulCollectorError;
use crate::metrics;
use crate::process;

/// Execute monitoring loop
pub async fn run_monitoring_loop(
    interval_ms: u64,
    include_processes: bool,
    thresholds: &process::ResourceThreshold,
) -> Result<(), SoulCollectorError> {
    // Implementation will be added in task 4.1
    Ok(())
}

/// Take a single metrics snapshot
pub async fn take_snapshot(
    include_processes: bool,
) -> Result<(metrics::SystemMetrics, Vec<process::ProcessMetrics>), SoulCollectorError> {
    // Implementation will be added in task 4.1
    let metrics = metrics::collect_system_metrics()?;
    let processes = if include_processes {
        process::collect_process_metrics()?
    } else {
        vec![]
    };
    
    Ok((metrics, processes))
}