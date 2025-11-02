//! Process Monitoring and Alerting Module
//! 
//! This module provides process-level metrics collection and configurable
//! alerting for high resource usage.

use serde::{Deserialize, Serialize};
use crate::SoulCollectorError;

pub mod monitor;
pub mod alerts;
pub mod thresholds;

/// Process-level metrics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProcessMetrics {
    pub pid: u32,
    pub name: String,
    pub cpu_usage: f32,
    pub memory_usage: u64,
    pub disk_usage: DiskUsage,
    pub start_time: u64,
    pub status: ProcessStatus,
}

/// Disk usage for a process
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskUsage {
    pub read_bytes: u64,
    pub write_bytes: u64,
}

/// Process status
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ProcessStatus {
    Running,
    Sleeping,
    Stopped,
    Zombie,
    Unknown,
}

/// High resource usage alert
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HighUsageAlert {
    pub process_name: String,
    pub pid: u32,
    pub resource_type: ResourceType,
    pub usage_percentage: f32,
    pub threshold: f32,
    pub timestamp: u64,
}

/// Resource type for alerts
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ResourceType {
    CPU,
    Memory,
    Disk,
}

/// Resource threshold configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResourceThreshold {
    /// CPU usage threshold percentage (0.0 to 100.0)
    pub cpu_threshold: f32,
    /// Memory usage threshold percentage (0.0 to 100.0)
    pub memory_threshold: f32,
    /// Disk usage threshold percentage (0.0 to 100.0)
    pub disk_threshold: f32,
    /// Enable/disable CPU monitoring
    pub monitor_cpu: bool,
    /// Enable/disable memory monitoring
    pub monitor_memory: bool,
    /// Enable/disable disk monitoring
    pub monitor_disk: bool,
    /// Minimum time between alerts for the same process (in seconds)
    pub alert_cooldown_seconds: u64,
    /// Maximum number of alerts to keep in memory
    pub max_alerts_history: usize,
}

impl Default for ResourceThreshold {
    fn default() -> Self {
        Self {
            cpu_threshold: 80.0,
            memory_threshold: 90.0,
            disk_threshold: 95.0,
            monitor_cpu: true,
            monitor_memory: true,
            monitor_disk: true,
            alert_cooldown_seconds: 60, // 1 minute cooldown
            max_alerts_history: 100,
        }
    }
}

/// Collect process metrics
pub fn collect_process_metrics() -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    monitor::collect_all_processes()
}

/// Collect process metrics with filtering options
pub fn collect_process_metrics_filtered(
    limit: Option<usize>,
    sort_by: ProcessSortBy,
) -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    match sort_by {
        ProcessSortBy::CpuUsage => {
            monitor::get_top_cpu_processes(limit.unwrap_or(50))
        },
        ProcessSortBy::MemoryUsage => {
            monitor::get_top_memory_processes(limit.unwrap_or(50))
        },
        ProcessSortBy::None => {
            let mut processes = monitor::collect_all_processes()?;
            if let Some(limit) = limit {
                processes.truncate(limit);
            }
            Ok(processes)
        },
    }
}

/// Process sorting options
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ProcessSortBy {
    CpuUsage,
    MemoryUsage,
    None,
}

/// Check for high usage alerts
pub fn check_high_usage_alerts(
    processes: &[ProcessMetrics],
    thresholds: &ResourceThreshold,
) -> Vec<HighUsageAlert> {
    alerts::generate_alerts_with_deduplication(processes, thresholds)
}

// Re-export key types and functions for easier access
pub use monitor::{ProcessSummary};
pub use alerts::{AlertManager, AlertStats};
pub use thresholds::{ThresholdArgs};