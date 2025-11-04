//! Disk Metrics Collection
//!
//! Collects disk usage and I/O statistics for all mounted drives.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

#[cfg(not(target_arch = "wasm32"))]
use crate::utils::percentage;

#[cfg(not(target_arch = "wasm32"))]
use sysinfo::{DiskExt, System, SystemExt};

/// Disk usage metrics structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskMetrics {
    /// Disk name or device identifier
    pub name: String,
    /// Mount point path
    pub mount_point: String,
    /// Total disk space in bytes
    pub total_space: u64,
    /// Available disk space in bytes
    pub available_space: u64,
    /// Used disk space in bytes
    pub used_space: u64,
    /// File system type
    pub file_system: String,
    /// Bytes read from disk (I/O statistics)
    pub read_bytes: u64,
    /// Bytes written to disk (I/O statistics)
    pub write_bytes: u64,
    /// Disk usage percentage (0.0 to 100.0)
    pub usage_percentage: f32,
    /// Whether this is a removable disk
    pub is_removable: bool,
}

/// Collect disk usage and I/O statistics for all mounted drives
///
/// This function gathers comprehensive disk information including usage statistics
/// and I/O metrics for all mounted storage devices.
#[cfg(not(target_arch = "wasm32"))]
pub fn collect_disk_metrics() -> Result<Vec<DiskMetrics>, SoulCollectorError> {
    let mut system = System::new();
    system.refresh_disks();
    system.refresh_disks_list();

    let mut disk_metrics = Vec::new();

    for disk in system.disks() {
        let name = disk.name().to_string_lossy().to_string();
        let mount_point = disk.mount_point().to_string_lossy().to_string();
        let file_system = String::from_utf8_lossy(disk.file_system()).to_string();

        let total_space = disk.total_space();
        let available_space = disk.available_space();
        let used_space = total_space.saturating_sub(available_space);

        // Calculate usage percentage using standardized function
        let usage_percentage = percentage::calculate_percentage_u64(used_space, total_space);

        // Check if disk is removable (basic heuristic based on name/mount point)
        let is_removable = is_removable_disk(&name, &mount_point);

        let disk_metric = DiskMetrics {
            name,
            mount_point,
            total_space,
            available_space,
            used_space,
            file_system,
            read_bytes: 0,  // sysinfo doesn't provide I/O stats on all platforms
            write_bytes: 0, // Will be enhanced in future versions
            usage_percentage,
            is_removable,
        };

        disk_metrics.push(disk_metric);
    }

    // Sort by mount point for consistent ordering
    disk_metrics.sort_by(|a, b| a.mount_point.cmp(&b.mount_point));

    Ok(disk_metrics)
}

/// Determine if a disk is likely removable based on its characteristics
#[cfg(not(target_arch = "wasm32"))]
fn is_removable_disk(name: &str, mount_point: &str) -> bool {
    let name_lower = name.to_lowercase();
    let mount_lower = mount_point.to_lowercase();

    // Common patterns for removable media
    name_lower.contains("usb")
        || name_lower.contains("removable")
        || mount_lower.contains("media")
        || mount_lower.contains("mnt")
        || mount_lower.contains("volumes")
        || mount_lower.starts_with("/media/")
        || mount_lower.starts_with("/mnt/")
        || mount_lower.starts_with("/run/media/")
}

/// Calculate disk space in human-readable format
pub fn format_disk_space(bytes: u64) -> String {
    const UNITS: &[&str] = &["B", "KB", "MB", "GB", "TB", "PB"];
    let mut size = bytes as f64;
    let mut unit_index = 0;

    while size >= 1024.0 && unit_index < UNITS.len() - 1 {
        size /= 1024.0;
        unit_index += 1;
    }

    if unit_index == 0 {
        format!("{} {}", bytes, UNITS[unit_index])
    } else {
        format!("{:.2} {}", size, UNITS[unit_index])
    }
}

/// Determine disk health status based on usage percentage
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum DiskHealthStatus {
    Healthy,  // < 80%
    Warning,  // 80-90%
    Critical, // 90-95%
    Full,     // > 95%
}

pub fn get_disk_health_status(usage_percentage: f32) -> DiskHealthStatus {
    match usage_percentage {
        p if p < 80.0 => DiskHealthStatus::Healthy,
        p if p < 90.0 => DiskHealthStatus::Warning,
        p if p < 95.0 => DiskHealthStatus::Critical,
        _ => DiskHealthStatus::Full,
    }
}

/// Filter disks by type (system vs removable)
pub fn filter_system_disks(disks: &[DiskMetrics]) -> Vec<&DiskMetrics> {
    disks.iter().filter(|disk| !disk.is_removable).collect()
}

pub fn filter_removable_disks(disks: &[DiskMetrics]) -> Vec<&DiskMetrics> {
    disks.iter().filter(|disk| disk.is_removable).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_disk_metrics_collection() {
        let disks = collect_disk_metrics().unwrap();

        // We should have at least one disk (the root filesystem)
        assert!(!disks.is_empty(), "Should have at least one disk");

        for disk in &disks {
            // Basic validation
            assert!(!disk.name.is_empty(), "Disk name should not be empty");
            assert!(
                !disk.mount_point.is_empty(),
                "Mount point should not be empty"
            );
            assert!(disk.total_space > 0, "Total space should be greater than 0");
            assert!(
                disk.available_space <= disk.total_space,
                "Available space should not exceed total"
            );
            assert!(
                disk.used_space <= disk.total_space,
                "Used space should not exceed total"
            );
            assert!(
                disk.usage_percentage >= 0.0 && disk.usage_percentage <= 100.0,
                "Usage percentage should be between 0 and 100"
            );
        }
    }

    #[test]
    fn test_removable_disk_detection() {
        assert!(is_removable_disk("/dev/sdb1", "/media/usb"));
        assert!(is_removable_disk("USB Drive", "/mnt/usb"));
        assert!(!is_removable_disk("/dev/sda1", "/"));
        assert!(!is_removable_disk("/dev/nvme0n1p1", "/home"));
    }

    #[test]
    fn test_format_disk_space() {
        assert_eq!(format_disk_space(0), "0 B");
        assert_eq!(format_disk_space(512), "512 B");
        assert_eq!(format_disk_space(1024), "1.00 KB");
        assert_eq!(format_disk_space(1536), "1.50 KB");
        assert_eq!(format_disk_space(1048576), "1.00 MB");
        assert_eq!(format_disk_space(1073741824), "1.00 GB");
    }

    #[test]
    fn test_disk_health_status() {
        assert_eq!(get_disk_health_status(50.0), DiskHealthStatus::Healthy);
        assert_eq!(get_disk_health_status(85.0), DiskHealthStatus::Warning);
        assert_eq!(get_disk_health_status(92.0), DiskHealthStatus::Critical);
        assert_eq!(get_disk_health_status(98.0), DiskHealthStatus::Full);
    }

    #[test]
    fn test_disk_filtering() {
        let disks = vec![
            DiskMetrics {
                name: "/dev/sda1".to_string(),
                mount_point: "/".to_string(),
                total_space: 1000000000,
                available_space: 500000000,
                used_space: 500000000,
                file_system: "ext4".to_string(),
                read_bytes: 0,
                write_bytes: 0,
                usage_percentage: 50.0,
                is_removable: false,
            },
            DiskMetrics {
                name: "/dev/sdb1".to_string(),
                mount_point: "/media/usb".to_string(),
                total_space: 8000000000,
                available_space: 4000000000,
                used_space: 4000000000,
                file_system: "fat32".to_string(),
                read_bytes: 0,
                write_bytes: 0,
                usage_percentage: 50.0,
                is_removable: true,
            },
        ];

        let system_disks = filter_system_disks(&disks);
        let removable_disks = filter_removable_disks(&disks);

        assert_eq!(system_disks.len(), 1);
        assert_eq!(removable_disks.len(), 1);
        assert_eq!(system_disks[0].mount_point, "/");
        assert_eq!(removable_disks[0].mount_point, "/media/usb");
    }
}

/// WASM version: Return simulated disk metrics for demonstration
#[cfg(target_arch = "wasm32")]
pub fn collect_disk_metrics() -> Result<Vec<DiskMetrics>, SoulCollectorError> {
    use std::collections::hash_map::DefaultHasher;
    use std::hash::{Hash, Hasher};
    
    // Generate pseudo-random but consistent values based on current time
    let now = js_sys::Date::now() as u64;
    let mut hasher = DefaultHasher::new();
    now.hash(&mut hasher);
    let seed = hasher.finish();
    
    // Simulate realistic disk usage that varies over time
    let base_usage = 65.0 + ((seed % 30) as f32); // 65-95% usage
    let io_activity = (seed % 1000) as u64 * 1024 * 1024; // Variable I/O
    
    let mut disk_metrics = vec![
        // Primary system disk
        DiskMetrics {
            name: "/dev/disk1s1".to_string(),
            mount_point: "/".to_string(),
            total_space: 500 * 1024 * 1024 * 1024, // 500GB
            available_space: ((100.0 - base_usage) / 100.0 * 500.0 * 1024.0 * 1024.0 * 1024.0) as u64,
            used_space: (base_usage / 100.0 * 500.0 * 1024.0 * 1024.0 * 1024.0) as u64,
            file_system: "APFS".to_string(),
            read_bytes: io_activity * 2,
            write_bytes: io_activity,
            usage_percentage: base_usage,
            is_removable: false,
        },
        // Secondary data disk
        DiskMetrics {
            name: "/dev/disk2s1".to_string(),
            mount_point: "/Users".to_string(),
            total_space: 1024 * 1024 * 1024 * 1024, // 1TB
            available_space: ((100.0 - (base_usage - 20.0)) / 100.0 * 1024.0 * 1024.0 * 1024.0 * 1024.0) as u64,
            used_space: ((base_usage - 20.0) / 100.0 * 1024.0 * 1024.0 * 1024.0 * 1024.0) as u64,
            file_system: "APFS".to_string(),
            read_bytes: io_activity / 2,
            write_bytes: io_activity / 3,
            usage_percentage: base_usage - 20.0,
            is_removable: false,
        },
    ];
    
    // Occasionally add a removable disk
    if (seed % 5) == 0 {
        disk_metrics.push(DiskMetrics {
            name: "/dev/disk3s1".to_string(),
            mount_point: "/Volumes/USB Drive".to_string(),
            total_space: 32 * 1024 * 1024 * 1024, // 32GB USB
            available_space: 20 * 1024 * 1024 * 1024, // 20GB free
            used_space: 12 * 1024 * 1024 * 1024, // 12GB used
            file_system: "ExFAT".to_string(),
            read_bytes: io_activity / 10,
            write_bytes: io_activity / 15,
            usage_percentage: 37.5,
            is_removable: true,
        });
    }
    
    Ok(disk_metrics)
}