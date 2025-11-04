//! Structured Logging System
//!
//! Provides JSON-formatted logging with rotation and configurable output.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

pub mod config;
pub mod logger;
pub mod rotation;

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
        // Validate configuration on creation
        if let Err(e) = config::validate_config(&config) {
            eprintln!("Warning: Invalid log configuration: {}", e);
        }
        Self { config }
    }

    /// Log system metrics
    pub fn log_metrics(
        &self,
        metrics: &crate::metrics::SystemMetrics,
    ) -> Result<(), SoulCollectorError> {
        let entry = logger::create_metrics_log_entry(metrics)?;
        logger::write_log_entry(
            &entry,
            &self.config.format,
            self.config.output_path.as_deref(),
        )
    }

    /// Log process metrics
    pub fn log_processes(
        &self,
        processes: &[crate::process::ProcessMetrics],
    ) -> Result<(), SoulCollectorError> {
        if processes.is_empty() {
            return Ok(());
        }

        let entry = logger::create_process_log_entry(processes)?;
        logger::write_log_entry(
            &entry,
            &self.config.format,
            self.config.output_path.as_deref(),
        )
    }

    /// Log high usage alert
    pub fn log_alert(
        &self,
        alert: &crate::process::HighUsageAlert,
    ) -> Result<(), SoulCollectorError> {
        let entry = logger::create_alert_log_entry(alert)?;
        logger::write_log_entry(
            &entry,
            &self.config.format,
            self.config.output_path.as_deref(),
        )
    }

    /// Log custom event
    pub fn log_event(
        &self,
        level: LogLevel,
        event_type: &str,
        data: serde_json::Value,
    ) -> Result<(), SoulCollectorError> {
        let entry = LogEntry {
            timestamp: chrono::Utc::now().to_rfc3339(),
            level,
            event_type: event_type.to_string(),
            source: "soul-core-rs".to_string(),
            data,
        };

        logger::write_log_entry(
            &entry,
            &self.config.format,
            self.config.output_path.as_deref(),
        )
    }

    /// Get current configuration
    pub fn get_config(&self) -> &LogConfig {
        &self.config
    }

    /// Update configuration
    pub fn update_config(&mut self, config: LogConfig) -> Result<(), SoulCollectorError> {
        config::validate_config(&config)?;
        self.config = config;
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
