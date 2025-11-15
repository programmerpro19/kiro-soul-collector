//! Output Format Handling
//!
//! Manages different output formats (JSON, table, etc.) for CLI commands.

use crate::metrics::SystemMetrics;
use crate::process::ProcessMetrics;
use crate::utils::percentage;
use crate::SoulCollectorError;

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
            _ => Err(SoulCollectorError::ProcessingError(format!(
                "Unsupported output format: {}",
                s
            ))),
        }
    }
}

/// Format system metrics for output
pub fn format_metrics(
    metrics: &SystemMetrics,
    format: &OutputFormat,
) -> Result<String, SoulCollectorError> {
    match format {
        OutputFormat::Json => serde_json::to_string_pretty(metrics)
            .map_err(|e| SoulCollectorError::SerializationError(e.to_string())),
        OutputFormat::Table => {
            // For table format, we'll use the display module
            // This is mainly used for string-based output needs
            let mut output = String::new();
            output.push_str("=== SYSTEM METRICS ===\n");
            output.push_str(&format!("Timestamp: {}\n", metrics.timestamp));
            output.push_str(&format!(
                "CPU Usage: {}\n",
                percentage::format_percentage(
                    metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64
                )
            ));
            output.push_str(&format!(
                "Memory Usage: {}\n",
                percentage::format_percentage(metrics.memory.usage_percentage as f64)
            ));
            output.push_str(&format!(
                "Collection Time: {}ms\n",
                metrics.metadata.collection_time_ms
            ));
            Ok(output)
        }
        OutputFormat::Csv => {
            let mut csv = String::new();
            csv.push_str("metric_type,name,value,unit,timestamp\n");

            // CPU metrics
            let cpu_avg = metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;
            csv.push_str(&format!(
                "cpu,overall_usage,{},percent,{}\n",
                percentage::format_percentage_csv(cpu_avg),
                metrics.timestamp
            ));

            for (i, usage) in metrics.cpu_usage.iter().enumerate() {
                csv.push_str(&format!(
                    "cpu,core_{}_usage,{},percent,{}\n",
                    i,
                    percentage::format_percentage_csv(*usage),
                    metrics.timestamp
                ));
            }

            // Memory metrics
            csv.push_str(&format!(
                "memory,total,{},bytes,{}\n",
                metrics.memory.total, metrics.timestamp
            ));
            csv.push_str(&format!(
                "memory,used,{},bytes,{}\n",
                metrics.memory.used, metrics.timestamp
            ));
            csv.push_str(&format!(
                "memory,usage_percentage,{},percent,{}\n",
                percentage::format_percentage_csv(metrics.memory.usage_percentage as f64),
                metrics.timestamp
            ));

            // Disk metrics
            for disk in &metrics.disk {
                let disk_name = disk.mount_point.replace("/", "root");
                csv.push_str(&format!(
                    "disk,{}_total,{},bytes,{}\n",
                    disk_name, disk.total_space, metrics.timestamp
                ));
                csv.push_str(&format!(
                    "disk,{}_used,{},bytes,{}\n",
                    disk_name, disk.used_space, metrics.timestamp
                ));
                csv.push_str(&format!(
                    "disk,{}_usage_percentage,{},percent,{}\n",
                    disk_name,
                    percentage::format_percentage_csv(disk.usage_percentage as f64),
                    metrics.timestamp
                ));
            }

            // Network metrics
            for iface in &metrics.network {
                csv.push_str(&format!(
                    "network,{}_rx,{},bytes,{}\n",
                    iface.interface_name, iface.bytes_received, metrics.timestamp
                ));
                csv.push_str(&format!(
                    "network,{}_tx,{},bytes,{}\n",
                    iface.interface_name, iface.bytes_transmitted, metrics.timestamp
                ));
            }

            Ok(csv)
        }
    }
}

/// Format process metrics for output
pub fn format_processes(
    processes: &[ProcessMetrics],
    format: &OutputFormat,
) -> Result<String, SoulCollectorError> {
    match format {
        OutputFormat::Json => serde_json::to_string_pretty(processes)
            .map_err(|e| SoulCollectorError::SerializationError(e.to_string())),
        OutputFormat::Table => {
            let mut output = String::new();
            output.push_str("=== PROCESS METRICS ===\n");
            output.push_str(&format!(
                "{:<8} {:<20} {:<8} {:<12} {:<10}\n",
                "PID", "NAME", "CPU%", "MEMORY", "STATUS"
            ));
            output.push_str(&"-".repeat(70));
            output.push('\n');

            for process in processes {
                let memory_mb = process.memory_usage as f64 / 1_048_576.0;
                output.push_str(&format!(
                    "{:<8} {:<20} {:<8} {:<12.1} {:?}\n",
                    process.pid,
                    &process.name[..process.name.len().min(20)],
                    percentage::format_percentage(process.cpu_usage as f64),
                    memory_mb,
                    process.status
                ));
            }

            Ok(output)
        }
        OutputFormat::Csv => {
            let mut csv = String::new();
            csv.push_str("pid,name,cpu_usage,memory_usage_bytes,memory_usage_mb,status\n");

            for process in processes {
                let memory_mb = process.memory_usage as f64 / 1_048_576.0;
                csv.push_str(&format!(
                    "{},{},{},{},{:.2},{:?}\n",
                    process.pid,
                    process.name.replace(",", ";"), // Escape commas in process names
                    percentage::format_percentage_csv(process.cpu_usage as f64),
                    process.memory_usage,
                    memory_mb,
                    process.status
                ));
            }

            Ok(csv)
        }
    }
}
