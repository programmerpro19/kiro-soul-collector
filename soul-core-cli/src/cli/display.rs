//! Terminal Display Formatting
//! 
//! Handles formatted terminal output for system metrics.

use crate::SoulCollectorError;
use crate::metrics::SystemMetrics;
use crate::process::ProcessMetrics;

impl From<std::io::Error> for SoulCollectorError {
    fn from(error: std::io::Error) -> Self {
        SoulCollectorError::SystemMetricsError(format!("IO error: {}", error))
    }
}

/// Display system metrics in table format
pub fn display_metrics_table(metrics: &SystemMetrics) -> Result<(), SoulCollectorError> {
    use console::{style, Term};
    
    let term = Term::stdout();
    
    // Header
    term.write_line(&format!("{}", style("=== SOUL COLLECTOR SYSTEM METRICS ===").bold().green()))?;
    term.write_line("")?;
    
    // System Info
    term.write_line(&format!("{}", style("System Information:").bold().cyan()))?;
    term.write_line(&format!("  OS: {} {}", metrics.system_info.os_name, metrics.system_info.os_version))?;
    term.write_line(&format!("  Hostname: {}", metrics.system_info.hostname))?;
    term.write_line(&format!("  Uptime: {} seconds", metrics.system_info.uptime))?;
    term.write_line(&format!("  CPU Architecture: {}", metrics.system_info.cpu_arch))?;
    term.write_line("")?;
    
    // CPU Usage
    term.write_line(&format!("{}", style("CPU Usage:").bold().cyan()))?;
    let overall_cpu = metrics.cpu_usage.iter().sum::<f32>() / metrics.cpu_usage.len() as f32;
    term.write_line(&format!("  Overall: {:.1}%", overall_cpu))?;
    for (i, usage) in metrics.cpu_usage.iter().enumerate() {
        let bar = create_progress_bar(*usage, 20);
        term.write_line(&format!("  Core {}: {} {:.1}%", i, bar, usage))?;
    }
    term.write_line("")?;
    
    // Memory Usage
    term.write_line(&format!("{}", style("Memory Usage:").bold().cyan()))?;
    let memory_gb = metrics.memory.total as f64 / 1_073_741_824.0;
    let used_gb = metrics.memory.used as f64 / 1_073_741_824.0;
    let memory_bar = create_progress_bar(metrics.memory.usage_percentage, 20);
    term.write_line(&format!("  Total: {:.2} GB", memory_gb))?;
    term.write_line(&format!("  Used:  {:.2} GB", used_gb))?;
    term.write_line(&format!("  Usage: {} {:.1}%", memory_bar, metrics.memory.usage_percentage))?;
    term.write_line("")?;
    
    // Disk Usage
    if !metrics.disk.is_empty() {
        term.write_line(&format!("{}", style("Disk Usage:").bold().cyan()))?;
        for disk in &metrics.disk {
            let disk_gb = disk.total_space as f64 / 1_073_741_824.0;
            let used_gb = disk.used_space as f64 / 1_073_741_824.0;
            let disk_bar = create_progress_bar(disk.usage_percentage, 20);
            term.write_line(&format!("  {}: {} {:.1}% ({:.2}/{:.2} GB)", 
                disk.mount_point, disk_bar, disk.usage_percentage, used_gb, disk_gb))?;
        }
        term.write_line("")?;
    }
    
    // Network Interfaces
    if !metrics.network.is_empty() {
        term.write_line(&format!("{}", style("Network Interfaces:").bold().cyan()))?;
        for iface in &metrics.network {
            let rx_mb = iface.bytes_received as f64 / 1_048_576.0;
            let tx_mb = iface.bytes_transmitted as f64 / 1_048_576.0;
            let status = if iface.is_up { style("UP").green() } else { style("DOWN").red() };
            term.write_line(&format!("  {}: {} | RX: {:.2} MB | TX: {:.2} MB", 
                iface.interface_name, status, rx_mb, tx_mb))?;
        }
        term.write_line("")?;
    }
    
    // GPU (if available)
    if let Some(gpu) = &metrics.gpu {
        term.write_line(&format!("{}", style("GPU Information:").bold().cyan()))?;
        let gpu_memory_gb = gpu.memory_total as f64 / 1_073_741_824.0;
        let gpu_used_gb = gpu.memory_used as f64 / 1_073_741_824.0;
        let gpu_bar = create_progress_bar(gpu.utilization, 20);
        term.write_line(&format!("  Name: {}", gpu.name))?;
        term.write_line(&format!("  Utilization: {} {:.1}%", gpu_bar, gpu.utilization))?;
        term.write_line(&format!("  Memory: {:.2}/{:.2} GB", gpu_used_gb, gpu_memory_gb))?;
        if let Some(temp) = gpu.temperature {
            term.write_line(&format!("  Temperature: {:.1}°C", temp))?;
        }
        term.write_line("")?;
    }
    
    // Collection metadata
    term.write_line(&format!("{}", style("Collection Info:").bold().cyan()))?;
    term.write_line(&format!("  Collection time: {} ms", metrics.metadata.collection_time_ms))?;
    term.write_line(&format!("  Metrics collected: {}", metrics.metadata.metrics_count))?;
    term.write_line(&format!("  Library version: {}", metrics.metadata.library_version))?;
    
    Ok(())
}

/// Display process metrics in table format
pub fn display_process_table(processes: &[ProcessMetrics]) -> Result<(), SoulCollectorError> {
    use console::{style, Term};
    
    let term = Term::stdout();
    
    if processes.is_empty() {
        return Ok(());
    }
    
    term.write_line(&format!("{}", style("=== PROCESS METRICS ===").bold().green()))?;
    term.write_line("")?;
    
    // Header
    term.write_line(&format!("{:<8} {:<20} {:<8} {:<12} {:<10}", 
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
        
        term.write_line(&format!("{:<8} {:<20} {:<8.1} {:<12.1} {}", 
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

/// Display metrics with color coding
pub fn display_metrics_colored(metrics: &SystemMetrics) -> Result<(), SoulCollectorError> {
    // Implementation will be added in task 4.3
    Ok(())
}

/// Create progress bar for resource usage
pub fn create_progress_bar(usage: f32, max_width: usize) -> String {
    let filled_width = ((usage / 100.0) * max_width as f32) as usize;
    let filled_width = filled_width.min(max_width);
    let empty_width = max_width - filled_width;
    
    let color = if usage < 60.0 {
        console::Color::Green
    } else if usage < 80.0 {
        console::Color::Yellow
    } else {
        console::Color::Red
    };
    
    format!("[{}{}]", 
        console::style("█".repeat(filled_width)).fg(color),
        " ".repeat(empty_width)
    )
}