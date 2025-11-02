//! Output Format Handling
//! 
//! Manages different output formats (JSON, table, etc.) for CLI commands.

use crate::SoulCollectorError;
use crate::metrics::SystemMetrics;
use crate::process::ProcessMetrics;

/// Output formats supported by the CLI
#[derive(Debug, Clone)]
pub enum OutputFormat {
    Table,
    Json,
    Csv,
}

impl std::str::FromStr for OutputFormat {
    type Err = SoulCollectorError;
    
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.to_lowercase().as_str() {
            "table" => Ok(OutputFormat::Table),
            "json" => Ok(OutputFormat::Json),
            "csv" => Ok(OutputFormat::Csv),
            _ => Err(SoulCollectorError::ProcessingError(
                format!("Unsupported output format: {}", s)
            )),
        }
    }
}

/// Format system metrics for output
pub fn format_metrics(
    metrics: &SystemMetrics,
    format: &OutputFormat,
) -> Result<String, SoulCollectorError> {
    match format {
        OutputFormat::Json => {
            serde_json::to_string_pretty(metrics)
                .map_err(|e| SoulCollectorError::SerializationError(e.to_string()))
        },
        OutputFormat::Table => {
            // Implementation will be added in task 4.1
            Ok("Table format not yet implemented".to_string())
        },
        OutputFormat::Csv => {
            // Implementation will be added in task 4.1
            Ok("CSV format not yet implemented".to_string())
        },
    }
}

/// Format process metrics for output
pub fn format_processes(
    processes: &[ProcessMetrics],
    format: &OutputFormat,
) -> Result<String, SoulCollectorError> {
    match format {
        OutputFormat::Json => {
            serde_json::to_string_pretty(processes)
                .map_err(|e| SoulCollectorError::SerializationError(e.to_string()))
        },
        OutputFormat::Table => {
            // Implementation will be added in task 4.1
            Ok("Table format not yet implemented".to_string())
        },
        OutputFormat::Csv => {
            // Implementation will be added in task 4.1
            Ok("CSV format not yet implemented".to_string())
        },
    }
}