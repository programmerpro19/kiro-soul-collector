//! CLI Interface Implementation
//! 
//! Provides command-line interface functionality for the Soul Collector tool.

use crate::SoulCollectorError;
use crate::metrics::SystemMetrics;
use crate::process::{ProcessMetrics, ResourceThreshold};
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
        // Implementation will be added in task 4.1
        println!("Starting monitoring with interval: {}ms", interval);
        println!("Format: {}, Output: {:?}", format, output);
        println!("Process monitoring: {}", processes);
        println!("Thresholds - CPU: {}%, Memory: {}%", cpu_threshold, memory_threshold);
        Ok(())
    }
    
    /// Run snapshot command
    pub async fn run_snapshot(
        &self,
        format: &str,
        processes: bool,
    ) -> Result<(), SoulCollectorError> {
        // Implementation will be added in task 4.1
        println!("Taking snapshot with format: {}", format);
        println!("Include processes: {}", processes);
        Ok(())
    }
    
    /// Set up logging
    pub fn setup_logging(&mut self, config: LogConfig) -> Result<(), SoulCollectorError> {
        self.logger = Some(MetricLogger::new(config));
        Ok(())
    }
}