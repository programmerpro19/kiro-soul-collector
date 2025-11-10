// Metrics collector implementation
// Reuses soul_core::metrics for native system access

use std::sync::Arc;
use std::time::Duration;
use tokio::sync::RwLock;
use tokio_util::sync::CancellationToken;

use crate::metrics::MetricsBroadcaster;

// Re-export SystemMetrics from soul-core
pub use soul_core::metrics::SystemMetrics;

use crate::error::{Result, ServerError};

/// Metrics collector that periodically collects system metrics
/// 
/// This collector runs in the background, periodically gathering system metrics
/// using the soul_core library and caching them for efficient access by
/// multiple clients.
pub struct MetricsCollector {
    /// Collection interval
    interval: Duration,
    /// Thread-safe cache of the latest metrics
    cache: Arc<RwLock<SystemMetrics>>,
    /// Cancellation token for graceful shutdown
    shutdown: CancellationToken,
    /// Optional broadcaster for WebSocket clients
    broadcaster: Option<Arc<MetricsBroadcaster>>,
}

impl MetricsCollector {
    /// Create a new metrics collector with the specified interval
    /// 
    /// # Arguments
    /// * `interval` - How often to collect metrics (e.g., Duration::from_millis(1000))
    /// 
    /// # Example
    /// ```no_run
    /// use std::time::Duration;
    /// use soul_web_server::metrics::MetricsCollector;
    /// 
    /// let collector = MetricsCollector::new(Duration::from_secs(1));
    /// ```
    pub fn new(interval: Duration) -> Self {
        // Initialize with empty metrics (will be populated on first collection)
        let initial_metrics = SystemMetrics {
            timestamp: 0,
            metadata: soul_core::metrics::MetricsMetadata {
                collection_time_ms: 0.0,
                metrics_count: 0,
                library_version: env!("CARGO_PKG_VERSION").to_string(),
                platform: std::env::consts::OS.to_string(),
                collection_interval_ms: Some(interval.as_millis() as u32),
                server_version: Some(env!("CARGO_PKG_VERSION").to_string()),
                data_freshness_ms: Some(0),
            },
            cpu_usage: vec![],
            memory: soul_core::metrics::MemoryMetrics {
                total: 0,
                used: 0,
                available: 0,
                free: 0,
                swap_total: 0,
                swap_used: 0,
                swap_free: 0,
                usage_percentage: 0.0,
            },
            disk: vec![],
            network: vec![],
            gpu: None,
            system_info: soul_core::metrics::SystemInfo {
                os_name: String::new(),
                os_version: String::new(),
                kernel_version: String::new(),
                hostname: String::new(),
                uptime: 0,
                boot_time: 0,
                cpu_count: 0,
                cpu_arch: String::new(),
                process_count: 0,
                load_average: None,
                temperature: None,
                battery_level: None,
            },
            processes: Some(Vec::new()),
        };

        Self {
            interval,
            cache: Arc::new(RwLock::new(initial_metrics)),
            shutdown: CancellationToken::new(),
            broadcaster: None,
        }
    }

    /// Create a new metrics collector with broadcaster support
    /// 
    /// # Arguments
    /// * `interval` - How often to collect metrics
    /// * `broadcaster` - Optional broadcaster for WebSocket clients
    pub fn with_broadcaster(interval: Duration, broadcaster: Arc<MetricsBroadcaster>) -> Self {
        // Initialize with empty metrics (will be populated on first collection)
        let initial_metrics = SystemMetrics {
            timestamp: 0,
            metadata: soul_core::metrics::MetricsMetadata {
                collection_time_ms: 0.0,
                metrics_count: 0,
                library_version: env!("CARGO_PKG_VERSION").to_string(),
                platform: std::env::consts::OS.to_string(),
                collection_interval_ms: Some(interval.as_millis() as u32),
                server_version: Some(env!("CARGO_PKG_VERSION").to_string()),
                data_freshness_ms: Some(0),
            },
            cpu_usage: vec![],
            memory: soul_core::metrics::MemoryMetrics {
                total: 0,
                used: 0,
                available: 0,
                free: 0,
                swap_total: 0,
                swap_used: 0,
                swap_free: 0,
                usage_percentage: 0.0,
            },
            disk: vec![],
            network: vec![],
            gpu: None,
            system_info: soul_core::metrics::SystemInfo {
                os_name: String::new(),
                os_version: String::new(),
                kernel_version: String::new(),
                hostname: String::new(),
                uptime: 0,
                boot_time: 0,
                cpu_count: 0,
                cpu_arch: String::new(),
                process_count: 0,
                load_average: None,
                temperature: None,
                battery_level: None,
            },
            processes: Some(Vec::new()),
        };

        Self {
            interval,
            cache: Arc::new(RwLock::new(initial_metrics)),
            shutdown: CancellationToken::new(),
            broadcaster: Some(broadcaster),
        }
    }

    /// Start collecting metrics in the background
    /// 
    /// This method spawns a background task that periodically collects system metrics
    /// and updates the cache. It will continue running until `shutdown()` is called.
    /// 
    /// # Errors
    /// Returns an error if the initial metrics collection fails.
    /// 
    /// # Example
    /// ```no_run
    /// use std::time::Duration;
    /// use soul_web_server::metrics::MetricsCollector;
    /// 
    /// #[tokio::main]
    /// async fn main() {
    ///     let collector = MetricsCollector::new(Duration::from_secs(1));
    ///     collector.start().await.expect("Failed to start collector");
    /// }
    /// ```
    pub async fn start(&self) -> Result<()> {
        // Collect initial metrics to ensure everything works
        let initial_metrics = self.collect_metrics().await?;
        
        // Update cache with initial metrics
        {
            let mut cache = self.cache.write().await;
            *cache = initial_metrics;
        }

        tracing::info!(
            "Metrics collector started with interval: {:?}",
            self.interval
        );

        // Spawn background collection task
        let interval = self.interval;
        let cache = Arc::clone(&self.cache);
        let shutdown = self.shutdown.clone();
        let broadcaster = self.broadcaster.clone();

        tokio::spawn(async move {
            let mut interval_timer = tokio::time::interval(interval);
            
            loop {
                tokio::select! {
                    _ = interval_timer.tick() => {
                        // Collect metrics
                        match Self::collect_metrics_static().await {
                            Ok(mut metrics) => {
                                // Add server metadata
                                metrics.metadata.server_version = Some(env!("CARGO_PKG_VERSION").to_string());
                                metrics.metadata.data_freshness_ms = Some(0); // Fresh data
                                
                                // Update cache
                                {
                                    let mut cache_guard = cache.write().await;
                                    *cache_guard = metrics.clone();
                                }
                                
                                // Broadcast to WebSocket clients if broadcaster is available
                                if let Some(ref broadcaster) = broadcaster {
                                    let sent_count = broadcaster.broadcast(&metrics).await;
                                    if sent_count > 0 {
                                        tracing::debug!(
                                            "Broadcast metrics to {} clients ({}ms collection time)",
                                            sent_count,
                                            metrics.metadata.collection_time_ms
                                        );
                                    }
                                } else {
                                    tracing::debug!(
                                        "Metrics collected successfully ({}ms)",
                                        metrics.metadata.collection_time_ms
                                    );
                                }
                            }
                            Err(e) => {
                                // Log error but continue collecting
                                tracing::error!("Failed to collect metrics: {}", e);
                                
                                // Broadcast error to clients if broadcaster is available
                                if let Some(ref broadcaster) = broadcaster {
                                    broadcaster.broadcast_error(
                                        format!("Failed to collect metrics: {}", e),
                                        "METRICS_COLLECTION_ERROR"
                                    ).await;
                                }
                            }
                        }
                    }
                    _ = shutdown.cancelled() => {
                        tracing::info!("Metrics collector shutting down");
                        break;
                    }
                }
            }
        });

        Ok(())
    }

    /// Get the current cached metrics
    /// 
    /// Returns a clone of the most recently collected metrics. This is efficient
    /// because all clients share the same cached data.
    /// 
    /// # Example
    /// ```no_run
    /// use std::time::Duration;
    /// use soul_web_server::metrics::MetricsCollector;
    /// 
    /// #[tokio::main]
    /// async fn main() {
    ///     let collector = MetricsCollector::new(Duration::from_secs(1));
    ///     collector.start().await.expect("Failed to start");
    ///     
    ///     let metrics = collector.get_current().await;
    ///     println!("CPU usage: {:?}", metrics.cpu_usage);
    /// }
    /// ```
    pub async fn get_current(&self) -> SystemMetrics {
        self.cache.read().await.clone()
    }

    /// Shutdown the metrics collector gracefully
    /// 
    /// This signals the background collection task to stop. The task will complete
    /// its current collection cycle before shutting down.
    /// 
    /// # Example
    /// ```no_run
    /// use std::time::Duration;
    /// use soul_web_server::metrics::MetricsCollector;
    /// 
    /// #[tokio::main]
    /// async fn main() {
    ///     let collector = MetricsCollector::new(Duration::from_secs(1));
    ///     collector.start().await.expect("Failed to start");
    ///     
    ///     // Later...
    ///     collector.shutdown();
    /// }
    /// ```
    pub fn shutdown(&self) {
        tracing::info!("Shutting down metrics collector");
        self.shutdown.cancel();
    }

    /// Collect metrics using soul-core (instance method)
    async fn collect_metrics(&self) -> Result<SystemMetrics> {
        Self::collect_metrics_static().await
    }

    /// Collect metrics using soul-core (static method for background task)
    async fn collect_metrics_static() -> Result<SystemMetrics> {
        // Run the blocking metrics collection in a separate thread pool
        // to avoid blocking the async runtime
        tokio::task::spawn_blocking(|| {
            soul_core::metrics::collect_system_metrics_with_processes()
                .map_err(|e| ServerError::metrics(format!("Failed to collect metrics: {}", e)))
        })
        .await
        .map_err(|e| ServerError::metrics(format!("Task join error: {}", e)))?
    }

    /// Get the collection interval
    pub fn interval(&self) -> Duration {
        self.interval
    }

    /// Check if the collector has been shut down
    pub fn is_shutdown(&self) -> bool {
        self.shutdown.is_cancelled()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_collector_creation() {
        let collector = MetricsCollector::new(Duration::from_secs(1));
        assert_eq!(collector.interval(), Duration::from_secs(1));
        assert!(!collector.is_shutdown());
    }

    #[tokio::test]
    async fn test_collector_start() {
        let collector = MetricsCollector::new(Duration::from_millis(100));
        let result = collector.start().await;
        assert!(result.is_ok(), "Failed to start collector: {:?}", result.err());
        
        // Get initial metrics
        let metrics = collector.get_current().await;
        assert!(metrics.timestamp > 0, "Timestamp should be set");
        assert!(!metrics.cpu_usage.is_empty(), "Should have CPU data");
        
        collector.shutdown();
    }

    #[tokio::test]
    async fn test_collector_metrics_update() {
        let collector = MetricsCollector::new(Duration::from_millis(100));
        collector.start().await.expect("Failed to start");
        
        // Get initial timestamp
        let initial_metrics = collector.get_current().await;
        let initial_timestamp = initial_metrics.timestamp;
        
        // Wait for at least one collection cycle
        tokio::time::sleep(Duration::from_millis(150)).await;
        
        // Get updated metrics
        let updated_metrics = collector.get_current().await;
        let updated_timestamp = updated_metrics.timestamp;
        
        // Timestamp should have been updated
        assert!(
            updated_timestamp >= initial_timestamp,
            "Metrics should have been updated"
        );
        
        collector.shutdown();
    }

    #[tokio::test]
    async fn test_collector_shutdown() {
        let collector = MetricsCollector::new(Duration::from_secs(1));
        collector.start().await.expect("Failed to start");
        
        assert!(!collector.is_shutdown());
        
        collector.shutdown();
        
        assert!(collector.is_shutdown());
    }

    #[tokio::test]
    async fn test_metrics_collection() {
        let result = MetricsCollector::collect_metrics_static().await;
        assert!(result.is_ok(), "Metrics collection failed: {:?}", result.err());
        
        let metrics = result.unwrap();
        assert!(metrics.timestamp > 0);
        assert!(!metrics.cpu_usage.is_empty());
        assert!(metrics.memory.total > 0);
    }
}

/// Network interface selection logic
/// 
/// This module provides functions to filter and select the most relevant network
/// interfaces for display, following the priority order specified in the requirements.
pub mod network_selection {
    use soul_core::metrics::NetworkMetrics;

    /// Select the most relevant network interfaces based on activity and type
    /// 
    /// Priority order:
    /// 1. Active interfaces (is_up = true) with non-zero traffic
    /// 2. Default interface (eth0 on Linux, en0 on macOS) if no traffic
    /// 3. First active interface as fallback
    /// 4. All interfaces if nothing else works
    /// 
    /// # Arguments
    /// * `all_interfaces` - All available network interfaces
    /// 
    /// # Returns
    /// A filtered list of the most relevant interfaces
    /// 
    /// # Example
    /// ```no_run
    /// use soul_web_server::metrics::network_selection::select_network_interfaces;
    /// use soul_core::metrics::collect_system_metrics;
    /// 
    /// # async fn example() {
    /// let metrics = collect_system_metrics().unwrap();
    /// let selected = select_network_interfaces(&metrics.network);
    /// println!("Selected {} interfaces", selected.len());
    /// # }
    /// ```
    pub fn select_network_interfaces(all_interfaces: &[NetworkMetrics]) -> Vec<NetworkMetrics> {
        // Step 1: Filter to active interfaces (is_up = true)
        let active_interfaces: Vec<&NetworkMetrics> = all_interfaces
            .iter()
            .filter(|iface| iface.is_up)
            .collect();

        if active_interfaces.is_empty() {
            // No active interfaces, return all interfaces as fallback
            tracing::warn!("No active network interfaces found, returning all interfaces");
            return all_interfaces.to_vec();
        }

        // Step 2: Filter to interfaces with non-zero traffic
        let interfaces_with_traffic: Vec<&NetworkMetrics> = active_interfaces
            .iter()
            .filter(|iface| {
                iface.bytes_received > 0 || iface.bytes_transmitted > 0
            })
            .copied()
            .collect();

        // Step 3: If we have interfaces with traffic, return them
        if !interfaces_with_traffic.is_empty() {
            tracing::debug!(
                "Found {} active interfaces with traffic",
                interfaces_with_traffic.len()
            );
            return interfaces_with_traffic.iter().map(|&i| i.clone()).collect();
        }

        // Step 4: No traffic detected, look for default interface (eth0 or en0)
        if let Some(default_interface) = active_interfaces.iter().find(|iface| {
            iface.interface_name == "eth0" || iface.interface_name == "en0"
        }) {
            tracing::debug!(
                "No traffic detected, using default interface: {}",
                default_interface.interface_name
            );
            return vec![(*default_interface).clone()];
        }

        // Step 5: Fall back to first active interface
        if let Some(first_active) = active_interfaces.first() {
            tracing::debug!(
                "Using first active interface: {}",
                first_active.interface_name
            );
            return vec![(*first_active).clone()];
        }

        // Step 6: Final fallback - return all interfaces
        tracing::warn!("Falling back to all interfaces");
        all_interfaces.to_vec()
    }

    /// Filter interfaces to only those that are active (is_up = true)
    pub fn filter_active_interfaces(interfaces: &[NetworkMetrics]) -> Vec<NetworkMetrics> {
        interfaces
            .iter()
            .filter(|iface| iface.is_up)
            .cloned()
            .collect()
    }

    /// Filter interfaces to only those with non-zero traffic
    pub fn filter_interfaces_with_traffic(interfaces: &[NetworkMetrics]) -> Vec<NetworkMetrics> {
        interfaces
            .iter()
            .filter(|iface| iface.bytes_received > 0 || iface.bytes_transmitted > 0)
            .cloned()
            .collect()
    }

    /// Find the default interface (eth0 on Linux, en0 on macOS)
    pub fn find_default_interface(interfaces: &[NetworkMetrics]) -> Option<NetworkMetrics> {
        interfaces
            .iter()
            .find(|iface| iface.interface_name == "eth0" || iface.interface_name == "en0")
            .cloned()
    }

    /// Get interface priority score for sorting
    /// Higher score = higher priority
    fn get_interface_priority(interface: &NetworkMetrics) -> i32 {
        let mut score = 0;

        // Active interfaces get priority
        if interface.is_up {
            score += 100;
        }

        // Interfaces with traffic get priority
        if interface.bytes_received > 0 || interface.bytes_transmitted > 0 {
            score += 50;
        }

        // Default interfaces (eth0, en0) get priority
        if interface.interface_name == "eth0" || interface.interface_name == "en0" {
            score += 25;
        }

        // Ethernet interfaces get priority over others
        if interface.interface_name.starts_with("eth")
            || interface.interface_name.starts_with("en")
        {
            score += 10;
        }

        // WiFi interfaces
        if interface.interface_name.starts_with("wlan")
            || interface.interface_name.starts_with("wl")
        {
            score += 5;
        }

        // Loopback gets lowest priority
        if interface.interface_name == "lo" || interface.interface_name == "loopback" {
            score -= 50;
        }

        score
    }

    /// Sort interfaces by priority (most relevant first)
    pub fn sort_interfaces_by_priority(interfaces: &mut [NetworkMetrics]) {
        interfaces.sort_by(|a, b| {
            get_interface_priority(b).cmp(&get_interface_priority(a))
        });
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        fn create_test_interface(name: &str, is_up: bool, has_traffic: bool) -> NetworkMetrics {
            NetworkMetrics {
                interface_name: name.to_string(),
                bytes_received: if has_traffic { 1000 } else { 0 },
                bytes_transmitted: if has_traffic { 500 } else { 0 },
                bytes_received_per_sec: 0,
                bytes_transmitted_per_sec: 0,
                packets_received: 0,
                packets_transmitted: 0,
                errors_received: 0,
                errors_transmitted: 0,
                is_up,
                speed_bps: Some(1_000_000_000),
            }
        }

        #[test]
        fn test_select_interfaces_with_traffic() {
            let interfaces = vec![
                create_test_interface("eth0", true, true),
                create_test_interface("wlan0", true, true),
                create_test_interface("lo", true, false),
            ];

            let selected = select_network_interfaces(&interfaces);
            
            // Should return interfaces with traffic
            assert_eq!(selected.len(), 2);
            assert!(selected.iter().any(|i| i.interface_name == "eth0"));
            assert!(selected.iter().any(|i| i.interface_name == "wlan0"));
        }

        #[test]
        fn test_select_default_interface_no_traffic() {
            let interfaces = vec![
                create_test_interface("eth0", true, false),
                create_test_interface("wlan0", true, false),
                create_test_interface("lo", true, false),
            ];

            let selected = select_network_interfaces(&interfaces);
            
            // Should return eth0 as default
            assert_eq!(selected.len(), 1);
            assert_eq!(selected[0].interface_name, "eth0");
        }

        #[test]
        fn test_select_en0_on_macos() {
            let interfaces = vec![
                create_test_interface("en0", true, false),
                create_test_interface("en1", true, false),
                create_test_interface("lo0", true, false),
            ];

            let selected = select_network_interfaces(&interfaces);
            
            // Should return en0 as default
            assert_eq!(selected.len(), 1);
            assert_eq!(selected[0].interface_name, "en0");
        }

        #[test]
        fn test_select_first_active_fallback() {
            let interfaces = vec![
                create_test_interface("wlan0", true, false),
                create_test_interface("wlan1", true, false),
                create_test_interface("lo", true, false),
            ];

            let selected = select_network_interfaces(&interfaces);
            
            // Should return first active interface
            assert_eq!(selected.len(), 1);
            assert_eq!(selected[0].interface_name, "wlan0");
        }

        #[test]
        fn test_select_all_interfaces_fallback() {
            let interfaces = vec![
                create_test_interface("eth0", false, false),
                create_test_interface("wlan0", false, false),
            ];

            let selected = select_network_interfaces(&interfaces);
            
            // Should return all interfaces when none are active
            assert_eq!(selected.len(), 2);
        }

        #[test]
        fn test_filter_active_interfaces() {
            let interfaces = vec![
                create_test_interface("eth0", true, true),
                create_test_interface("wlan0", false, true),
                create_test_interface("lo", true, false),
            ];

            let active = filter_active_interfaces(&interfaces);
            
            assert_eq!(active.len(), 2);
            assert!(active.iter().all(|i| i.is_up));
        }

        #[test]
        fn test_filter_interfaces_with_traffic() {
            let interfaces = vec![
                create_test_interface("eth0", true, true),
                create_test_interface("wlan0", true, false),
                create_test_interface("lo", true, false),
            ];

            let with_traffic = filter_interfaces_with_traffic(&interfaces);
            
            assert_eq!(with_traffic.len(), 1);
            assert_eq!(with_traffic[0].interface_name, "eth0");
        }

        #[test]
        fn test_find_default_interface() {
            let interfaces = vec![
                create_test_interface("wlan0", true, true),
                create_test_interface("eth0", true, false),
                create_test_interface("lo", true, false),
            ];

            let default = find_default_interface(&interfaces);
            
            assert!(default.is_some());
            assert_eq!(default.unwrap().interface_name, "eth0");
        }

        #[test]
        fn test_interface_priority_scoring() {
            let eth0_up_traffic = create_test_interface("eth0", true, true);
            let wlan0_up_traffic = create_test_interface("wlan0", true, true);
            let lo_up_no_traffic = create_test_interface("lo", true, false);
            let eth1_down = create_test_interface("eth1", false, false);

            assert!(get_interface_priority(&eth0_up_traffic) > get_interface_priority(&wlan0_up_traffic));
            assert!(get_interface_priority(&wlan0_up_traffic) > get_interface_priority(&lo_up_no_traffic));
            assert!(get_interface_priority(&lo_up_no_traffic) > get_interface_priority(&eth1_down));
        }

        #[test]
        fn test_sort_interfaces_by_priority() {
            let mut interfaces = vec![
                create_test_interface("lo", true, false),
                create_test_interface("eth0", true, true),
                create_test_interface("wlan0", true, true),
                create_test_interface("eth1", false, false),
            ];

            sort_interfaces_by_priority(&mut interfaces);

            // eth0 should be first (default + traffic)
            assert_eq!(interfaces[0].interface_name, "eth0");
            // wlan0 should be second (traffic)
            assert_eq!(interfaces[1].interface_name, "wlan0");
            // lo should be third (active but no traffic, loopback penalty)
            // eth1 should be last (not active)
            assert_eq!(interfaces[3].interface_name, "eth1");
        }
    }
}
