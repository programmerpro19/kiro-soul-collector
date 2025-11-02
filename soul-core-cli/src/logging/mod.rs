//! Structured Logging System
//! 
//! Provides JSON-formatted logging with rotation and configurable output.

use serde::{Deserialize, Serialize};
use crate::SoulCollectorError;

pub mod logger;
pub mod rotation;
pub mod config;

/// Log configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogConfig {
    pub output_path: Option<String>,
    pub format: LogFormat,
    pub rotation: RotationConfig,
    pub level: LogLevel,
}

/// Log output format
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum LogFormat {
    Json,
    Text,
}

/// Log rotation configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RotationConfig {
    pub max_size_mb: u64,
    pub max_files: u32,
    pub rotate_daily: bool,
}

/// Log level
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum LogLevel {
    Error,
    Warn,
    Info,
    Debug,
}

/// Structured log entry
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogEntry {
    pub timestamp: String,
    pub level: LogLevel,
    pub event_type: String,
    pub source: String,
    pub data: serde_json::Value,
}

/// Metric logger for system metrics
pub struct MetricLogger {
    config: LogConfig,
}

impl MetricLogger {
    /// Create a new metric logger
    pub fn new(config: LogConfig) -> Self {
        Self { config }
    }
    
    /// Log system metrics
    pub fn log_metrics(&self, metrics: &crate::metrics::SystemMetrics) -> Result<(), SoulCollectorError> {
        // Implementation will be added in task 4.2
        Ok(())
    }
    
    /// Log process metrics
    pub fn log_processes(&self, processes: &[crate::process::ProcessMetrics]) -> Result<(), SoulCollectorError> {
        // Implementation will be added in task 4.2
        Ok(())
    }
    
    /// Log high usage alert
    pub fn log_alert(&self, alert: &crate::process::HighUsageAlert) -> Result<(), SoulCollectorError> {
        // Implementation will be added in task 4.2
        Ok(())
    }
}

impl Default for LogConfig {
    fn default() -> Self {
        Self {
            output_path: None,
            format: LogFormat::Json,
            rotation: RotationConfig {
                max_size_mb: 100,
                max_files: 5,
                rotate_daily: true,
            },
            level: LogLevel::Info,
        }
    }
}