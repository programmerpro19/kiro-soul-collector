//! System Metrics Collection Module
//! 
//! This module provides comprehensive system metrics collection including
//! CPU, memory, disk, network, GPU, and system information.

use serde::{Deserialize, Serialize};
use crate::SoulCollectorError;

pub mod cpu;
pub mod memory;
pub mod disk;
pub mod network;
pub mod gpu;
pub mod system_info;

/// Complete system metrics snapshot
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemMetrics {
    pub timestamp: u64,
    pub cpu_usage: Vec<f32>,
    pub memory: MemoryMetrics,
    pub disk: Vec<DiskMetrics>,
    pub network: Vec<NetworkMetrics>,
    pub gpu: Option<GpuMetrics>,
    pub system_info: SystemInfo,
}

/// Memory usage information
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryMetrics {
    pub total: u64,
    pub used: u64,
    pub available: u64,
    pub swap_total: u64,
    pub swap_used: u64,
}

/// Disk usage and I/O statistics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskMetrics {
    pub name: String,
    pub mount_point: String,
    pub total_space: u64,
    pub available_space: u64,
    pub file_system: String,
    pub read_bytes: u64,
    pub write_bytes: u64,
}

/// Network interface statistics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkMetrics {
    pub interface_name: String,
    pub bytes_received: u64,
    pub bytes_transmitted: u64,
    pub packets_received: u64,
    pub packets_transmitted: u64,
}

/// GPU usage and memory information
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuMetrics {
    pub name: String,
    pub memory_used: u64,
    pub memory_total: u64,
    pub utilization: f32,
}

/// System information
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemInfo {
    pub os_name: String,
    pub os_version: String,
    pub kernel_version: String,
    pub hostname: String,
    pub uptime: u64,
    pub boot_time: u64,
}

/// Collect all system metrics
pub fn collect_system_metrics() -> Result<SystemMetrics, SoulCollectorError> {
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    
    // Placeholder implementation - will be completed in later tasks
    Ok(SystemMetrics {
        timestamp,
        cpu_usage: vec![],
        memory: MemoryMetrics {
            total: 0,
            used: 0,
            available: 0,
            swap_total: 0,
            swap_used: 0,
        },
        disk: vec![],
        network: vec![],
        gpu: None,
        system_info: SystemInfo {
            os_name: "Unknown".to_string(),
            os_version: "Unknown".to_string(),
            kernel_version: "Unknown".to_string(),
            hostname: "Unknown".to_string(),
            uptime: 0,
            boot_time: 0,
        },
    })
}