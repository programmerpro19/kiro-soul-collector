//! Process Monitoring and Alerting Module
//!
//! This module provides process-level metrics collection and configurable
//! alerting for high resource usage.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

pub mod alerts;
pub mod monitor;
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
        ProcessSortBy::CpuUsage => monitor::get_top_cpu_processes(limit.unwrap_or(50)),
        ProcessSortBy::MemoryUsage => monitor::get_top_memory_processes(limit.unwrap_or(50)),
        ProcessSortBy::None => {
            let mut processes = monitor::collect_all_processes()?;
            if let Some(limit) = limit {
                processes.truncate(limit);
            }
            Ok(processes)
        }
    }
}

/// Collect top resource-consuming processes for monitoring display
/// Returns the top 10 processes by CPU, Memory, or combined resource usage
pub fn collect_top_resource_processes() -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    let all_processes = monitor::collect_all_processes()?;
    
    // Filter out processes with minimal resource usage
    let significant_processes: Vec<ProcessMetrics> = all_processes
        .into_iter()
        .filter(|p| {
            // Include processes with:
            // - CPU usage > 0.5% (lowered threshold for better detection)
            // - Memory usage > 50MB
            // - Any disk I/O activity
            p.cpu_usage > 0.5 
                || p.memory_usage > 50_000_000 // 50MB
                || p.disk_usage.read_bytes > 0 
                || p.disk_usage.write_bytes > 0
        })
        .collect();
    
    // Sort by combined resource score (weighted CPU + Memory + Disk I/O)
    let mut scored_processes: Vec<(ProcessMetrics, f64)> = significant_processes
        .into_iter()
        .map(|p| {
            // Calculate a combined resource score
            let cpu_score = p.cpu_usage as f64 * 2.0; // Weight CPU usage heavily
            let memory_score = (p.memory_usage as f64 / 1_000_000.0) * 0.5; // Memory in MB, lighter weight
            let disk_score = ((p.disk_usage.read_bytes + p.disk_usage.write_bytes) as f64 / 1_000_000.0) * 0.1; // Disk I/O in MB, lightest weight
            
            let total_score = cpu_score + memory_score + disk_score;
            (p, total_score)
        })
        .collect();
    
    // Sort by score in descending order
    scored_processes.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
    
    // Take top 10 and extract just the ProcessMetrics
    let top_processes: Vec<ProcessMetrics> = scored_processes
        .into_iter()
        .take(10)
        .map(|(process, _score)| process)
        .collect();
    
    Ok(top_processes)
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
pub use alerts::{AlertManager, AlertStats};
pub use monitor::ProcessSummary;
pub use thresholds::ThresholdArgs;
