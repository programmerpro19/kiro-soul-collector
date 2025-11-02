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
        // Collect system metrics
        let metrics = crate::metrics::collect_system_metrics()?;
        
        // Collect process metrics if requested
        let process_metrics = if processes {
            crate::process::collect_process_metrics()?
        } else {
            vec![]
        };
        
        // Output based on format
        match format {
            "json" => {
                let json_output = crate::metrics::serialize_metrics_to_json(&metrics)?;
                println!("{}", json_output);
                
                if !process_metrics.is_empty() {
                    let process_json = serde_json::to_string_pretty(&process_metrics)
                        .map_err(|e| SoulCollectorError::SerializationError(e.to_string()))?;
                    println!("\nProcess Metrics:");
                    println!("{}", process_json);
                }
            },
            "table" => {
                display::display_metrics_table(&metrics)?;
                
                if !process_metrics.is_empty() {
                    display::display_process_table(&process_metrics)?;
                }
            },
            _ => {
                return Err(SoulCollectorError::ProcessingError(
                    format!("Unsupported format: {}", format)
                ));
            }
        }
        
        Ok(())
    }
    
    /// Set up logging
    pub fn setup_logging(&mut self, config: LogConfig) -> Result<(), SoulCollectorError> {
        self.logger = Some(MetricLogger::new(config));
        Ok(())
    }
}