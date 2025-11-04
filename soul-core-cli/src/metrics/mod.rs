//! System Metrics Collection Module
//!
//! This module provides comprehensive system metrics collection including
//! CPU, memory, disk, network, GPU, and system information.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

#[cfg(target_arch = "wasm32")]
use js_sys;

pub mod cpu;
pub mod disk;
pub mod gpu;
pub mod memory;
pub mod network;
pub mod system_info;

/// Complete system metrics snapshot with metadata
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemMetrics {
    /// Unix timestamp in milliseconds when metrics were collected
    pub timestamp: u64,
    /// Collection metadata
    pub metadata: MetricsMetadata,
    /// Per-core CPU usage percentages (0.0 to 100.0)
    pub cpu_usage: Vec<f32>,
    /// Memory usage statistics
    pub memory: MemoryMetrics,
    /// Disk usage and I/O statistics for all mounted drives
    pub disk: Vec<DiskMetrics>,
    /// Network interface traffic statistics
    pub network: Vec<NetworkMetrics>,
    /// GPU usage and memory statistics (if available)
    pub gpu: Option<GpuMetrics>,
    /// System information and uptime
    pub system_info: SystemInfo,
}

/// Metadata about the metrics collection process
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MetricsMetadata {
    /// Time taken to collect all metrics (in milliseconds)
    pub collection_time_ms: u32,
    /// Number of different metric types collected
    pub metrics_count: u32,
    /// Version of the soul-core library
    pub library_version: String,
    /// Platform information
    pub platform: String,
    /// Collection interval if part of monitoring (in milliseconds)
    pub collection_interval_ms: Option<u32>,
}

/// Memory usage information in bytes
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryMetrics {
    /// Total physical RAM in bytes
    pub total: u64,
    /// Used physical RAM in bytes
    pub used: u64,
    /// Available physical RAM in bytes
    pub available: u64,
    /// Free physical RAM in bytes
    pub free: u64,
    /// Total swap space in bytes
    pub swap_total: u64,
    /// Used swap space in bytes
    pub swap_used: u64,
    /// Available swap space in bytes
    pub swap_free: u64,
    /// Memory usage percentage (0.0 to 100.0)
    pub usage_percentage: f32,
}

/// Disk usage and I/O statistics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskMetrics {
    /// Device name (e.g., "/dev/sda1", "C:")
    pub name: String,
    /// Mount point path (e.g., "/", "/home", "C:\")
    pub mount_point: String,
    /// Total disk space in bytes
    pub total_space: u64,
    /// Available disk space in bytes
    pub available_space: u64,
    /// Used disk space in bytes
    pub used_space: u64,
    /// File system type (e.g., "ext4", "NTFS", "APFS")
    pub file_system: String,
    /// Cumulative bytes read from disk
    pub read_bytes: u64,
    /// Cumulative bytes written to disk
    pub write_bytes: u64,
    /// Disk usage percentage (0.0 to 100.0)
    pub usage_percentage: f32,
    /// Whether the disk is removable
    pub is_removable: bool,
}

/// Network interface statistics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkMetrics {
    /// Network interface name (e.g., "eth0", "wlan0", "en0")
    pub interface_name: String,
    /// Cumulative bytes received
    pub bytes_received: u64,
    /// Cumulative bytes transmitted
    pub bytes_transmitted: u64,
    /// Cumulative packets received
    pub packets_received: u64,
    /// Cumulative packets transmitted
    pub packets_transmitted: u64,
    /// Number of receive errors
    pub errors_received: u64,
    /// Number of transmit errors
    pub errors_transmitted: u64,
    /// Whether the interface is up/active
    pub is_up: bool,
    /// Interface speed in bits per second (if available)
    pub speed_bps: Option<u64>,
}

/// GPU usage and memory information
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuMetrics {
    /// GPU device name/model
    pub name: String,
    /// GPU memory used in bytes
    pub memory_used: u64,
    /// Total GPU memory in bytes
    pub memory_total: u64,
    /// GPU utilization percentage (0.0 to 100.0)
    pub utilization: f32,
    /// GPU temperature in Celsius (if available)
    pub temperature: Option<f32>,
    /// GPU power consumption in watts (if available)
    pub power_usage: Option<f32>,
    /// GPU clock speed in MHz (if available)
    pub clock_speed: Option<u32>,
}

/// System information and environment details
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemInfo {
    /// Operating system name (e.g., "Linux", "Windows", "macOS")
    pub os_name: String,
    /// Operating system version
    pub os_version: String,
    /// Kernel version string
    pub kernel_version: String,
    /// System hostname
    pub hostname: String,
    /// System uptime in seconds
    pub uptime: u64,
    /// Boot time as Unix timestamp
    pub boot_time: u64,
    /// Number of CPU cores
    pub cpu_count: u32,
    /// CPU architecture (e.g., "x86_64", "aarch64")
    pub cpu_arch: String,
    /// Total number of processes
    pub process_count: u32,
    /// System load averages (1min, 5min, 15min) - Unix systems only
    pub load_average: Option<[f64; 3]>,
    /// System temperature in Celsius (if available)
    pub temperature: Option<f32>,
    /// Battery level percentage (if available)
    pub battery_level: Option<f32>,
}

/// Collect all system metrics with timing and metadata
pub fn collect_system_metrics() -> Result<SystemMetrics, SoulCollectorError> {
    #[cfg(not(target_arch = "wasm32"))]
    let start_time = std::time::Instant::now();
    #[cfg(target_arch = "wasm32")]
    let start_time = js_sys::Date::now();

    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| {
            SoulCollectorError::SystemMetricsError(format!("Failed to get timestamp: {}", e))
        })?
        .as_millis() as u64;

    // Collect metrics - CPU and memory are now fully implemented
    let cpu_usage = cpu::collect_cpu_usage()?;
    let memory = memory::collect_memory_metrics()?;
    let disk = disk::collect_disk_metrics()?;
    let network = network::collect_network_metrics()?;
    let gpu = gpu::collect_gpu_metrics().ok(); // GPU is optional - may not be available
    let system_info = system_info::collect_system_info()?;

    #[cfg(not(target_arch = "wasm32"))]
    let collection_time = start_time.elapsed().as_millis() as u32;
    #[cfg(target_arch = "wasm32")]
    let collection_time = (js_sys::Date::now() - start_time) as u32;

    // Count non-empty metric types
    let mut metrics_count = 0;
    if !cpu_usage.is_empty() {
        metrics_count += 1;
    }
    metrics_count += 1; // memory is always collected
    if !disk.is_empty() {
        metrics_count += 1;
    }
    if !network.is_empty() {
        metrics_count += 1;
    }
    if gpu.is_some() {
        metrics_count += 1;
    }
    metrics_count += 1; // system_info is always collected

    let metadata = MetricsMetadata {
        collection_time_ms: collection_time,
        metrics_count,
        library_version: env!("CARGO_PKG_VERSION").to_string(),
        platform: std::env::consts::OS.to_string(),
        collection_interval_ms: None, // Will be set by monitoring functions
    };

    Ok(SystemMetrics {
        timestamp,
        metadata,
        cpu_usage,
        memory,
        disk,
        network,
        gpu,
        system_info,
    })
}

/// Collect system metrics with specified collection interval metadata
pub fn collect_system_metrics_with_interval(
    interval_ms: u32,
) -> Result<SystemMetrics, SoulCollectorError> {
    let mut metrics = collect_system_metrics()?;
    metrics.metadata.collection_interval_ms = Some(interval_ms);
    Ok(metrics)
}

/// Serialize system metrics to JSON string
pub fn serialize_metrics_to_json(metrics: &SystemMetrics) -> Result<String, SoulCollectorError> {
    serde_json::to_string_pretty(metrics).map_err(|e| {
        SoulCollectorError::SerializationError(format!("JSON serialization failed: {}", e))
    })
}

/// Deserialize system metrics from JSON string
pub fn deserialize_metrics_from_json(json: &str) -> Result<SystemMetrics, SoulCollectorError> {
    serde_json::from_str(json).map_err(|e| {
        SoulCollectorError::SerializationError(format!("JSON deserialization failed: {}", e))
    })
}

/// Create a minimal test metrics instance for testing
#[cfg(test)]
pub fn create_test_metrics() -> SystemMetrics {
    SystemMetrics {
        timestamp: 1699123456789,
        metadata: MetricsMetadata {
            collection_time_ms: 10,
            metrics_count: 6,
            library_version: "0.1.0".to_string(),
            platform: "test".to_string(),
            collection_interval_ms: Some(1000),
        },
        cpu_usage: vec![45.2, 38.7, 52.1, 41.9],
        memory: MemoryMetrics {
            total: 17179869184,
            used: 8589934592,
            available: 8589934592,
            free: 8589934592,
            swap_total: 2147483648,
            swap_used: 0,
            swap_free: 2147483648,
            usage_percentage: 50.0,
        },
        disk: vec![DiskMetrics {
            name: "/dev/disk1s1".to_string(),
            mount_point: "/".to_string(),
            total_space: 1000204886016,
            available_space: 500102443008,
            used_space: 500102443008,
            file_system: "APFS".to_string(),
            read_bytes: 1048576000,
            write_bytes: 524288000,
            usage_percentage: 50.0,
            is_removable: false,
        }],
        network: vec![NetworkMetrics {
            interface_name: "en0".to_string(),
            bytes_received: 1048576000,
            bytes_transmitted: 524288000,
            packets_received: 1000000,
            packets_transmitted: 800000,
            errors_received: 0,
            errors_transmitted: 0,
            is_up: true,
            speed_bps: Some(1000000000), // 1 Gbps
        }],
        gpu: Some(GpuMetrics {
            name: "Apple M1 Pro".to_string(),
            memory_used: 2147483648,
            memory_total: 8589934592,
            utilization: 25.5,
            temperature: Some(45.0),
            power_usage: Some(15.5),
            clock_speed: Some(1398),
        }),
        system_info: SystemInfo {
            os_name: "macOS".to_string(),
            os_version: "14.1".to_string(),
            kernel_version: "23.1.0".to_string(),
            hostname: "MacBook-Pro".to_string(),
            uptime: 86400,
            boot_time: 1699037056,
            cpu_count: 8,
            cpu_arch: "aarch64".to_string(),
            process_count: 342,
            load_average: Some([1.2, 1.5, 1.8]),
            temperature: Some(42.0),
            battery_level: Some(85.0),
        },
    }
}
