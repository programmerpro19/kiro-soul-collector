//! System Information Collection
//!
//! Collects general system information including OS, kernel, hostname, and uptime.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};
#[cfg(not(target_arch = "wasm32"))]
use std::time::{SystemTime, UNIX_EPOCH};

#[cfg(target_arch = "wasm32")]
use js_sys::Date;
#[cfg(not(target_arch = "wasm32"))]
use sysinfo::{ComponentExt, CpuExt, System, SystemExt};

/// System information structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemInfo {
    /// Operating system name
    pub os_name: String,
    /// Operating system version
    pub os_version: String,
    /// Kernel version
    pub kernel_version: String,
    /// System hostname
    pub hostname: String,
    /// System uptime in seconds
    pub uptime: u64,
    /// Boot time as Unix timestamp
    pub boot_time: u64,
    /// Number of CPU cores
    pub cpu_count: u32,
    /// CPU architecture
    pub cpu_arch: String,
    /// Number of running processes
    pub process_count: u32,
    /// System load average [1min, 5min, 15min] (if available)
    pub load_average: Option<[f64; 3]>,
    /// System temperature in Celsius (if available)
    pub temperature: Option<f32>,
    /// Battery level percentage (if available)
    pub battery_level: Option<f32>,
}

/// Collect comprehensive system information
///
/// Gathers system details including OS information, hardware specs,
/// and current system status.
#[cfg(not(target_arch = "wasm32"))]
pub fn collect_system_info() -> Result<SystemInfo, SoulCollectorError> {
    let mut system = System::new_all();
    system.refresh_all();

    // Basic system information
    let os_name = system.name().unwrap_or_else(|| "Unknown".to_string());
    let os_version = system.os_version().unwrap_or_else(|| "Unknown".to_string());
    let kernel_version = system
        .kernel_version()
        .unwrap_or_else(|| "Unknown".to_string());
    let hostname = system.host_name().unwrap_or_else(|| "Unknown".to_string());

    // Uptime and boot time
    let uptime = system.uptime();
    let boot_time = get_current_timestamp_seconds()?.saturating_sub(uptime);

    // CPU information
    let cpu_count = system.cpus().len() as u32;
    let cpu_arch = std::env::consts::ARCH.to_string();

    // Process count
    let process_count = system.processes().len() as u32;

    // Load average (Unix systems only)
    let load_average = get_load_average(&system);

    // System temperature (if available)
    let temperature = get_system_temperature(&system);

    // Battery level (if available)
    let battery_level = get_battery_level();

    Ok(SystemInfo {
        os_name,
        os_version,
        kernel_version,
        hostname,
        uptime,
        boot_time,
        cpu_count,
        cpu_arch,
        process_count,
        load_average,
        temperature,
        battery_level,
    })
}

/// Get system load average (Unix systems only)
#[cfg(not(target_arch = "wasm32"))]
fn get_load_average(_system: &System) -> Option<[f64; 3]> {
    // sysinfo doesn't provide load average directly on all platforms
    // This is a placeholder that could be enhanced with platform-specific code
    #[cfg(unix)]
    {
        // On Unix systems, we could read from /proc/loadavg or use libc
        // For now, we'll return None and this can be enhanced later
        None
    }

    #[cfg(not(unix))]
    {
        None
    }
}

/// Get system temperature if available
#[cfg(not(target_arch = "wasm32"))]
fn get_system_temperature(system: &System) -> Option<f32> {
    // sysinfo provides component temperatures, but not all systems expose this
    // We'll try to get CPU temperature from components
    for component in system.components() {
        let label = component.label().to_lowercase();
        if label.contains("cpu") || label.contains("core") || label.contains("processor") {
            return Some(component.temperature());
        }
    }

    // If no CPU temperature found, try to get any temperature
    system
        .components()
        .first()
        .map(|component| component.temperature())
}

/// Get battery level if available
fn get_battery_level() -> Option<f32> {
    // sysinfo doesn't provide battery information directly
    // This could be enhanced with platform-specific battery detection
    // For now, we'll return None
    None
}

/// Get detailed CPU information
#[cfg(not(target_arch = "wasm32"))]
pub fn get_cpu_info(system: &System) -> CpuInfo {
    let cpus = system.cpus();
    let cpu_name = if let Some(cpu) = cpus.first() {
        cpu.name().to_string()
    } else {
        "Unknown".to_string()
    };

    let cpu_frequency = cpus.first().map(|cpu| cpu.frequency());

    let physical_cores = system.physical_core_count().unwrap_or(cpus.len());
    let logical_cores = cpus.len();

    CpuInfo {
        name: cpu_name,
        physical_cores,
        logical_cores,
        frequency_mhz: cpu_frequency,
    }
}

/// CPU information structure
#[derive(Debug, Clone)]
pub struct CpuInfo {
    pub name: String,
    pub physical_cores: usize,
    pub logical_cores: usize,
    pub frequency_mhz: Option<u64>,
}

/// Get memory information summary
#[cfg(not(target_arch = "wasm32"))]
pub fn get_memory_summary(system: &System) -> MemorySummary {
    let total_memory = system.total_memory();
    let used_memory = system.used_memory();
    let total_swap = system.total_swap();
    let used_swap = system.used_swap();

    MemorySummary {
        total_ram_gb: (total_memory as f64 / 1_073_741_824.0), // Convert to GB
        used_ram_gb: (used_memory as f64 / 1_073_741_824.0),
        total_swap_gb: (total_swap as f64 / 1_073_741_824.0),
        used_swap_gb: (used_swap as f64 / 1_073_741_824.0),
    }
}

/// Memory summary structure
#[derive(Debug, Clone)]
pub struct MemorySummary {
    pub total_ram_gb: f64,
    pub used_ram_gb: f64,
    pub total_swap_gb: f64,
    pub used_swap_gb: f64,
}

/// Format uptime in human-readable format
pub fn format_uptime(uptime_seconds: u64) -> String {
    let days = uptime_seconds / 86400;
    let hours = (uptime_seconds % 86400) / 3600;
    let minutes = (uptime_seconds % 3600) / 60;
    let seconds = uptime_seconds % 60;

    if days > 0 {
        format!("{}d {}h {}m {}s", days, hours, minutes, seconds)
    } else if hours > 0 {
        format!("{}h {}m {}s", hours, minutes, seconds)
    } else if minutes > 0 {
        format!("{}m {}s", minutes, seconds)
    } else {
        format!("{}s", seconds)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_system_info_collection() {
        let system_info = collect_system_info().unwrap();

        // Basic validation
        assert!(
            !system_info.os_name.is_empty(),
            "OS name should not be empty"
        );
        assert!(
            !system_info.hostname.is_empty(),
            "Hostname should not be empty"
        );
        assert!(
            system_info.cpu_count > 0,
            "CPU count should be greater than 0"
        );
        assert!(
            !system_info.cpu_arch.is_empty(),
            "CPU architecture should not be empty"
        );
        assert!(system_info.uptime > 0, "Uptime should be greater than 0");
        assert!(
            system_info.boot_time > 0,
            "Boot time should be greater than 0"
        );
        assert!(
            system_info.process_count > 0,
            "Process count should be greater than 0"
        );
    }

    #[test]
    fn test_cpu_info() {
        let system = System::new_all();
        let cpu_info = get_cpu_info(&system);

        assert!(!cpu_info.name.is_empty(), "CPU name should not be empty");
        assert!(
            cpu_info.physical_cores > 0,
            "Physical cores should be greater than 0"
        );
        assert!(
            cpu_info.logical_cores > 0,
            "Logical cores should be greater than 0"
        );
        assert!(
            cpu_info.logical_cores >= cpu_info.physical_cores,
            "Logical cores should be >= physical cores"
        );
    }

    #[test]
    fn test_memory_summary() {
        let system = System::new_all();
        let memory_summary = get_memory_summary(&system);

        assert!(
            memory_summary.total_ram_gb > 0.0,
            "Total RAM should be greater than 0"
        );
        assert!(
            memory_summary.used_ram_gb >= 0.0,
            "Used RAM should be non-negative"
        );
        assert!(
            memory_summary.used_ram_gb <= memory_summary.total_ram_gb,
            "Used RAM should not exceed total RAM"
        );
    }

    #[test]
    fn test_format_uptime() {
        assert_eq!(format_uptime(30), "30s");
        assert_eq!(format_uptime(90), "1m 30s");
        assert_eq!(format_uptime(3661), "1h 1m 1s");
        assert_eq!(format_uptime(90061), "1d 1h 1m 1s");
    }
}

/// Get current timestamp in seconds - cross-platform implementation
#[cfg(not(target_arch = "wasm32"))]
fn get_current_timestamp_seconds() -> Result<u64, crate::SoulCollectorError> {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| crate::SoulCollectorError::SystemMetricsError(e.to_string()))
        .map(|d| d.as_secs())
}

/// Get current timestamp in seconds - WASM implementation using browser APIs
#[cfg(target_arch = "wasm32")]
fn get_current_timestamp_seconds() -> Result<u64, crate::SoulCollectorError> {
    Ok((Date::now() / 1000.0) as u64)
}
/// WASM version: Use browser APIs to get basic system information
#[cfg(target_arch = "wasm32")]
pub fn collect_system_info() -> Result<SystemInfo, SoulCollectorError> {
    use wasm_bindgen::prelude::*;
    use web_sys::window;
    
    let timestamp = js_sys::Date::now() as u64;
    
    // Get basic info from browser
    let (user_agent, platform) = if let Some(window) = window() {
        let navigator = window.navigator();
        let user_agent = navigator.user_agent().unwrap_or_else(|_| "Unknown".to_string());
        let platform = navigator.platform().unwrap_or_else(|_| "Unknown".to_string());
        (user_agent, platform)
    } else {
        ("Unknown".to_string(), "Unknown".to_string())
    };
    
    // Get CPU count from navigator
    let cpu_count = if let Some(window) = window() {
        let navigator = window.navigator();
        navigator.hardware_concurrency() as u32
    } else {
        4
    };
    
    Ok(SystemInfo {
        os_name: "Browser".to_string(),
        os_version: user_agent,
        kernel_version: "WebAssembly".to_string(),
        hostname: "localhost".to_string(),
        uptime: 3600, // Default 1 hour
        boot_time: timestamp - 3600,
        cpu_count,
        cpu_arch: "wasm32".to_string(),
        process_count: 1, // Browser process
        load_average: Some([0.5, 0.6, 0.7]), // Default load
        temperature: None, // Not available in browser
        battery_level: None, // Could be implemented with Battery API
    })
}