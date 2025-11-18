pub mod cpu;
pub mod disk;
pub mod gpu;
pub mod memory;
pub mod network;
pub mod system_info;

use serde::{Deserialize, Serialize};

#[cfg(not(target_arch = "wasm32"))]
use std::time::{SystemTime, UNIX_EPOCH};

#[cfg(target_arch = "wasm32")]
use js_sys::Date;

// Re-export the metrics structs
pub use disk::DiskMetrics;
pub use gpu::GpuMetrics;
pub use memory::MemoryMetrics;
pub use network::NetworkMetrics;
pub use system_info::SystemInfo;

/// Main system metrics structure containing all collected data
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemMetrics {
    pub timestamp: u64,
    pub metadata: MetricsMetadata,
    pub cpu_usage: Vec<f64>,
    pub memory: memory::MemoryMetrics,
    pub disk: Vec<disk::DiskMetrics>,
    pub network: Vec<network::NetworkMetrics>,
    pub gpu: Option<gpu::GpuMetrics>,
    pub system_info: system_info::SystemInfo,
    #[cfg(not(target_arch = "wasm32"))]
    pub processes: Option<Vec<crate::process::ProcessMetrics>>,
}

/// Metadata about the metrics collection process
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MetricsMetadata {
    pub collection_time_ms: f64,
    pub metrics_count: usize,
    pub library_version: String,
    pub platform: String,
    pub collection_interval_ms: Option<u32>,
    pub server_version: Option<String>,
    pub data_freshness_ms: Option<u64>,
}

impl SystemMetrics {
    /// Collect all system metrics
    pub fn collect() -> Result<Self, crate::SoulCollectorError> {
        #[cfg(not(target_arch = "wasm32"))]
        let start_time = std::time::Instant::now();

        #[cfg(target_arch = "wasm32")]
        let start_time = Date::now();

        let timestamp = get_current_timestamp()?;

        let cpu_usage = cpu::collect_cpu_usage()?;
        let memory = memory::collect_memory_metrics()?;
        let disk = disk::collect_disk_metrics()?;
        let network = network::collect_network_metrics()?;
        let gpu = gpu::collect_gpu_metrics().ok();
        let system_info = system_info::collect_system_info()?;

        #[cfg(not(target_arch = "wasm32"))]
        let collection_time = start_time.elapsed().as_millis() as f64;

        #[cfg(target_arch = "wasm32")]
        let collection_time = Date::now() - start_time;

        let metrics_count = 1 + disk.len() + network.len() + if gpu.is_some() { 1 } else { 0 };

        let metadata = MetricsMetadata {
            collection_time_ms: collection_time,
            metrics_count,
            library_version: env!("CARGO_PKG_VERSION").to_string(),
            platform: std::env::consts::OS.to_string(),
            collection_interval_ms: None,
            server_version: None,
            data_freshness_ms: None,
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
            #[cfg(not(target_arch = "wasm32"))]
            processes: None, // Processes are collected separately for performance reasons
        })
    }

    /// Validate that all metrics are within reasonable ranges
    pub fn validate(&self) -> Result<(), crate::SoulCollectorError> {
        // Validate CPU usage percentages
        for (i, &usage) in self.cpu_usage.iter().enumerate() {
            if !(0.0..=100.0).contains(&usage) {
                return Err(crate::SoulCollectorError::SystemMetricsError(format!(
                    "Invalid CPU usage for core {}: {}%",
                    i, usage
                )));
            }
        }

        // Validate memory metrics
        if self.memory.total == 0 {
            return Err(crate::SoulCollectorError::SystemMetricsError(
                "Total memory cannot be zero".to_string(),
            ));
        }

        if self.memory.used > self.memory.total {
            return Err(crate::SoulCollectorError::SystemMetricsError(
                "Used memory cannot exceed total memory".to_string(),
            ));
        }

        // Validate disk metrics
        for disk in &self.disk {
            if disk.total_space > 0 && disk.used_space > disk.total_space {
                return Err(crate::SoulCollectorError::SystemMetricsError(format!(
                    "Used disk space exceeds total for {}",
                    disk.name
                )));
            }
        }

        // Validate timestamp is reasonable (not in the future by more than 1 minute)
        let now = get_current_timestamp()?;

        if self.timestamp > now + 60_000 {
            return Err(crate::SoulCollectorError::SystemMetricsError(
                "Timestamp is too far in the future".to_string(),
            ));
        }

        Ok(())
    }
}

/// Collect all system metrics - convenience function
pub fn collect_system_metrics() -> Result<SystemMetrics, crate::SoulCollectorError> {
    SystemMetrics::collect()
}

/// Collect all system metrics including process data (native only)
#[cfg(not(target_arch = "wasm32"))]
pub fn collect_system_metrics_with_processes() -> Result<SystemMetrics, crate::SoulCollectorError> {
    let mut metrics = SystemMetrics::collect()?;

    // Collect top resource-consuming processes
    match crate::process::collect_top_resource_processes() {
        Ok(processes) => {
            metrics.processes = Some(processes);
        }
        Err(e) => {
            // Log error but don't fail the entire collection
            eprintln!("Warning: Failed to collect process metrics: {}", e);
            metrics.processes = Some(Vec::new());
        }
    }

    Ok(metrics)
}

/// Create test metrics for testing purposes
/// Available in both unit tests and integration tests
#[cfg(test)]
pub fn create_test_metrics() -> SystemMetrics {
    let timestamp = get_current_timestamp().unwrap_or(0);

    SystemMetrics {
        timestamp,
        metadata: MetricsMetadata {
            collection_time_ms: 10.0,
            metrics_count: 5,
            library_version: "0.1.0".to_string(),
            platform: "test".to_string(),
            collection_interval_ms: None,
            server_version: None,
            data_freshness_ms: None,
        },
        cpu_usage: vec![25.0, 30.0, 20.0, 35.0],
        memory: MemoryMetrics {
            total: 8 * 1024 * 1024 * 1024,      // 8GB
            used: 4 * 1024 * 1024 * 1024,       // 4GB
            available: 4 * 1024 * 1024 * 1024,  // 4GB
            free: 4 * 1024 * 1024 * 1024,       // 4GB
            swap_total: 2 * 1024 * 1024 * 1024, // 2GB
            swap_used: 0,
            swap_free: 2 * 1024 * 1024 * 1024, // 2GB
            usage_percentage: 50.0,
        },
        disk: vec![DiskMetrics {
            name: "/dev/sda1".to_string(),
            mount_point: "/".to_string(),
            total_space: 100 * 1024 * 1024 * 1024,    // 100GB
            available_space: 50 * 1024 * 1024 * 1024, // 50GB
            used_space: 50 * 1024 * 1024 * 1024,      // 50GB
            file_system: "ext4".to_string(),
            read_bytes: 0,
            write_bytes: 0,
            usage_percentage: 50.0,
            is_removable: false,
        }],
        network: vec![NetworkMetrics {
            interface_name: "eth0".to_string(),
            bytes_received: 1024 * 1024,     // 1MB
            bytes_transmitted: 512 * 1024,   // 512KB
            bytes_received_per_sec: 10240,   // 10KB/s
            bytes_transmitted_per_sec: 5120, // 5KB/s
            packets_received: 1000,
            packets_transmitted: 800,
            errors_received: 0,
            errors_transmitted: 0,
            is_up: true,
            speed_bps: Some(1_000_000_000), // 1Gbps
        }],
        gpu: None,
        #[cfg(not(target_arch = "wasm32"))]
        processes: None,
        system_info: SystemInfo {
            os_name: "Test OS".to_string(),
            os_version: "1.0".to_string(),
            kernel_version: "1.0.0".to_string(),
            hostname: "test-host".to_string(),
            uptime: 3600, // 1 hour
            boot_time: timestamp - 3600,
            cpu_count: 4,
            cpu_arch: "x86_64".to_string(),
            process_count: 100,
            load_average: Some([1.0, 1.5, 2.0]),
            temperature: Some(45.0),
            battery_level: None,
        },
    }
}

/// Serialize metrics to JSON string
pub fn serialize_metrics_to_json(
    metrics: &SystemMetrics,
) -> Result<String, crate::SoulCollectorError> {
    serde_json::to_string_pretty(metrics)
        .map_err(|e| crate::SoulCollectorError::SerializationError(e.to_string()))
}

/// Deserialize metrics from JSON string
pub fn deserialize_metrics_from_json(
    json: &str,
) -> Result<SystemMetrics, crate::SoulCollectorError> {
    serde_json::from_str(json)
        .map_err(|e| crate::SoulCollectorError::SerializationError(e.to_string()))
}

/// Get current timestamp in milliseconds - cross-platform implementation
#[cfg(not(target_arch = "wasm32"))]
fn get_current_timestamp() -> Result<u64, crate::SoulCollectorError> {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| crate::SoulCollectorError::SystemMetricsError(e.to_string()))
        .map(|d| d.as_millis() as u64)
}

/// Get current timestamp in milliseconds - WASM implementation using browser APIs
#[cfg(target_arch = "wasm32")]
fn get_current_timestamp() -> Result<u64, crate::SoulCollectorError> {
    Ok(Date::now() as u64)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_system_metrics_collection() {
        let metrics = SystemMetrics::collect();
        assert!(
            metrics.is_ok(),
            "Failed to collect system metrics: {:?}",
            metrics.err()
        );

        let metrics = metrics.unwrap();

        // Basic structure validation
        assert!(metrics.timestamp > 0, "Timestamp should be positive");
        assert!(
            !metrics.cpu_usage.is_empty(),
            "Should have at least one CPU core"
        );
        assert!(metrics.memory.total > 0, "Total memory should be positive");
        assert!(
            metrics.metadata.collection_time_ms >= 0.0,
            "Collection time should be non-negative"
        );
        assert!(
            !metrics.metadata.library_version.is_empty(),
            "Library version should not be empty"
        );
        assert!(
            !metrics.metadata.platform.is_empty(),
            "Platform should not be empty"
        );
    }

    #[test]
    fn test_system_metrics_validation() {
        let metrics = SystemMetrics::collect().unwrap();
        let validation_result = metrics.validate();
        assert!(
            validation_result.is_ok(),
            "Metrics validation failed: {:?}",
            validation_result.err()
        );
    }

    #[test]
    fn test_invalid_cpu_usage_validation() {
        let mut metrics = SystemMetrics::collect().unwrap();
        metrics.cpu_usage[0] = 150.0; // Invalid percentage

        let validation_result = metrics.validate();
        assert!(
            validation_result.is_err(),
            "Should fail validation with invalid CPU usage"
        );
    }

    #[test]
    fn test_invalid_memory_validation() {
        let mut metrics = SystemMetrics::collect().unwrap();
        metrics.memory.used = metrics.memory.total + 1; // Used > total

        let validation_result = metrics.validate();
        assert!(
            validation_result.is_err(),
            "Should fail validation with invalid memory usage"
        );
    }

    #[test]
    fn test_metrics_serialization() {
        let metrics = SystemMetrics::collect().unwrap();

        // Test JSON serialization
        let json = serde_json::to_string(&metrics);
        assert!(json.is_ok(), "Failed to serialize metrics to JSON");

        // Test deserialization
        let json_str = json.unwrap();
        let deserialized: Result<SystemMetrics, _> = serde_json::from_str(&json_str);
        assert!(
            deserialized.is_ok(),
            "Failed to deserialize metrics from JSON"
        );

        let deserialized_metrics = deserialized.unwrap();
        assert_eq!(metrics.timestamp, deserialized_metrics.timestamp);
        assert_eq!(
            metrics.cpu_usage.len(),
            deserialized_metrics.cpu_usage.len()
        );
    }

    #[test]
    fn test_metrics_metadata() {
        let metrics = SystemMetrics::collect().unwrap();

        assert!(
            metrics.metadata.collection_time_ms > 0.0,
            "Collection time should be positive"
        );
        assert!(
            metrics.metadata.metrics_count > 0,
            "Should have collected some metrics"
        );
        assert_eq!(metrics.metadata.library_version, env!("CARGO_PKG_VERSION"));
        assert_eq!(metrics.metadata.platform, std::env::consts::OS);
    }

    #[test]
    fn test_cpu_usage_range() {
        let metrics = SystemMetrics::collect().unwrap();

        for (i, &usage) in metrics.cpu_usage.iter().enumerate() {
            assert!(
                (0.0..=100.0).contains(&usage),
                "CPU usage for core {} is out of range: {}%",
                i,
                usage
            );
        }
    }

    #[test]
    fn test_memory_consistency() {
        let metrics = SystemMetrics::collect().unwrap();

        assert!(metrics.memory.total > 0, "Total memory should be positive");
        assert!(
            metrics.memory.used <= metrics.memory.total,
            "Used memory should not exceed total"
        );
        assert!(
            metrics.memory.available <= metrics.memory.total,
            "Available memory should not exceed total"
        );
        assert!(
            metrics.memory.usage_percentage >= 0.0 && metrics.memory.usage_percentage <= 100.0,
            "Memory usage percentage should be between 0 and 100"
        );
    }

    #[test]
    fn test_disk_metrics_consistency() {
        let metrics = SystemMetrics::collect().unwrap();

        for disk in &metrics.disk {
            if disk.total_space > 0 {
                assert!(
                    disk.used_space <= disk.total_space,
                    "Used space should not exceed total for disk {}",
                    disk.name
                );
                assert!(
                    disk.available_space <= disk.total_space,
                    "Available space should not exceed total for disk {}",
                    disk.name
                );
                assert!(
                    disk.usage_percentage >= 0.0 && disk.usage_percentage <= 100.0,
                    "Disk usage percentage should be between 0 and 100 for disk {}",
                    disk.name
                );
            }
        }
    }

    #[test]
    fn test_network_metrics_structure() {
        let metrics = SystemMetrics::collect().unwrap();

        for network in &metrics.network {
            assert!(
                !network.interface_name.is_empty(),
                "Network interface name should not be empty"
            );
            // Network counters are u64 and inherently non-negative
        }
    }

    #[test]
    fn test_system_info_completeness() {
        let metrics = SystemMetrics::collect().unwrap();

        assert!(
            !metrics.system_info.os_name.is_empty(),
            "OS name should not be empty"
        );
        assert!(
            !metrics.system_info.hostname.is_empty(),
            "Hostname should not be empty"
        );
        assert!(
            metrics.system_info.cpu_count > 0,
            "CPU count should be positive"
        );
        assert!(
            !metrics.system_info.cpu_arch.is_empty(),
            "CPU architecture should not be empty"
        );
        // Uptime is u64 and inherently non-negative
    }
}
