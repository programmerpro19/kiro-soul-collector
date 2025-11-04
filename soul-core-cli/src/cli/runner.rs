//! CLI Command Runner
//!
//! Executes CLI commands and manages the monitoring loop.

use crate::cli::display;
use crate::cli::output::{format_metrics, format_processes, OutputFormat};
use crate::logging::{LogConfig, LogLevel, MetricLogger};
use crate::metrics;
use crate::process;
use crate::SoulCollectorError;
use console::{style, Term};
use std::time::{Duration, Instant};
use tokio::time;

/// Execute monitoring loop with real-time display and logging
pub async fn run_monitoring_loop(
    interval_ms: u64,
    format: &str,
    output_file: Option<&str>,
    include_processes: bool,
    thresholds: &process::ResourceThreshold,
) -> Result<(), SoulCollectorError> {
    let output_format: OutputFormat = format.parse()?;
    let term = Term::stdout();

    // Set up logging if output file is specified
    let mut logger = if let Some(file_path) = output_file {
        let log_config = LogConfig {
            output_path: Some(file_path.to_string()),
            level: LogLevel::Info,
            format: crate::logging::LogFormat::Json,
            rotation: crate::logging::RotationConfig {
                max_size_mb: 10,
                max_files: 5,
                rotate_daily: false,
            },
        };
        Some(MetricLogger::new(log_config))
    } else {
        None
    };

    term.write_line(&format!(
        "{}",
        style("=== SOUL COLLECTOR MONITORING ===").bold().green()
    ))?;
    term.write_line(&format!(
        "Interval: {}ms | Format: {} | Processes: {}",
        interval_ms, format, include_processes
    ))?;

    if let Some(ref file) = output_file {
        term.write_line(&format!("Logging to: {}", file))?;
    }

    term.write_line(&format!(
        "Thresholds - CPU: {}% | Memory: {}%",
        thresholds.cpu_threshold, thresholds.memory_threshold
    ))?;
    term.write_line(&format!("{}", style("Press Ctrl+C to stop").dim()))?;
    term.write_line("")?;

    let mut interval = time::interval(Duration::from_millis(interval_ms));
    let mut iteration = 0u64;

    loop {
        interval.tick().await;
        iteration += 1;

        let start_time = Instant::now();

        // Collect metrics
        let metrics = match metrics::collect_system_metrics() {
            Ok(m) => m,
            Err(e) => {
                eprintln!("Error collecting metrics: {}", e);
                continue;
            }
        };

        // Collect process metrics if requested
        let process_metrics = if include_processes {
            match process::collect_process_metrics() {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("Error collecting process metrics: {}", e);
                    vec![]
                }
            }
        } else {
            vec![]
        };

        // Check for high usage alerts
        let alerts = if include_processes {
            process::check_high_usage_alerts(&process_metrics, thresholds)
        } else {
            vec![]
        };

        // Display alerts if any
        if !alerts.is_empty() {
            term.write_line(&format!("{}", style("⚠️  HIGH USAGE ALERTS:").bold().red()))?;
            for alert in &alerts {
                let alert_msg = format!(
                    "  {} (PID: {}) - {:?}: {:.1}% (threshold: {:.1}%)",
                    alert.process_name,
                    alert.pid,
                    alert.resource_type,
                    alert.usage_percentage,
                    alert.threshold
                );
                term.write_line(&format!("{}", style(alert_msg).red()))?;
            }
            term.write_line("")?;
        }

        // Display metrics based on format
        match output_format {
            OutputFormat::Table => {
                // Clear screen for live updates
                if iteration > 1 {
                    display::clear_screen_for_live_update()?;
                }

                // Display live header
                display::display_live_header(iteration, interval_ms)?;
                term.write_line("")?;

                // Show alerts first if any
                if !alerts.is_empty() {
                    display::display_system_alerts(&alerts)?;
                }

                // Display enhanced metrics
                display::display_metrics_colored(&metrics)?;

                if include_processes && !process_metrics.is_empty() {
                    // Show top 10 processes by CPU usage
                    let mut top_processes = process_metrics.clone();
                    top_processes.sort_by(|a, b| b.cpu_usage.partial_cmp(&a.cpu_usage).unwrap());

                    display::display_enhanced_process_table(&top_processes, Some(10))?;
                }

                // Show footer with controls
                term.write_line(&format!(
                    "{}",
                    style("Press Ctrl+C to stop monitoring").dim().italic()
                ))?;
            }
            OutputFormat::Json => {
                let json_output = format_metrics(&metrics, &output_format)?;
                println!("{}", json_output);

                if include_processes && !process_metrics.is_empty() {
                    let process_json = format_processes(&process_metrics, &output_format)?;
                    println!("Process Metrics:");
                    println!("{}", process_json);
                }
            }
            OutputFormat::Csv => {
                // CSV output for monitoring (basic implementation)
                println!("timestamp,cpu_avg,memory_used_gb,memory_percent");
                let cpu_avg =
                    metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;
                let memory_gb = metrics.memory.used as f64 / 1_073_741_824.0;
                println!(
                    "{},{:.2},{:.2},{:.1}",
                    metrics.timestamp, cpu_avg, memory_gb, metrics.memory.usage_percentage
                );
            }
        }

        // Log to file if configured
        if let Some(ref mut log) = logger {
            log.log_metrics(&metrics)?;
            if !process_metrics.is_empty() {
                log.log_processes(&process_metrics)?;
            }
            for alert in &alerts {
                log.log_alert(alert)?;
            }
        }

        let collection_time = start_time.elapsed();

        // Show collection time in table mode
        if matches!(output_format, OutputFormat::Table) {
            term.write_line(&format!(
                "{}",
                style(format!(
                    "Collection completed in {:.2}ms",
                    collection_time.as_secs_f64() * 1000.0
                ))
                .dim()
            ))?;
        }
    }
}

/// Take a single metrics snapshot
pub async fn take_snapshot(
    format: &str,
    include_processes: bool,
) -> Result<(), SoulCollectorError> {
    let output_format: OutputFormat = format.parse()?;

    // Collect system metrics
    let metrics = metrics::collect_system_metrics()?;

    // Collect process metrics if requested
    let process_metrics = if include_processes {
        process::collect_process_metrics()?
    } else {
        vec![]
    };

    // Output based on format
    match output_format {
        OutputFormat::Json => {
            let json_output = format_metrics(&metrics, &output_format)?;
            println!("{}", json_output);

            if !process_metrics.is_empty() {
                let process_json = format_processes(&process_metrics, &output_format)?;
                println!("\nProcess Metrics:");
                println!("{}", process_json);
            }
        }
        OutputFormat::Table => {
            // Use enhanced display for snapshots too
            display::display_metrics_colored(&metrics)?;

            if !process_metrics.is_empty() {
                // Sort processes by CPU usage for snapshot
                let mut sorted_processes = process_metrics.clone();
                sorted_processes.sort_by(|a, b| b.cpu_usage.partial_cmp(&a.cpu_usage).unwrap());
                display::display_enhanced_process_table(&sorted_processes, Some(20))?;
            }
        }
        OutputFormat::Csv => {
            // CSV header
            println!("metric_type,name,value,unit,timestamp");

            // System metrics
            println!(
                "cpu,overall_usage,{:.2},percent,{}",
                metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64,
                metrics.timestamp
            );

            for (i, usage) in metrics.cpu_usage.iter().enumerate() {
                println!(
                    "cpu,core_{}_usage,{:.2},percent,{}",
                    i, usage, metrics.timestamp
                );
            }

            println!(
                "memory,total,{},bytes,{}",
                metrics.memory.total, metrics.timestamp
            );
            println!(
                "memory,used,{},bytes,{}",
                metrics.memory.used, metrics.timestamp
            );
            println!(
                "memory,usage_percentage,{:.2},percent,{}",
                metrics.memory.usage_percentage, metrics.timestamp
            );

            for disk in &metrics.disk {
                let disk_name = disk.mount_point.replace("/", "root");
                println!(
                    "disk,{}_total,{},bytes,{}",
                    disk_name,
                    disk.total_space,
                    metrics.timestamp
                );
                println!(
                    "disk,{}_used,{},bytes,{}",
                    disk_name,
                    disk.used_space,
                    metrics.timestamp
                );
                println!(
                    "disk,{}_usage_percentage,{:.2},percent,{}",
                    disk_name,
                    disk.usage_percentage,
                    metrics.timestamp
                );
            }

            for iface in &metrics.network {
                println!(
                    "network,{}_rx,{},bytes,{}",
                    iface.interface_name, iface.bytes_received, metrics.timestamp
                );
                println!(
                    "network,{}_tx,{},bytes,{}",
                    iface.interface_name, iface.bytes_transmitted, metrics.timestamp
                );
            }

            // Process metrics in CSV format
            if !process_metrics.is_empty() {
                println!("\n# Process Metrics");
                println!("pid,name,cpu_usage,memory_usage,status");
                for process in &process_metrics {
                    println!(
                        "{},{},{:.2},{},{:?}",
                        process.pid,
                        process.name,
                        process.cpu_usage,
                        process.memory_usage,
                        process.status
                    );
                }
            }
        }
    }

    Ok(())
}
