//! Network Metrics Collection
//!
//! Collects network interface traffic statistics including bytes and packets.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

#[cfg(not(target_arch = "wasm32"))]
use std::collections::HashMap;
#[cfg(not(target_arch = "wasm32"))]
use std::sync::Mutex;
#[cfg(not(target_arch = "wasm32"))]
use std::time::Instant;

#[cfg(not(target_arch = "wasm32"))]
use sysinfo::{NetworkExt, System, SystemExt};

#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

/// Network interface metrics structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkMetrics {
    /// Network interface name
    pub interface_name: String,
    /// Total bytes received (cumulative)
    pub bytes_received: u64,
    /// Total bytes transmitted (cumulative)
    pub bytes_transmitted: u64,
    /// Bytes received per second (calculated rate)
    pub bytes_received_per_sec: u64,
    /// Bytes transmitted per second (calculated rate)
    pub bytes_transmitted_per_sec: u64,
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

/// Network traffic tracker for calculating rates
#[cfg(not(target_arch = "wasm32"))]
#[derive(Debug, Clone)]
struct NetworkTrafficSnapshot {
    bytes_received: u64,
    bytes_transmitted: u64,
    timestamp: Instant,
}

/// Global network traffic tracker using Mutex for thread safety
#[cfg(not(target_arch = "wasm32"))]
static NETWORK_TRACKER: Mutex<Option<HashMap<String, NetworkTrafficSnapshot>>> = Mutex::new(None);

/// Calculate network traffic rates based on previous measurements
#[cfg(not(target_arch = "wasm32"))]
fn calculate_traffic_rates(
    interface_name: &str,
    current_rx: u64,
    current_tx: u64,
) -> (u64, u64) {
    let mut tracker_guard = NETWORK_TRACKER.lock().unwrap();
    
    // Initialize the tracker if it hasn't been initialized yet
    if tracker_guard.is_none() {
        *tracker_guard = Some(HashMap::new());
    }
    
    let tracker = tracker_guard.as_mut().unwrap();
    let now = Instant::now();
    
    if let Some(previous) = tracker.get(interface_name) {
        let time_diff = now.duration_since(previous.timestamp);
        let time_diff_secs = time_diff.as_secs_f64();
        
        // Only calculate rates if we have a reasonable time difference (at least 100ms)
        if time_diff_secs >= 0.1 {
            let rx_diff = current_rx.saturating_sub(previous.bytes_received);
            let tx_diff = current_tx.saturating_sub(previous.bytes_transmitted);
            
            let rx_rate = (rx_diff as f64 / time_diff_secs) as u64;
            let tx_rate = (tx_diff as f64 / time_diff_secs) as u64;
            
            // Update the tracker with current values
            tracker.insert(interface_name.to_string(), NetworkTrafficSnapshot {
                bytes_received: current_rx,
                bytes_transmitted: current_tx,
                timestamp: now,
            });
            
            return (rx_rate, tx_rate);
        }
    }
    
    // First measurement or time difference too small - store current values and return 0 rates
    tracker.insert(interface_name.to_string(), NetworkTrafficSnapshot {
        bytes_received: current_rx,
        bytes_transmitted: current_tx,
        timestamp: now,
    });
    
    (0, 0)
}

/// Collect network interface statistics for all active interfaces
///
/// This function gathers comprehensive network statistics including traffic
/// data and interface status for all network interfaces.
#[cfg(not(target_arch = "wasm32"))]
pub fn collect_network_metrics() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    // Try platform-specific collection first, fallback to sysinfo
    #[cfg(target_os = "macos")]
    {
        match collect_network_metrics_macos() {
            Ok(metrics) => return Ok(metrics),
            Err(e) => {
                eprintln!("Warning: macOS-specific network collection failed: {}, falling back to sysinfo", e);
            }
        }
    }
    
    #[cfg(target_os = "linux")]
    {
        match collect_network_metrics_linux() {
            Ok(metrics) => return Ok(metrics),
            Err(e) => {
                eprintln!("Warning: Linux-specific network collection failed: {}, falling back to sysinfo", e);
            }
        }
    }

    // Fallback to sysinfo (may not work well on all platforms)
    collect_network_metrics_sysinfo()
}

/// Collect network metrics using sysinfo (fallback method)
#[cfg(not(target_arch = "wasm32"))]
fn collect_network_metrics_sysinfo() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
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

        // Calculate traffic rates
        let (bytes_received_per_sec, bytes_transmitted_per_sec) = 
            calculate_traffic_rates(interface_name, bytes_received, bytes_transmitted);

        // Determine if interface is up using proper system call
        let is_up = check_interface_status(interface_name);

        // Try to determine interface speed (not available in sysinfo for all platforms)
        let speed_bps = estimate_interface_speed(interface_name);

        let network_metric = NetworkMetrics {
            interface_name: interface_name.clone(),
            bytes_received,
            bytes_transmitted,
            bytes_received_per_sec,
            bytes_transmitted_per_sec,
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

/// Collect network metrics on macOS using netstat
#[cfg(target_os = "macos")]
fn collect_network_metrics_macos() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    use std::process::Command;
    use std::collections::HashMap;

    // Run netstat -i -b to get interface statistics
    let output = Command::new("netstat")
        .args(["-i", "-b"])
        .output()
        .map_err(|e| SoulCollectorError::SystemMetricsError(format!("Failed to run netstat: {}", e)))?;

    let output_str = String::from_utf8_lossy(&output.stdout);
    
    // Parse netstat output to extract interface statistics
    let mut interface_stats: HashMap<String, (u64, u64, u64, u64)> = HashMap::new();
    
    for line in output_str.lines().skip(1) { // Skip header
        let fields: Vec<&str> = line.split_whitespace().collect();
        if fields.len() >= 10 {
            let interface_name = fields[0];
            
            // Skip if interface name contains special characters (IPv6 entries, etc.)
            if interface_name.contains(':') || interface_name.contains('*') {
                continue;
            }
            
            // Parse bytes received and transmitted (fields 6 and 9)
            if let (Ok(bytes_in), Ok(bytes_out)) = (fields[6].parse::<u64>(), fields[9].parse::<u64>()) {
                // Parse packets received and transmitted (fields 4 and 7)
                let packets_in = fields[4].parse::<u64>().unwrap_or(0);
                let packets_out = fields[7].parse::<u64>().unwrap_or(0);
                
                // Accumulate stats for interfaces that appear multiple times (IPv4/IPv6)
                let entry = interface_stats.entry(interface_name.to_string()).or_insert((0, 0, 0, 0));
                entry.0 += bytes_in;
                entry.1 += bytes_out;
                entry.2 += packets_in;
                entry.3 += packets_out;
            }
        }
    }

    let mut network_metrics = Vec::new();

    for (interface_name, (bytes_received, bytes_transmitted, packets_received, packets_transmitted)) in interface_stats {
        // Calculate traffic rates
        let (bytes_received_per_sec, bytes_transmitted_per_sec) = 
            calculate_traffic_rates(&interface_name, bytes_received, bytes_transmitted);

        // Determine if interface is up
        let is_up = check_interface_status(&interface_name);

        // Estimate interface speed
        let speed_bps = estimate_interface_speed(&interface_name);

        let network_metric = NetworkMetrics {
            interface_name: interface_name.clone(),
            bytes_received,
            bytes_transmitted,
            bytes_received_per_sec,
            bytes_transmitted_per_sec,
            packets_received,
            packets_transmitted,
            errors_received: 0, // netstat -i doesn't provide error counts easily
            errors_transmitted: 0,
            is_up,
            speed_bps,
        };

        network_metrics.push(network_metric);
    }

    // Sort by interface name for consistent ordering
    network_metrics.sort_by(|a, b| a.interface_name.cmp(&b.interface_name));

    Ok(network_metrics)
}

/// Collect network metrics on Linux using /proc/net/dev
#[cfg(target_os = "linux")]
fn collect_network_metrics_linux() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    use std::fs;

    let proc_net_dev = fs::read_to_string("/proc/net/dev")
        .map_err(|e| SoulCollectorError::SystemMetricsError(format!("Failed to read /proc/net/dev: {}", e)))?;

    let mut network_metrics = Vec::new();

    for line in proc_net_dev.lines().skip(2) { // Skip header lines
        let line = line.trim();
        if let Some(colon_pos) = line.find(':') {
            let interface_name = line[..colon_pos].trim().to_string();
            let stats_part = &line[colon_pos + 1..];
            let fields: Vec<&str> = stats_part.split_whitespace().collect();

            if fields.len() >= 16 {
                // Parse receive stats (bytes, packets, errors)
                let bytes_received = fields[0].parse::<u64>().unwrap_or(0);
                let packets_received = fields[1].parse::<u64>().unwrap_or(0);
                let errors_received = fields[2].parse::<u64>().unwrap_or(0);

                // Parse transmit stats (bytes, packets, errors)
                let bytes_transmitted = fields[8].parse::<u64>().unwrap_or(0);
                let packets_transmitted = fields[9].parse::<u64>().unwrap_or(0);
                let errors_transmitted = fields[10].parse::<u64>().unwrap_or(0);

                // Calculate traffic rates
                let (bytes_received_per_sec, bytes_transmitted_per_sec) = 
                    calculate_traffic_rates(&interface_name, bytes_received, bytes_transmitted);

                // Determine if interface is up
                let is_up = check_interface_status(&interface_name);

                // Estimate interface speed
                let speed_bps = estimate_interface_speed(&interface_name);

                let network_metric = NetworkMetrics {
                    interface_name: interface_name.clone(),
                    bytes_received,
                    bytes_transmitted,
                    bytes_received_per_sec,
                    bytes_transmitted_per_sec,
                    packets_received,
                    packets_transmitted,
                    errors_received,
                    errors_transmitted,
                    is_up,
                    speed_bps,
                };

                network_metrics.push(network_metric);
            }
        }
    }

    // Sort by interface name for consistent ordering
    network_metrics.sort_by(|a, b| a.interface_name.cmp(&b.interface_name));

    Ok(network_metrics)
}

/// Check if a network interface is up using system calls
/// This properly checks the interface flags rather than relying on traffic
#[cfg(not(target_arch = "wasm32"))]
fn check_interface_status(interface_name: &str) -> bool {
    use std::process::Command;
    
    // Use ifconfig to check interface status on Unix-like systems
    #[cfg(unix)]
    {
        match Command::new("ifconfig")
            .arg(interface_name)
            .output()
        {
            Ok(output) => {
                let output_str = String::from_utf8_lossy(&output.stdout);
                // Check for UP flag in ifconfig output
                output_str.contains("UP") && output_str.contains("RUNNING")
            }
            Err(_) => {
                // Fallback: if ifconfig fails, try using ip command (Linux)
                match Command::new("ip")
                    .args(["link", "show", interface_name])
                    .output()
                {
                    Ok(output) => {
                        let output_str = String::from_utf8_lossy(&output.stdout);
                        // Check for UP state in ip command output
                        output_str.contains("state UP") || output_str.contains("UP")
                    }
                    Err(_) => {
                        // Final fallback: assume interface is up if it has any traffic
                        // This is the old logic as a last resort
                        false
                    }
                }
            }
        }
    }
    
    // For non-Unix systems (Windows), use different approach
    #[cfg(not(unix))]
    {
        // On Windows, use netsh or wmic to check interface status
        match Command::new("netsh")
            .args(&["interface", "show", "interface", interface_name])
            .output()
        {
            Ok(output) => {
                let output_str = String::from_utf8_lossy(&output.stdout);
                output_str.contains("Connected") || output_str.contains("Enabled")
            }
            Err(_) => {
                // Fallback for Windows
                false
            }
        }
    }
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
    #[cfg(not(target_arch = "wasm32"))]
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
                bytes_received_per_sec: 100,
                bytes_transmitted_per_sec: 200,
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
                bytes_received_per_sec: 300,
                bytes_transmitted_per_sec: 400,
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
/// WASM version: Collect network metrics using browser Network Information API where available
#[cfg(target_arch = "wasm32")]
pub fn collect_network_metrics() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    match get_network_connection_info() {
        Ok(connection_info) => {
            let mut network_metrics = vec![];
            
            // Create a network interface entry based on browser connection info
            let network_metric = NetworkMetrics {
                interface_name: connection_info.connection_type,
                bytes_received: 0, // Browser doesn't provide traffic statistics
                bytes_transmitted: 0,
                bytes_received_per_sec: 0, // Browser doesn't provide traffic rates
                bytes_transmitted_per_sec: 0,
                packets_received: 0,
                packets_transmitted: 0,
                errors_received: 0,
                errors_transmitted: 0,
                is_up: connection_info.is_online,
                speed_bps: connection_info.downlink_mbps.map(|mbps| (mbps * 1_000_000.0) as u64),
            };
            
            network_metrics.push(network_metric);
            Ok(network_metrics)
        }
        Err(e) => {
            // Network Information API not available, return error with clear message
            Err(SoulCollectorError::SystemMetricsError(format!(
                "Network metrics not available in browser environment: {}. Browser network information requires Network Information API support.",
                e
            )))
        }
    }
}

/// Browser network connection information
#[cfg(target_arch = "wasm32")]
#[derive(Debug, Clone)]
struct NetworkConnectionInfo {
    connection_type: String,
    is_online: bool,
    downlink_mbps: Option<f64>,
    effective_type: Option<String>,
    rtt: Option<u32>,
}

/// Get network connection information using browser Network Information API
#[cfg(target_arch = "wasm32")]
fn get_network_connection_info() -> Result<NetworkConnectionInfo, String> {
    let window = web_sys::window().ok_or("No window object available")?;
    let navigator = window.navigator();
    
    // Check if we're online
    let is_online = navigator.on_line();
    
    // Try to get Network Information API data
    let connection = js_sys::Reflect::get(&navigator, &"connection".into())
        .or_else(|_| js_sys::Reflect::get(&navigator, &"mozConnection".into()))
        .or_else(|_| js_sys::Reflect::get(&navigator, &"webkitConnection".into()));
    
    match connection {
        Ok(conn) if !conn.is_undefined() => {
            // Extract connection information
            let connection_type = js_sys::Reflect::get(&conn, &"type".into())
                .ok()
                .and_then(|v| v.as_string())
                .unwrap_or_else(|| "unknown".to_string());
            
            let effective_type = js_sys::Reflect::get(&conn, &"effectiveType".into())
                .ok()
                .and_then(|v| v.as_string());
            
            let downlink = js_sys::Reflect::get(&conn, &"downlink".into())
                .ok()
                .and_then(|v| v.as_f64());
            
            let rtt = js_sys::Reflect::get(&conn, &"rtt".into())
                .ok()
                .and_then(|v| v.as_f64())
                .map(|r| r as u32);
            
            Ok(NetworkConnectionInfo {
                connection_type: format!("{} ({})", 
                    connection_type,
                    effective_type.as_deref().unwrap_or("unknown")
                ),
                is_online,
                downlink_mbps: downlink,
                effective_type,
                rtt,
            })
        }
        _ => {
            // Network Information API not available, provide basic info
            Ok(NetworkConnectionInfo {
                connection_type: if is_online { "online".to_string() } else { "offline".to_string() },
                is_online,
                downlink_mbps: None,
                effective_type: None,
                rtt: None,
            })
        }
    }
}

/// WASM export function to get network metrics with detailed connection info
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn get_network_connection_details() -> Result<JsValue, JsValue> {
    match get_network_connection_info() {
        Ok(connection_info) => {
            let details = serde_json::json!({
                "connection_type": connection_info.connection_type,
                "is_online": connection_info.is_online,
                "downlink_mbps": connection_info.downlink_mbps,
                "effective_type": connection_info.effective_type,
                "rtt_ms": connection_info.rtt,
                "api_available": true,
                "limitations": [
                    "Traffic statistics (bytes/packets) not available in browser",
                    "Interface-level details not accessible for security reasons",
                    "Real-time monitoring limited by browser APIs"
                ]
            });
            
            serde_wasm_bindgen::to_value(&details)
                .map_err(|e| JsValue::from_str(&format!("Serialization error: {}", e)))
        }
        Err(e) => {
            let error_details = serde_json::json!({
                "error": e,
                "api_available": false,
                "fallback_info": {
                    "online_status": web_sys::window()
                        .map(|w| w.navigator().on_line())
                        .unwrap_or(false)
                },
                "limitations": [
                    "Network Information API not supported in this browser",
                    "Only basic online/offline status available",
                    "No connection speed or type information available"
                ]
            });
            
            serde_wasm_bindgen::to_value(&error_details)
                .map_err(|e| JsValue::from_str(&format!("Serialization error: {}", e)))
        }
    }
}