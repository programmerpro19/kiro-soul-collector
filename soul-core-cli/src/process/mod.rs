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
    pub cpu_threshold: f32,
    pub memory_threshold: f32,
    pub disk_threshold: f32,
}

impl Default for ResourceThreshold {
    fn default() -> Self {
        Self {
            cpu_threshold: 80.0,
            memory_threshold: 90.0,
            disk_threshold: 95.0,
        }
    }
}

/// Collect process metrics
pub fn collect_process_metrics() -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    // Implementation will be added in task 3.1
    Ok(vec![])
}

/// Check for high usage alerts
pub fn check_high_usage_alerts(
    processes: &[ProcessMetrics],
    thresholds: &ResourceThreshold,
) -> Vec<HighUsageAlert> {
    // Implementation will be added in task 3.3
    vec![]
}