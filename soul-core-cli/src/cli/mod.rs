//! CLI Interface Implementation
//! 
//! Provides command-line interface functionality for the Soul Collector tool.

use crate::SoulCollectorError;
use crate::logging::{MetricLogger, LogConfig};

pub mod runner;
pub mod display;
pub mod output;

/// CLI runner for executing commands
pub struct CliRunner {
    logger: Option<MetricLogger>,
}

impl CliRunner {
    /// Create a new CLI runner
    pub fn new() -> Self {
        Self { logger: None }
    }
    
    /// Run monitoring command
    pub async fn run_monitor(
        &self,
        interval: u64,
        format: &str,
        output: Option<&str>,
        processes: bool,
        cpu_threshold: f32,
        memory_threshold: f32,
    ) -> Result<(), SoulCollectorError> {
        // Create resource thresholds
        let thresholds = crate::process::ResourceThreshold {
            cpu_threshold,
            memory_threshold,
            disk_threshold: 95.0, // Default disk threshold
            monitor_cpu: true,
            monitor_memory: true,
            monitor_disk: true,
            alert_cooldown_seconds: 60,
            max_alerts_history: 100,
        };
        
        // Run the monitoring loop
        runner::run_monitoring_loop(
            interval,
            format,
            output,
            processes,
            &thresholds,
        ).await
    }
    
    /// Run snapshot command
    pub async fn run_snapshot(
        &self,
        format: &str,
        processes: bool,
    ) -> Result<(), SoulCollectorError> {
        runner::take_snapshot(format, processes).await
    }
    
    /// Set up logging
    pub fn setup_logging(&mut self, config: LogConfig) -> Result<(), SoulCollectorError> {
        self.logger = Some(MetricLogger::new(config));
        Ok(())
    }
}