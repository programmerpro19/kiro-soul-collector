//! Network Metrics Collection
//!
//! Collects network interface traffic statistics including bytes and packets.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

#[cfg(not(target_arch = "wasm32"))]
use sysinfo::{NetworkExt, System, SystemExt};

/// Network interface metrics structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkMetrics {
    /// Network interface name
    pub interface_name: String,
    /// Total bytes received
    pub bytes_received: u64,
    /// Total bytes transmitted
    pub bytes_transmitted: u64,
    /// Total packets received
    pub packets_received: u64,
    /// Total packets transmitted
    pub packets_transmitted: u64,
    /// Receive errors count
    pub errors_received: u64,
    /// Transmit errors count
    pub errors_transmitted: u64,
    /// Whether the interface is currently up
    pub is_up: bool,
    /// Interface speed in bits per second (if available)
    pub speed_bps: Option<u64>,
}

/// Collect network interface statistics for all active interfaces
///
/// This function gathers comprehensive network statistics including traffic
/// data and interface status for all network interfaces.
#[cfg(not(target_arch = "wasm32"))]
pub fn collect_network_metrics() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    let mut system = System::new();
    system.refresh_networks();
    system.refresh_networks_list();

    let mut network_metrics = Vec::new();

    for (interface_name, network) in system.networks() {
        let bytes_received = network.received();
        let bytes_transmitted = network.transmitted();
        let packets_received = network.packets_received();
        let packets_transmitted = network.packets_transmitted();
        let errors_received = network.errors_on_received();
        let errors_transmitted = network.errors_on_transmitted();

        // Determine if interface is up (heuristic based on traffic)
        let is_up = bytes_received > 0
            || bytes_transmitted > 0
            || packets_received > 0
            || packets_transmitted > 0;

        // Try to determine interface speed (not available in sysinfo for all platforms)
        let speed_bps = estimate_interface_speed(interface_name);

        let network_metric = NetworkMetrics {
            interface_name: interface_name.clone(),
            bytes_received,
            bytes_transmitted,
            packets_received,
            packets_transmitted,
            errors_received,
            errors_transmitted,
            is_up,
            speed_bps,
        };

        network_metrics.push(network_metric);
    }

    // Sort by interface name for consistent ordering
    network_metrics.sort_by(|a, b| a.interface_name.cmp(&b.interface_name));

    Ok(network_metrics)
}

/// Estimate interface speed based on interface name patterns
/// This is a heuristic approach since sysinfo doesn't provide speed on all platforms
#[cfg(not(target_arch = "wasm32"))]
fn estimate_interface_speed(interface_name: &str) -> Option<u64> {
    let name_lower = interface_name.to_lowercase();

    // Common interface speed estimates (in bits per second)
    if name_lower.contains("eth") || name_lower.contains("en") {
        // Ethernet interfaces - assume Gigabit
        Some(1_000_000_000) // 1 Gbps
    } else if name_lower.contains("wlan")
        || name_lower.contains("wifi")
        || name_lower.contains("wl")
    {
        // WiFi interfaces - assume 802.11ac
        Some(866_700_000) // ~867 Mbps
    } else if name_lower.contains("lo") || name_lower == "loopback" {
        // Loopback interface - very high speed
        Some(10_000_000_000) // 10 Gbps
    } else if name_lower.contains("ppp") || name_lower.contains("tun") || name_lower.contains("tap")
    {
        // VPN/tunnel interfaces - variable speed
        None
    } else {
        // Unknown interface type
        None
    }
}

/// Calculate network utilization percentage based on current traffic and interface speed
pub fn calculate_network_utilization(bytes_per_second: u64, interface_speed_bps: u64) -> f32 {
    if interface_speed_bps == 0 {
        return 0.0;
    }

    let bits_per_second = bytes_per_second * 8;
    (bits_per_second as f64 / interface_speed_bps as f64 * 100.0) as f32
}

/// Format network traffic in human-readable format
pub fn format_network_traffic(bytes: u64) -> String {
    const UNITS: &[&str] = &["B", "KB", "MB", "GB", "TB"];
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

/// Determine interface type based on name
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum InterfaceType {
    Ethernet,
    WiFi,
    Loopback,
    VPN,
    Unknown,
}

pub fn get_interface_type(interface_name: &str) -> InterfaceType {
    let name_lower = interface_name.to_lowercase();

    if name_lower.contains("eth") || name_lower.contains("en") {
        InterfaceType::Ethernet
    } else if name_lower.contains("wlan")
        || name_lower.contains("wifi")
        || name_lower.contains("wl")
    {
        InterfaceType::WiFi
    } else if name_lower.contains("lo") || name_lower == "loopback" {
        InterfaceType::Loopback
    } else if name_lower.contains("ppp") || name_lower.contains("tun") || name_lower.contains("tap")
    {
        InterfaceType::VPN
    } else {
        InterfaceType::Unknown
    }
}

/// Filter interfaces by type
pub fn filter_active_interfaces(interfaces: &[NetworkMetrics]) -> Vec<&NetworkMetrics> {
    interfaces.iter().filter(|iface| iface.is_up).collect()
}

pub fn filter_ethernet_interfaces(interfaces: &[NetworkMetrics]) -> Vec<&NetworkMetrics> {
    interfaces
        .iter()
        .filter(|iface| get_interface_type(&iface.interface_name) == InterfaceType::Ethernet)
        .collect()
}

pub fn filter_wifi_interfaces(interfaces: &[NetworkMetrics]) -> Vec<&NetworkMetrics> {
    interfaces
        .iter()
        .filter(|iface| get_interface_type(&iface.interface_name) == InterfaceType::WiFi)
        .collect()
}

/// Calculate total network traffic across all interfaces
pub fn calculate_total_traffic(interfaces: &[NetworkMetrics]) -> (u64, u64) {
    let total_received = interfaces.iter().map(|i| i.bytes_received).sum();
    let total_transmitted = interfaces.iter().map(|i| i.bytes_transmitted).sum();
    (total_received, total_transmitted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_network_metrics_collection() {
        let interfaces = collect_network_metrics().unwrap();

        // We should have at least the loopback interface
        assert!(
            !interfaces.is_empty(),
            "Should have at least one network interface"
        );

        for interface in &interfaces {
            // Basic validation
            assert!(
                !interface.interface_name.is_empty(),
                "Interface name should not be empty"
            );
            // Traffic counters should not be negative (they're u64, so this is always true)
            // But we check they're reasonable values
            assert!(interface.bytes_received < u64::MAX);
            assert!(interface.bytes_transmitted < u64::MAX);
        }
    }

    #[test]
    fn test_interface_speed_estimation() {
        assert_eq!(estimate_interface_speed("eth0"), Some(1_000_000_000));
        assert_eq!(estimate_interface_speed("en0"), Some(1_000_000_000));
        assert_eq!(estimate_interface_speed("wlan0"), Some(866_700_000));
        assert_eq!(estimate_interface_speed("lo"), Some(10_000_000_000));
        assert_eq!(estimate_interface_speed("tun0"), None);
    }

    #[test]
    fn test_interface_type_detection() {
        assert_eq!(get_interface_type("eth0"), InterfaceType::Ethernet);
        assert_eq!(get_interface_type("en0"), InterfaceType::Ethernet);
        assert_eq!(get_interface_type("wlan0"), InterfaceType::WiFi);
        assert_eq!(get_interface_type("lo"), InterfaceType::Loopback);
        assert_eq!(get_interface_type("tun0"), InterfaceType::VPN);
        assert_eq!(get_interface_type("unknown123"), InterfaceType::Unknown);
    }

    #[test]
    fn test_network_utilization_calculation() {
        // 100 MB/s on a 1 Gbps interface should be 80% utilization
        let utilization = calculate_network_utilization(100_000_000, 1_000_000_000);
        assert!((utilization - 80.0).abs() < 0.1);

        // Zero speed should return 0% utilization
        let utilization_zero = calculate_network_utilization(100_000_000, 0);
        assert_eq!(utilization_zero, 0.0);
    }

    #[test]
    fn test_format_network_traffic() {
        assert_eq!(format_network_traffic(0), "0 B");
        assert_eq!(format_network_traffic(512), "512 B");
        assert_eq!(format_network_traffic(1024), "1.00 KB");
        assert_eq!(format_network_traffic(1536), "1.50 KB");
        assert_eq!(format_network_traffic(1048576), "1.00 MB");
        assert_eq!(format_network_traffic(1073741824), "1.00 GB");
    }

    #[test]
    fn test_total_traffic_calculation() {
        let interfaces = vec![
            NetworkMetrics {
                interface_name: "eth0".to_string(),
                bytes_received: 1000,
                bytes_transmitted: 2000,
                packets_received: 10,
                packets_transmitted: 20,
                errors_received: 0,
                errors_transmitted: 0,
                is_up: true,
                speed_bps: Some(1_000_000_000),
            },
            NetworkMetrics {
                interface_name: "wlan0".to_string(),
                bytes_received: 3000,
                bytes_transmitted: 4000,
                packets_received: 30,
                packets_transmitted: 40,
                errors_received: 0,
                errors_transmitted: 0,
                is_up: true,
                speed_bps: Some(866_700_000),
            },
        ];

        let (total_rx, total_tx) = calculate_total_traffic(&interfaces);
        assert_eq!(total_rx, 4000);
        assert_eq!(total_tx, 6000);
    }
}
/// WASM version: Return empty network metrics (network interface access not available in browser)
#[cfg(target_arch = "wasm32")]
pub fn collect_network_metrics() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    // Network interface access is not available in browser environment
    // Return empty vector
    Ok(vec![])
}