//! Terminal Display Formatting
//!
//! Handles formatted terminal output for system metrics.

use crate::metrics::SystemMetrics;
use crate::process::ProcessMetrics;
use crate::utils::percentage;
use crate::SoulCollectorError;

/// Display system metrics in table format
pub fn display_metrics_table(metrics: &SystemMetrics) -> Result<(), SoulCollectorError> {
    use console::{style, Term};

    let term = Term::stdout();

    // Header
    term.write_line(&format!(
        "{}",
        style("=== SOUL COLLECTOR SYSTEM METRICS ===")
            .bold()
            .green()
    ))?;
    term.write_line("")?;

    // System Info - consolidated on one line
    term.write_line(&format!("{}", style("System Information:").bold().cyan()))?;
    term.write_line(&format!(
        "  OS: {} {} | Host: {} | Uptime: {} | Arch: {}",
        metrics.system_info.os_name,
        metrics.system_info.os_version,
        metrics.system_info.hostname,
        format_uptime(metrics.system_info.uptime),
        metrics.system_info.cpu_arch
    ))?;
    term.write_line("")?;

    // CPU Usage
    term.write_line(&format!("{}", style("CPU Usage:").bold().cyan()))?;
    let overall_cpu = metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;
    term.write_line(&format!(
        "  Overall: {}",
        percentage::format_percentage(overall_cpu)
    ))?;
    for (i, usage) in metrics.cpu_usage.iter().enumerate() {
        let bar = create_progress_bar(*usage, 20);
        term.write_line(&format!(
            "  Core {}: {} {}",
            i,
            bar,
            percentage::format_percentage(*usage)
        ))?;
    }
    term.write_line("")?;

    // Memory Usage - reorganized layout
    term.write_line(&format!("{}", style("Memory Usage:").bold().cyan()))?;
    let memory_gb = metrics.memory.total as f64 / 1_073_741_824.0;
    let used_gb = metrics.memory.used as f64 / 1_073_741_824.0;
    let available_gb = metrics.memory.available as f64 / 1_073_741_824.0;
    let memory_bar = create_progress_bar(metrics.memory.usage_percentage as f64, 20);

    term.write_line(&format!(
        "  Available: {:.2} GB | Total: {:.2} GB",
        available_gb, memory_gb
    ))?;
    term.write_line(&format!(
        "  Used: {} {:.2} GB ({})",
        memory_bar,
        used_gb,
        percentage::format_percentage(metrics.memory.usage_percentage as f64)
    ))?;
    term.write_line("")?;

    // Disk Usage
    if !metrics.disk.is_empty() {
        term.write_line(&format!("{}", style("Disk Usage:").bold().cyan()))?;
        for disk in &metrics.disk {
            let disk_gb = disk.total_space as f64 / 1_073_741_824.0;
            let used_gb = disk.used_space as f64 / 1_073_741_824.0;
            let disk_bar = create_progress_bar(disk.usage_percentage as f64, 20);
            term.write_line(&format!(
                "  {}: {} {} ({:.2}/{:.2} GB)",
                disk.mount_point,
                disk_bar,
                percentage::format_percentage(disk.usage_percentage as f64),
                used_gb,
                disk_gb
            ))?;
        }
        term.write_line("")?;
    }

    // Network Interfaces - show active interfaces with traffic, or fallback to primary interface
    let mut active_interfaces: Vec<_> = metrics
        .network
        .iter()
        .filter(|iface| {
            let rx_rate_mb = iface.bytes_received_per_sec as f64 / 1_048_576.0;
            let tx_rate_mb = iface.bytes_transmitted_per_sec as f64 / 1_048_576.0;
            rx_rate_mb > 0.01 || tx_rate_mb > 0.01
        })
        .collect();

    // If no active interfaces, fallback to primary interface (en0 or eth0)
    if active_interfaces.is_empty() {
        if let Some(primary_iface) = metrics
            .network
            .iter()
            .find(|iface| iface.interface_name == "en0" || iface.interface_name == "eth0")
        {
            active_interfaces.push(primary_iface);
        }
    }

    if !active_interfaces.is_empty() {
        term.write_line(&format!("{}", style("Network Interfaces:").bold().cyan()))?;
        for iface in active_interfaces {
            let rx_rate_mb = iface.bytes_received_per_sec as f64 / 1_048_576.0;
            let tx_rate_mb = iface.bytes_transmitted_per_sec as f64 / 1_048_576.0;
            let status = if iface.is_up {
                style("UP").green()
            } else {
                style("DOWN").red()
            };
            term.write_line(&format!(
                "  {}: {} | RX: {:.2} MB/s | TX: {:.2} MB/s",
                iface.interface_name, status, rx_rate_mb, tx_rate_mb
            ))?;
        }
        term.write_line("")?;
    }

    // GPU (if available)
    if let Some(gpu) = &metrics.gpu {
        term.write_line(&format!("{}", style("GPU Information:").bold().cyan()))?;
        let gpu_memory_gb = gpu.memory_total as f64 / 1_073_741_824.0;
        let gpu_used_gb = gpu.memory_used as f64 / 1_073_741_824.0;
        let gpu_bar = create_progress_bar(gpu.utilization as f64, 20);

        term.write_line(&format!(
            "  Memory: {:.1}/{:.1} GB | Device: {}",
            gpu_used_gb, gpu_memory_gb, gpu.name
        ))?;
        term.write_line(&format!(
            "  Usage: {} {}",
            gpu_bar,
            percentage::format_percentage(gpu.utilization as f64)
        ))?;
        if let Some(temp) = gpu.temperature {
            term.write_line(&format!("  Temperature: {:.1}°C", temp))?;
        }
        term.write_line("")?;
    }

    // Collection metadata - consolidated on one line
    term.write_line(&format!("{}", style("Collection Info:").bold().cyan()))?;
    term.write_line(&format!(
        "  Collection time: {}ms | Metrics: {} | Version: {}",
        metrics.metadata.collection_time_ms,
        metrics.metadata.metrics_count,
        metrics.metadata.library_version
    ))?;

    Ok(())
}

/// Display process metrics in table format
pub fn display_process_table(processes: &[ProcessMetrics]) -> Result<(), SoulCollectorError> {
    use console::{style, Term};

    let term = Term::stdout();

    if processes.is_empty() {
        return Ok(());
    }

    term.write_line(&format!(
        "{}",
        style("=== PROCESS METRICS ===").bold().green()
    ))?;
    term.write_line("")?;

    // Header
    term.write_line(&format!(
        "{:<8} {:<20} {:<8} {:<12} {:<10}",
        style("PID").bold(),
        style("NAME").bold(),
        style("CPU%").bold(),
        style("MEMORY").bold(),
        style("STATUS").bold()
    ))?;
    term.write_line(&"-".repeat(70))?;

    // Process entries
    for process in processes {
        let memory_mb = process.memory_usage as f64 / 1_048_576.0;
        let status_str = match process.status {
            crate::process::ProcessStatus::Running => style("Running").green(),
            crate::process::ProcessStatus::Sleeping => style("Sleeping").yellow(),
            crate::process::ProcessStatus::Stopped => style("Stopped").red(),
            crate::process::ProcessStatus::Zombie => style("Zombie").red(),
            crate::process::ProcessStatus::Unknown => style("Unknown").dim(),
        };

        term.write_line(&format!(
            "{:<8} {:<20} {:<8.1} {:<12.1} {}",
            process.pid,
            &process.name[..process.name.len().min(20)],
            process.cpu_usage,
            memory_mb,
            status_str
        ))?;
    }

    term.write_line("")?;
    Ok(())
}

/// Display metrics with color coding and live updates
pub fn display_metrics_colored(metrics: &SystemMetrics) -> Result<(), SoulCollectorError> {
    use console::{style, Term};

    let term = Term::stdout();

    // Header with timestamp
    let timestamp = chrono::DateTime::from_timestamp(metrics.timestamp as i64 / 1000, 0)
        .unwrap_or_else(chrono::Utc::now)
        .format("%Y-%m-%d %H:%M:%S UTC");

    term.write_line(&format!(
        "{} {}",
        style("🔮 SOUL COLLECTOR").bold().magenta(),
        style(format!("Live Metrics - {}", timestamp)).dim()
    ))?;
    term.write_line(&"═".repeat(80))?;
    term.write_line("")?;

    // System Info with colors - consolidated on one line
    term.write_line(&format!("{}", style("📊 System Information").bold().cyan()))?;
    term.write_line(&format!(
        "  {} {} {} | {} {} | {} {}",
        style("OS:").bold(),
        style(&metrics.system_info.os_name).green(),
        style(&metrics.system_info.os_version).dim(),
        style("Host:").bold(),
        style(&metrics.system_info.hostname).green(),
        style("Uptime:").bold(),
        style(format_uptime(metrics.system_info.uptime)).yellow()
    ))?;
    term.write_line("")?;

    // CPU Usage with enhanced colors
    term.write_line(&format!("{}", style("🔥 CPU Usage").bold().cyan()))?;
    let overall_cpu = metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;
    let _cpu_color = crate::utils::percentage::get_percentage_color(overall_cpu);
    term.write_line(&format!(
        "  {} {} {}",
        style("Overall:").bold(),
        create_colored_progress_bar(overall_cpu, 30),
        percentage::format_percentage_styled(overall_cpu)
    ))?;

    // Show individual cores in a compact format
    let cores_per_row = 4;
    for chunk in metrics.cpu_usage.chunks(cores_per_row) {
        let mut line = String::from("  ");
        for (i, usage) in chunk.iter().enumerate() {
            let core_num = (chunk.as_ptr() as usize - metrics.cpu_usage.as_ptr() as usize)
                / std::mem::size_of::<f64>()
                + i;
            let percentage_text = percentage::format_percentage_styled(*usage);
            line.push_str(&format!(
                "C{:02}: {} {}  ",
                core_num,
                create_mini_progress_bar(*usage, 8),
                percentage_text
            ));
        }
        term.write_line(&line)?;
    }
    term.write_line("")?;

    // Memory Usage with enhanced visualization - reorganized layout
    term.write_line(&format!("{}", style("💾 Memory Usage").bold().cyan()))?;
    let memory_gb = metrics.memory.total as f64 / 1_073_741_824.0;
    let used_gb = metrics.memory.used as f64 / 1_073_741_824.0;
    let available_gb = metrics.memory.available as f64 / 1_073_741_824.0;
    let memory_color =
        crate::utils::percentage::get_percentage_color(metrics.memory.usage_percentage as f64);

    term.write_line(&format!(
        "  {} {} GB | {} {} GB",
        style("Available:").bold(),
        style(format!("{:.1}", available_gb)).green(),
        style("Total:").bold(),
        style(format!("{:.1}", memory_gb)).white()
    ))?;
    term.write_line(&format!(
        "  {} {} {} GB",
        style("Used:").bold(),
        create_colored_progress_bar(metrics.memory.usage_percentage as f64, 30),
        style(format!("{:.1}", used_gb)).fg(memory_color).bold()
    ))?;

    if metrics.memory.swap_total > 0 {
        let swap_gb = metrics.memory.swap_total as f64 / 1_073_741_824.0;
        let swap_used_gb = metrics.memory.swap_used as f64 / 1_073_741_824.0;
        let swap_usage = if metrics.memory.swap_total > 0 {
            (metrics.memory.swap_used as f64 / metrics.memory.swap_total as f64) * 100.0
        } else {
            0.0
        };
        let swap_color = crate::utils::percentage::get_percentage_color(swap_usage);

        term.write_line(&format!(
            "  {} {} {:.2} GB / {:.2} GB",
            style("Swap:").bold(),
            create_colored_progress_bar(swap_usage, 20),
            style(format!("{:.2}", swap_used_gb)).fg(swap_color),
            style(format!("{:.2}", swap_gb)).dim()
        ))?;
    }
    term.write_line("")?;

    // Disk Usage with colors
    if !metrics.disk.is_empty() {
        term.write_line(&format!("{}", style("💿 Disk Usage").bold().cyan()))?;
        for disk in &metrics.disk {
            let disk_gb = disk.total_space as f64 / 1_073_741_824.0;
            let used_gb = disk.used_space as f64 / 1_073_741_824.0;
            let mount_point_text = style(format!("{}:", &disk.mount_point)).bold();
            let percentage_text =
                percentage::format_percentage_styled(disk.usage_percentage as f64);
            term.write_line(&format!(
                "  {} {} {} ({:.1}/{:.1} GB)",
                mount_point_text,
                create_colored_progress_bar(disk.usage_percentage as f64, 25),
                percentage_text,
                used_gb,
                disk_gb
            ))?;
        }
        term.write_line("")?;
    }

    // Network Interfaces - show active interfaces with traffic, or fallback to primary interface
    let mut active_interfaces: Vec<_> = metrics
        .network
        .iter()
        .filter(|iface| {
            let rx_rate_mb = iface.bytes_received_per_sec as f64 / 1_048_576.0;
            let tx_rate_mb = iface.bytes_transmitted_per_sec as f64 / 1_048_576.0;
            rx_rate_mb > 0.01 || tx_rate_mb > 0.01
        })
        .collect();

    // If no active interfaces, fallback to primary interface (en0 or eth0)
    if active_interfaces.is_empty() {
        if let Some(primary_iface) = metrics
            .network
            .iter()
            .find(|iface| iface.interface_name == "en0" || iface.interface_name == "eth0")
        {
            active_interfaces.push(primary_iface);
        }
    }

    if !active_interfaces.is_empty() {
        term.write_line(&format!("{}", style("🌐 Network Interfaces").bold().cyan()))?;
        for iface in active_interfaces {
            let rx_rate_mb = iface.bytes_received_per_sec as f64 / 1_048_576.0;
            let tx_rate_mb = iface.bytes_transmitted_per_sec as f64 / 1_048_576.0;
            let status_indicator = if iface.is_up {
                style("●").green()
            } else {
                style("●").red()
            };

            // Use yellow satellite for active traffic, dimmed for fallback display
            let activity_indicator = if rx_rate_mb > 0.01 || tx_rate_mb > 0.01 {
                style("📡").yellow()
            } else {
                style("📡").dim()
            };

            term.write_line(&format!(
                "  {} {} {} {} ↓{:.1}MB ↑{:.1}MB",
                status_indicator,
                activity_indicator,
                style(&iface.interface_name).bold(),
                if iface.is_up {
                    style("UP").green()
                } else {
                    style("DOWN").red()
                },
                rx_rate_mb,
                tx_rate_mb
            ))?;
        }
        term.write_line("")?;
    }

    // GPU Information (if available) - reorganized layout
    if let Some(gpu) = &metrics.gpu {
        term.write_line(&format!("{}", style("🎮 GPU Information").bold().cyan()))?;
        let gpu_memory_gb = gpu.memory_total as f64 / 1_073_741_824.0;
        let gpu_used_gb = gpu.memory_used as f64 / 1_073_741_824.0;

        term.write_line(&format!(
            "  {} {:.1} GB / {:.1} GB | {} {}",
            style("Memory:").bold(),
            style(format!("{:.1}", gpu_used_gb)).yellow(),
            style(format!("{:.1}", gpu_memory_gb)).dim(),
            style("Device:").bold(),
            style(&gpu.name).green()
        ))?;
        term.write_line(&format!(
            "  {} {} {}",
            style("Usage:").bold(),
            create_colored_progress_bar(gpu.utilization as f64, 25),
            percentage::format_percentage_styled(gpu.utilization as f64)
        ))?;

        if let Some(temp) = gpu.temperature {
            let temp_color = if temp > 80.0 {
                console::Color::Red
            } else if temp > 70.0 {
                console::Color::Yellow
            } else {
                console::Color::Green
            };
            term.write_line(&format!(
                "  {} {:.1}°C",
                style("Temp:").bold(),
                style(format!("{:.1}", temp)).fg(temp_color)
            ))?;
        }
        term.write_line("")?;
    }

    // Performance metrics - consolidated on one line
    term.write_line(&format!("{}", style("⚡ Performance").bold().cyan()))?;
    term.write_line(&format!(
        "  {} {}ms | {} {} | {} {}",
        style("Collection Time:").bold(),
        style(format!("{}", metrics.metadata.collection_time_ms)).yellow(),
        style("Metrics Count:").bold(),
        style(format!("{}", metrics.metadata.metrics_count)).green(),
        style("Library Version:").bold(),
        style(&metrics.metadata.library_version).dim()
    ))?;

    Ok(())
}

/// Create progress bar for resource usage
pub fn create_progress_bar(usage: f64, max_width: usize) -> String {
    let filled_width = percentage::calculate_progress_bar_fill(usage, max_width);
    let empty_width = max_width - filled_width;

    let color = percentage::get_percentage_color(usage);

    format!(
        "[{}{}]",
        console::style("█".repeat(filled_width)).fg(color),
        " ".repeat(empty_width)
    )
}

/// Create colored progress bar with gradient effect
pub fn create_colored_progress_bar(usage: f64, max_width: usize) -> String {
    let filled_width = percentage::calculate_progress_bar_fill(usage, max_width);
    let empty_width = max_width - filled_width;

    let color = percentage::get_percentage_color(usage);
    let char = "█";

    format!(
        "[{}{}]",
        console::style(char.repeat(filled_width)).fg(color),
        console::style("░".repeat(empty_width)).dim()
    )
}

/// Create mini progress bar for compact display
pub fn create_mini_progress_bar(usage: f64, max_width: usize) -> String {
    let filled_width = percentage::calculate_progress_bar_fill(usage, max_width);
    let empty_width = max_width - filled_width;

    let color = percentage::get_percentage_color(usage);

    format!(
        "{}{}",
        console::style("▓".repeat(filled_width)).fg(color),
        console::style("░".repeat(empty_width)).dim()
    )
}

/// Get color based on usage percentage
///
/// This function is deprecated. Use `percentage::get_percentage_color()` instead.
#[deprecated(note = "Use percentage::get_percentage_color() for consistent color coding")]
pub fn get_usage_color(usage: f64) -> console::Color {
    percentage::get_percentage_color(usage)
}

/// Format uptime in human-readable format
pub fn format_uptime(uptime_seconds: u64) -> String {
    let days = uptime_seconds / 86400;
    let hours = (uptime_seconds % 86400) / 3600;
    let minutes = (uptime_seconds % 3600) / 60;

    if days > 0 {
        format!("{}d {}h {}m", days, hours, minutes)
    } else if hours > 0 {
        format!("{}h {}m", hours, minutes)
    } else {
        format!("{}m", minutes)
    }
}

/// Display live updating header
pub fn display_live_header(iteration: u64, refresh_rate: u64) -> Result<(), SoulCollectorError> {
    use console::{style, Term};

    let term = Term::stdout();
    let timestamp = chrono::Utc::now().format("%H:%M:%S");

    term.write_line(&format!(
        "{} {} {} {} {}",
        style("🔮").magenta(),
        style("SOUL COLLECTOR").bold().magenta(),
        style("LIVE").bold().green(),
        style(format!("#{}", iteration)).dim(),
        style(format!("[{}ms refresh] - {}", refresh_rate, timestamp)).dim()
    ))?;

    Ok(())
}

/// Clear screen for live updates
pub fn clear_screen_for_live_update() -> Result<(), SoulCollectorError> {
    use console::Term;

    let term = Term::stdout();
    term.clear_screen()?;
    term.move_cursor_to(0, 0)?;

    Ok(())
}

/// Display process table with enhanced formatting
pub fn display_enhanced_process_table(
    processes: &[ProcessMetrics],
    limit: Option<usize>,
) -> Result<(), SoulCollectorError> {
    use console::{style, Term};

    let term = Term::stdout();

    if processes.is_empty() {
        return Ok(());
    }

    let display_count = limit.unwrap_or(processes.len()).min(processes.len());
    let processes_to_show = &processes[..display_count];

    term.write_line(&format!(
        "{} {}",
        style("🔍 Top Processes").bold().cyan(),
        style(format!(
            "(showing {} of {})",
            display_count,
            processes.len()
        ))
        .dim()
    ))?;
    term.write_line("")?;

    // Enhanced header
    term.write_line(&format!(
        "{:<8} {:<25} {:<10} {:<12} {:<10} {:<8}",
        style("PID").bold().underlined(),
        style("NAME").bold().underlined(),
        style("CPU%").bold().underlined(),
        style("MEMORY").bold().underlined(),
        style("STATUS").bold().underlined(),
        style("USAGE").bold().underlined()
    ))?;
    term.write_line(&"─".repeat(85))?;

    // Process entries with color coding
    for process in processes_to_show {
        let memory_mb = process.memory_usage as f64 / 1_048_576.0;
        let _cpu_color = percentage::get_percentage_color(process.cpu_usage as f64);
        let memory_color = if memory_mb > 1000.0 {
            console::Color::Red
        } else if memory_mb > 500.0 {
            console::Color::Yellow
        } else {
            console::Color::Green
        };

        let status_str = match process.status {
            crate::process::ProcessStatus::Running => style("Running").green(),
            crate::process::ProcessStatus::Sleeping => style("Sleeping").yellow(),
            crate::process::ProcessStatus::Stopped => style("Stopped").red(),
            crate::process::ProcessStatus::Zombie => style("Zombie").red().bold(),
            crate::process::ProcessStatus::Unknown => style("Unknown").dim(),
        };

        let cpu_bar = create_mini_progress_bar(process.cpu_usage as f64, 8);

        term.write_line(&format!(
            "{:<8} {:<25} {:<10} {:<12} {:<10} {}",
            style(process.pid).dim(),
            &process.name[..process.name.len().min(25)],
            percentage::format_percentage_styled(process.cpu_usage as f64),
            style(format!("{:.1}MB", memory_mb)).fg(memory_color),
            status_str,
            cpu_bar
        ))?;
    }

    term.write_line("")?;
    Ok(())
}

/// Display system alerts with enhanced formatting
pub fn display_system_alerts(
    alerts: &[crate::process::HighUsageAlert],
) -> Result<(), SoulCollectorError> {
    use console::{style, Term};

    if alerts.is_empty() {
        return Ok(());
    }

    let term = Term::stdout();

    term.write_line(&format!(
        "{} {}",
        style("⚠️  SYSTEM ALERTS").bold().red(),
        style(format!("({} active)", alerts.len())).dim()
    ))?;
    term.write_line("")?;

    for alert in alerts {
        let resource_icon = match alert.resource_type {
            crate::process::ResourceType::CPU => "🔥",
            crate::process::ResourceType::Memory => "💾",
            crate::process::ResourceType::Disk => "💿",
        };

        let severity = if alert.usage_percentage > alert.threshold * 1.5 {
            style("CRITICAL").red().bold()
        } else if alert.usage_percentage > alert.threshold * 1.2 {
            style("HIGH").yellow().bold()
        } else {
            style("MEDIUM").yellow()
        };

        term.write_line(&format!(
            "  {} {} {} (PID: {}) - {}: {:.1}% > {:.1}%",
            resource_icon,
            severity,
            style(&alert.process_name).bold(),
            style(alert.pid).dim(),
            style(format!("{:?}", alert.resource_type)).cyan(),
            style(format!("{:.1}", alert.usage_percentage)).red().bold(),
            style(format!("{:.1}", alert.threshold)).dim()
        ))?;
    }

    term.write_line("")?;
    Ok(())
}
