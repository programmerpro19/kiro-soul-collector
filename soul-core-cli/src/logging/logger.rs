//! Core Logging Implementation
//!
//! Handles structured logging with JSON output and file management.

use super::{LogEntry, LogFormat, LogLevel, RotationConfig};
use crate::SoulCollectorError;
use chrono::{DateTime, Utc};
use std::fs::OpenOptions;
use std::io::Write;

/// Write log entry to output
pub fn write_log_entry(
    entry: &LogEntry,
    format: &LogFormat,
    output_path: Option<&str>,
) -> Result<(), SoulCollectorError> {
    let formatted = match format {
        LogFormat::Json => format_as_json(entry)?,
        LogFormat::Text => format_as_text(entry)?,
    };

    match output_path {
        Some(path) => {
            // Check if rotation is needed before writing
            if let Ok(rotation_config) = get_default_rotation_config() {
                if super::rotation::should_rotate(path, &rotation_config)? {
                    super::rotation::rotate_logs(path, &rotation_config)?;
                }
            }

            // Append to file
            let mut file = OpenOptions::new()
                .create(true)
                .append(true)
                .open(path)
                .map_err(|e| {
                    SoulCollectorError::SystemMetricsError(format!(
                        "Failed to open log file {}: {}",
                        path, e
                    ))
                })?;

            writeln!(file, "{}", formatted).map_err(|e| {
                SoulCollectorError::SystemMetricsError(format!(
                    "Failed to write to log file: {}",
                    e
                ))
            })?;

            file.flush().map_err(|e| {
                SoulCollectorError::SystemMetricsError(format!("Failed to flush log file: {}", e))
            })?;
        }
        None => {
            // Write to stdout
            println!("{}", formatted);
        }
    }

    Ok(())
}

/// Format log entry as JSON
pub fn format_as_json(entry: &LogEntry) -> Result<String, SoulCollectorError> {
    serde_json::to_string(entry).map_err(|e| {
        SoulCollectorError::SerializationError(format!("Failed to serialize log entry: {}", e))
    })
}

/// Format log entry as text
pub fn format_as_text(entry: &LogEntry) -> Result<String, SoulCollectorError> {
    let level_str = match entry.level {
        LogLevel::Error => "ERROR",
        LogLevel::Warn => "WARN",
        LogLevel::Info => "INFO",
        LogLevel::Debug => "DEBUG",
    };

    // Format: [TIMESTAMP] LEVEL [SOURCE] EVENT_TYPE: DATA
    let data_str = if entry.data.is_null() {
        String::new()
    } else {
        format!(": {}", entry.data)
    };

    Ok(format!(
        "[{}] {} [{}] {}{}",
        entry.timestamp, level_str, entry.source, entry.event_type, data_str
    ))
}

/// Create log entry from metrics
pub fn create_metrics_log_entry(
    metrics: &crate::metrics::SystemMetrics,
) -> Result<LogEntry, SoulCollectorError> {
    let data = serde_json::json!({
        "collection_time_ms": metrics.metadata.collection_time_ms,
        "metrics_count": metrics.metadata.metrics_count,
        "cpu_cores": metrics.cpu_usage.len(),
        "memory_total_gb": metrics.memory.total as f64 / 1_073_741_824.0,
        "memory_usage_percent": metrics.memory.usage_percentage,
        "disk_count": metrics.disk.len(),
        "network_interfaces": metrics.network.len(),
        "has_gpu": metrics.gpu.is_some(),
        "system_info": {
            "os": metrics.system_info.os_name,
            "hostname": metrics.system_info.hostname,
            "uptime": metrics.system_info.uptime
        }
    });

    Ok(LogEntry {
        timestamp: DateTime::from_timestamp(metrics.timestamp as i64 / 1000, 0)
            .unwrap_or_else(Utc::now)
            .to_rfc3339(),
        level: LogLevel::Info,
        event_type: "METRIC_COLLECTION".to_string(),
        source: "soul-core-rs".to_string(),
        data,
    })
}

/// Create log entry from process metrics
pub fn create_process_log_entry(
    processes: &[crate::process::ProcessMetrics],
) -> Result<LogEntry, SoulCollectorError> {
    let total_processes = processes.len();
    let total_cpu: f32 = processes.iter().map(|p| p.cpu_usage).sum();
    let total_memory: u64 = processes.iter().map(|p| p.memory_usage).sum();

    // Get top 5 processes by CPU usage
    let mut top_cpu_processes = processes.to_vec();
    top_cpu_processes.sort_by(|a, b| b.cpu_usage.partial_cmp(&a.cpu_usage).unwrap());
    top_cpu_processes.truncate(5);

    let top_processes_data: Vec<serde_json::Value> = top_cpu_processes
        .iter()
        .map(|p| {
            serde_json::json!({
                "pid": p.pid,
                "name": p.name,
                "cpu_usage": p.cpu_usage,
                "memory_mb": p.memory_usage as f64 / 1_048_576.0
            })
        })
        .collect();

    let data = serde_json::json!({
        "total_processes": total_processes,
        "total_cpu_usage": total_cpu,
        "total_memory_bytes": total_memory,
        "total_memory_mb": total_memory as f64 / 1_048_576.0,
        "top_processes": top_processes_data
    });

    Ok(LogEntry {
        timestamp: Utc::now().to_rfc3339(),
        level: LogLevel::Info,
        event_type: "PROCESS_COLLECTION".to_string(),
        source: "soul-core-rs".to_string(),
        data,
    })
}

/// Create log entry from high usage alert
pub fn create_alert_log_entry(
    alert: &crate::process::HighUsageAlert,
) -> Result<LogEntry, SoulCollectorError> {
    let data = serde_json::json!({
        "process_name": alert.process_name,
        "pid": alert.pid,
        "resource_type": format!("{:?}", alert.resource_type),
        "usage_percentage": alert.usage_percentage,
        "threshold": alert.threshold,
        "alert_timestamp": alert.timestamp
    });

    Ok(LogEntry {
        timestamp: DateTime::from_timestamp(alert.timestamp as i64 / 1000, 0)
            .unwrap_or_else(Utc::now)
            .to_rfc3339(),
        level: LogLevel::Warn,
        event_type: "HIGH_USAGE_ALERT".to_string(),
        source: "soul-core-rs".to_string(),
        data,
    })
}

/// Get default rotation configuration
fn get_default_rotation_config() -> Result<RotationConfig, SoulCollectorError> {
    Ok(RotationConfig {
        max_size_mb: 10,
        max_files: 5,
        rotate_daily: false,
    })
}
