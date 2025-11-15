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

// Conditional imports for terminal capabilities
#[cfg(feature = "cli-display")]
use terminal_size;

#[cfg(feature = "cli-display")]
use atty;

// Import the new display system
#[cfg(feature = "cli-display")]
use crate::display::{DisplayConfig, DisplayManager, DisplayMode};

/// Execute monitoring loop with real-time display and logging
#[allow(clippy::too_many_arguments)]
pub async fn run_monitoring_loop(
    interval_ms: u64,
    format: &str,
    output_file: Option<&str>,
    include_processes: bool,
    thresholds: &process::ResourceThreshold,
    display_mode: &str,
    no_in_place: bool,
    force_in_place: bool,
    _no_cursor_hide: bool,
    _disable_colors: bool,
    compact_mode: bool,
    show_timing: bool,
    min_update_interval: Option<u64>,
) -> Result<(), SoulCollectorError> {
    let output_format: OutputFormat = format.parse()?;
    let term = Term::stdout();

    // Validate display mode flags
    if no_in_place && force_in_place {
        return Err(SoulCollectorError::InvalidConfiguration(
            "Cannot specify both --no-in-place and --force-in-place".to_string(),
        ));
    }

    // Determine effective display mode with fallback logic
    let (effective_display_mode, display_fallback_reason) = determine_display_mode_with_fallback(
        display_mode,
        no_in_place,
        force_in_place,
        &output_format,
    )?;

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

    // Display startup information with enhanced guidance
    let display_mode_str = &effective_display_mode;

    // Show fallback reason if applicable with helpful guidance
    if let Some(reason) = display_fallback_reason {
        term.write_line(&format!(
            "{}",
            style(format!("Display fallback: {}", reason)).yellow()
        ))?;

        // Provide helpful guidance based on the fallback reason
        if reason.contains("Terminal does not support") {
            term.write_line(&format!(
                "{}",
                style("💡 Tip: Try using a modern terminal emulator like iTerm2, Alacritty, or Windows Terminal").dim()
            ))?;
        } else if reason.contains("format") {
            term.write_line(&format!(
                "{}",
                style("💡 Tip: In-place mode is only available with table format output").dim()
            ))?;
        }
    }

    // Show configuration information
    if compact_mode {
        term.write_line(&format!(
            "{}",
            style("📱 Compact mode enabled for small terminal").cyan()
        ))?;
    }

    if show_timing {
        term.write_line(&format!(
            "{}",
            style("⏱️  Performance timing information enabled").cyan()
        ))?;
    }

    if let Some(interval) = min_update_interval {
        term.write_line(&format!(
            "{}",
            style(format!("🔧 Fixed update interval: {}ms", interval)).cyan()
        ))?;
    }

    term.write_line(&format!(
        "{}",
        style("=== SOUL COLLECTOR MONITORING ===").bold().green()
    ))?;
    term.write_line(&format!(
        "Interval: {}ms | Format: {} | Display: {} | Processes: {}",
        interval_ms, format, display_mode_str, include_processes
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
    let mut last_terminal_size = handle_terminal_resize().ok();
    let mut display_error_count = 0u32;
    const MAX_DISPLAY_ERRORS: u32 = 3;

    // Initialize the new display system for in-place mode
    #[cfg(feature = "cli-display")]
    let _display_manager =
        if effective_display_mode == "in-place" && matches!(output_format, OutputFormat::Table) {
            let display_mode = match effective_display_mode {
                "in-place" => DisplayMode::InPlace,
                "scrolling" => DisplayMode::Scrolling,
                _ => DisplayMode::Auto,
            };

            let config = DisplayConfig {
                mode: display_mode,
                refresh_rate: Duration::from_millis(interval_ms.max(50)), // Ensure minimum 50ms
                fallback_on_error: true,
                enable_colors: !_disable_colors,
            };

            match DisplayManager::new(config) {
                Ok(mut dm) => {
                    if let Err(e) = dm.initialize() {
                        eprintln!(
                            "Failed to initialize display manager: {}, falling back to scrolling",
                            e
                        );
                        None
                    } else {
                        Some(dm)
                    }
                }
                Err(e) => {
                    eprintln!(
                        "Failed to create display manager: {}, falling back to scrolling",
                        e
                    );
                    None
                }
            }
        } else {
            None
        };

    #[cfg(not(feature = "cli-display"))]
    let _display_manager: Option<()> = None;

    loop {
        interval.tick().await;
        iteration += 1;

        let start_time = Instant::now();

        // Check for terminal resize
        if effective_display_mode == "in-place" {
            if let Ok(current_size) = handle_terminal_resize() {
                if let Some(last_size) = last_terminal_size {
                    if current_size != last_size {
                        term.write_line(&format!(
                            "{}",
                            style(format!(
                                "Terminal resized: {}x{} -> {}x{}",
                                last_size.0, last_size.1, current_size.0, current_size.1
                            ))
                            .yellow()
                        ))?;

                        // Clear screen after resize for better display
                        if iteration > 1 {
                            display::clear_screen_for_live_update()?;
                        }
                    }
                }
                last_terminal_size = Some(current_size);
            }
        }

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
            match process::collect_top_resource_processes() {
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
                // Use the new display system if available, otherwise fall back to old system
                #[cfg(feature = "cli-display")]
                let display_result = if effective_display_mode == "in-place" {
                    // TODO: Fix the new display manager - temporarily using old system
                    // if let Some(ref mut dm) = display_manager {
                    //     dm.render(&metrics).map_err(|e| SoulCollectorError::IoError(
                    //         format!("Display render error: {}", e)
                    //     ))
                    // } else {
                    try_in_place_display(
                        iteration,
                        interval_ms,
                        &alerts,
                        &metrics,
                        &process_metrics,
                        include_processes,
                    )
                    // }
                } else {
                    // Use scrolling display
                    try_scrolling_display(
                        iteration,
                        interval_ms,
                        &alerts,
                        &metrics,
                        &process_metrics,
                        include_processes,
                    )
                };

                #[cfg(not(feature = "cli-display"))]
                let display_result = if effective_display_mode == "in-place" {
                    // Try in-place display with error recovery
                    try_in_place_display(
                        iteration,
                        interval_ms,
                        &alerts,
                        &metrics,
                        &process_metrics,
                        include_processes,
                    )
                } else {
                    // Use scrolling display
                    try_scrolling_display(
                        iteration,
                        interval_ms,
                        &alerts,
                        &metrics,
                        &process_metrics,
                        include_processes,
                    )
                };

                // Handle display errors with fallback
                match display_result {
                    Ok(()) => {
                        // Reset error count on successful display
                        display_error_count = 0;
                    }
                    Err(e) => {
                        display_error_count += 1;

                        // Show error recovery information
                        if let Err(recovery_err) = display_error_recovery_info(&e.to_string()) {
                            eprintln!("Failed to display error recovery info: {}", recovery_err);
                        }

                        // If we've had too many display errors, fall back to basic output
                        if display_error_count >= MAX_DISPLAY_ERRORS {
                            eprintln!(
                                "Too many display errors ({}), falling back to basic output",
                                display_error_count
                            );

                            // Basic fallback output
                            println!("=== BASIC METRICS OUTPUT ===");
                            println!("Timestamp: {}", metrics.timestamp);
                            if !metrics.cpu_usage.is_empty() {
                                let avg_cpu = metrics.cpu_usage.iter().sum::<f64>()
                                    / metrics.cpu_usage.len() as f64;
                                println!("CPU: {:.1}%", avg_cpu);
                            }
                            println!(
                                "Memory: {:.1}% ({} MB / {} MB)",
                                metrics.memory.usage_percentage,
                                metrics.memory.used / (1024 * 1024),
                                metrics.memory.total / (1024 * 1024)
                            );
                            println!("================================");
                        }
                    }
                }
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
        let show_collection_time = true;

        if matches!(output_format, OutputFormat::Table) && show_collection_time {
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
        process::collect_top_resource_processes()?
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
                    disk_name, disk.total_space, metrics.timestamp
                );
                println!(
                    "disk,{}_used,{},bytes,{}",
                    disk_name, disk.used_space, metrics.timestamp
                );
                println!(
                    "disk,{}_usage_percentage,{:.2},percent,{}",
                    disk_name, disk.usage_percentage, metrics.timestamp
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

/// Determine display mode with comprehensive fallback logic
fn determine_display_mode_with_fallback(
    display_mode: &str,
    no_in_place: bool,
    force_in_place: bool,
    output_format: &OutputFormat,
) -> Result<(&'static str, Option<String>), SoulCollectorError> {
    // Handle explicit flags first
    if no_in_place {
        return Ok(("scrolling", None));
    }

    if force_in_place {
        // Check if force in-place is compatible with output format
        if !matches!(output_format, OutputFormat::Table) {
            return Ok((
                "scrolling",
                Some(format!(
                    "In-place mode not compatible with {:?} format",
                    output_format
                )),
            ));
        }
        return Ok(("in-place", None));
    }

    // Non-table formats should use scrolling mode
    if !matches!(output_format, OutputFormat::Table) {
        return Ok((
            "scrolling",
            Some(format!(
                "Using scrolling mode for {:?} format",
                output_format
            )),
        ));
    }

    // Parse and validate the display mode string
    let requested_mode = match display_mode.to_lowercase().as_str() {
        "in-place" | "inplace" => "in-place",
        "scrolling" | "scroll" => "scrolling",
        "auto" => {
            // Auto mode: detect terminal capabilities
            return determine_auto_display_mode();
        }
        _ => {
            return Err(SoulCollectorError::InvalidConfiguration(format!(
                "Invalid display mode '{}'. Valid options: in-place, scrolling, auto",
                display_mode
            )));
        }
    };

    // For explicit modes, check terminal compatibility
    if requested_mode == "in-place" {
        match check_terminal_capabilities() {
            Ok(true) => Ok(("in-place", None)),
            Ok(false) => Ok((
                "scrolling",
                Some(
                    "Terminal does not support in-place display, falling back to scrolling"
                        .to_string(),
                ),
            )),
            Err(e) => Ok((
                "scrolling",
                Some(format!(
                    "Could not detect terminal capabilities ({}), falling back to scrolling",
                    e
                )),
            )),
        }
    } else {
        Ok((requested_mode, None))
    }
}

/// Determine display mode automatically based on terminal capabilities
fn determine_auto_display_mode() -> Result<(&'static str, Option<String>), SoulCollectorError> {
    match check_terminal_capabilities() {
        Ok(true) => Ok((
            "in-place",
            Some("Auto-detected in-place display support".to_string()),
        )),
        Ok(false) => Ok((
            "scrolling",
            Some("Auto-detected limited terminal, using scrolling mode".to_string()),
        )),
        Err(e) => Ok((
            "scrolling",
            Some(format!(
                "Could not auto-detect terminal capabilities ({}), defaulting to scrolling",
                e
            )),
        )),
    }
}

/// Check if the terminal supports in-place display features
#[cfg(feature = "cli-display")]
fn check_terminal_capabilities() -> Result<bool, String> {
    // Check if we're in a TTY
    if !atty::is(atty::Stream::Stdout) {
        return Ok(false);
    }

    // Check for basic ANSI support by looking at environment variables
    if let Ok(term) = std::env::var("TERM") {
        // Common terminals that support ANSI sequences
        let supported_terms = [
            "xterm",
            "xterm-256color",
            "screen",
            "tmux",
            "alacritty",
            "kitty",
            "iterm",
            "vt100",
            "vt220",
            "linux",
        ];

        for supported in &supported_terms {
            if term.contains(supported) {
                return Ok(true);
            }
        }
    }

    // Check COLORTERM environment variable
    if std::env::var("COLORTERM").is_ok() {
        return Ok(true);
    }

    // Check if we're in a known CI environment (usually doesn't support interactive display)
    let ci_vars = [
        "CI",
        "CONTINUOUS_INTEGRATION",
        "GITHUB_ACTIONS",
        "TRAVIS",
        "CIRCLECI",
    ];
    for var in &ci_vars {
        if std::env::var(var).is_ok() {
            return Ok(false);
        }
    }

    // Default to basic support if we can't determine
    Ok(true)
}

/// Stub version for non-CLI builds
#[cfg(not(feature = "cli-display"))]
fn check_terminal_capabilities() -> Result<bool, String> {
    Ok(false)
}

/// Handle terminal resize events during monitoring
#[cfg(feature = "cli-display")]
fn handle_terminal_resize() -> Result<(u16, u16), String> {
    match terminal_size::terminal_size() {
        Some((terminal_size::Width(w), terminal_size::Height(h))) => Ok((w, h)),
        None => Err("Could not determine terminal size".to_string()),
    }
}

/// Fallback terminal resize handler when cli-display feature is not available
#[cfg(not(feature = "cli-display"))]
fn handle_terminal_resize() -> Result<(u16, u16), String> {
    // Return a default size when terminal_size is not available
    Ok((80, 24))
}

/// Display comprehensive error recovery information with user guidance
fn display_error_recovery_info(error: &str) -> Result<(), SoulCollectorError> {
    let term = Term::stdout();
    term.write_line(&format!(
        "{}",
        style("⚠️  DISPLAY ERROR RECOVERY").bold().red()
    ))?;
    term.write_line(&format!("Error: {}", error))?;
    term.write_line("")?;

    // Provide specific guidance based on error type
    if error.contains("ANSI") || error.contains("cursor") {
        term.write_line(&format!(
            "{}",
            style("🔧 TROUBLESHOOTING TIPS:").bold().yellow()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Your terminal may not support ANSI escape sequences").dim()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Try using --no-in-place to force scrolling mode").dim()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Consider upgrading to a modern terminal emulator").dim()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Set SOUL_COLLECTOR_DISPLAY_MODE=scrolling to avoid this issue").dim()
        ))?;
    } else if error.contains("resize") || error.contains("size") {
        term.write_line(&format!(
            "{}",
            style("🔧 TERMINAL SIZE ISSUE:").bold().yellow()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Try resizing your terminal window").dim()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Use --compact-mode for small terminals").dim()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Minimum recommended size: 80x24 characters").dim()
        ))?;
    } else if error.contains("write") || error.contains("I/O") {
        term.write_line(&format!("{}", style("🔧 OUTPUT ISSUE:").bold().yellow()))?;
        term.write_line(&format!(
            "{}",
            style("  • Check if output is being redirected or piped").dim()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Try running without output redirection").dim()
        ))?;
        term.write_line(&format!(
            "{}",
            style("  • Use --format json for non-interactive output").dim()
        ))?;
    }

    term.write_line("")?;
    term.write_line(&format!(
        "{}",
        style("Attempting to continue with fallback display mode...").yellow()
    ))?;
    term.write_line("")?;
    Ok(())
}

/// Try in-place display with error handling
fn try_in_place_display(
    iteration: u64,
    _interval_ms: u64,
    alerts: &[process::HighUsageAlert],
    metrics: &crate::metrics::SystemMetrics,
    process_metrics: &[process::ProcessMetrics],
    include_processes: bool,
) -> Result<(), SoulCollectorError> {
    let term = Term::stdout();

    // Clear screen for live updates
    if iteration > 1 {
        display::clear_screen_for_live_update()?;
    }

    // Display live header
    display::display_live_header(iteration, _interval_ms)?;
    term.write_line("")?;

    // Show alerts first if any
    if !alerts.is_empty() {
        display::display_system_alerts(alerts)?;
    }

    // Display enhanced metrics
    display::display_metrics_colored(metrics)?;

    if include_processes && !process_metrics.is_empty() {
        // Show top 10 processes by CPU usage
        let mut top_processes = process_metrics.to_vec();
        top_processes.sort_by(|a, b| b.cpu_usage.partial_cmp(&a.cpu_usage).unwrap());

        display::display_enhanced_process_table(&top_processes, Some(10))?;
    }

    // Show footer with controls
    term.write_line(&format!(
        "{}",
        style("Press Ctrl+C to stop monitoring").dim().italic()
    ))?;

    Ok(())
}

/// Try scrolling display with error handling
fn try_scrolling_display(
    iteration: u64,
    _interval_ms: u64,
    alerts: &[process::HighUsageAlert],
    metrics: &crate::metrics::SystemMetrics,
    process_metrics: &[process::ProcessMetrics],
    include_processes: bool,
) -> Result<(), SoulCollectorError> {
    let term = Term::stdout();

    // For scrolling mode, show a separator between iterations
    if iteration > 1 {
        term.write_line(&format!("{}", style("─".repeat(80)).dim()))?;
    }

    // Display header with timestamp
    term.write_line(&format!(
        "{}",
        style(format!(
            "=== Iteration {} - {} ===",
            iteration,
            chrono::DateTime::from_timestamp(metrics.timestamp as i64, 0)
                .map(|dt| dt.format("%H:%M:%S").to_string())
                .unwrap_or_else(|| "Unknown".to_string())
        ))
        .bold()
        .green()
    ))?;

    // Show alerts first if any
    if !alerts.is_empty() {
        display::display_system_alerts(alerts)?;
    }

    // Display enhanced metrics
    display::display_metrics_colored(metrics)?;

    if include_processes && !process_metrics.is_empty() {
        // Show top 10 processes by CPU usage
        let mut top_processes = process_metrics.to_vec();
        top_processes.sort_by(|a, b| b.cpu_usage.partial_cmp(&a.cpu_usage).unwrap());

        display::display_enhanced_process_table(&top_processes, Some(10))?;
    }

    term.write_line("")?; // Empty line for separation

    Ok(())
}
