//! Display Manager for coordinating between metrics collection and display rendering
//!
//! The DisplayManager provides a pluggable architecture where different rendering strategies
//! can be selected at runtime based on terminal capabilities and user preferences.

use std::time::Instant;
use crate::metrics::SystemMetrics;
use super::error::{DisplayError, DisplayResult};
use super::traits::DisplayRenderer;
use super::{DisplayConfig, DisplayMode, DisplayState, TerminalController, TerminalCapabilities};

/// Display Manager coordinates between metrics collection and display rendering
pub struct DisplayManager {
    renderer: Box<dyn DisplayRenderer>,
    terminal_controller: TerminalController,
    config: DisplayConfig,
    state: DisplayState,
}

impl DisplayManager {
    /// Create a new DisplayManager with the specified configuration
    pub fn new(config: DisplayConfig) -> DisplayResult<Self> {
        let terminal_controller = TerminalController::new()?;
        let capabilities = terminal_controller.capabilities();
        
        // Determine the actual display mode based on configuration and capabilities
        let actual_mode = Self::determine_display_mode(&config.mode, capabilities)?;
        
        // Create the appropriate renderer based on the determined mode
        let renderer = Self::create_renderer(&actual_mode, &terminal_controller)?;
        
        let state = DisplayState {
            current_mode: actual_mode,
            is_initialized: false,
            last_update: Instant::now(),
            update_count: 0,
        };
        
        Ok(Self {
            renderer,
            terminal_controller,
            config,
            state,
        })
    }
    
    /// Create a DisplayManager with auto-detection of the best display mode
    pub fn with_auto_detection() -> DisplayResult<Self> {
        let config = DisplayConfig {
            mode: DisplayMode::Auto,
            ..Default::default()
        };
        Self::new(config)
    }
    
    /// Get the current display mode
    pub fn display_mode(&self) -> &DisplayMode {
        &self.state.current_mode
    }
    
    /// Get the display configuration
    pub fn config(&self) -> &DisplayConfig {
        &self.config
    }
    
    /// Get the current display state
    pub fn state(&self) -> &DisplayState {
        &self.state
    }
    
    /// Get comprehensive terminal information
    pub fn terminal_info(&self) -> super::terminal_controller::TerminalInfo {
        self.terminal_controller.get_terminal_info()
    }
    
    /// Get terminal capabilities
    pub fn terminal_capabilities(&self) -> &TerminalCapabilities {
        self.terminal_controller.capabilities()
    }
    
    /// Initialize the display manager and its renderer
    pub fn initialize(&mut self) -> DisplayResult<()> {
        if self.state.is_initialized {
            return Ok(());
        }
        
        // Initialize the renderer
        match self.renderer.initialize() {
            Ok(()) => {},
            Err(e) => {
                if self.config.fallback_on_error {
                    // Try to fall back to scrolling mode
                    if let Ok(fallback_renderer) = Self::create_scrolling_renderer() {
                        self.renderer = fallback_renderer;
                        self.state.current_mode = DisplayMode::Scrolling;
                        self.renderer.initialize()?;
                    } else {
                        return Err(e);
                    }
                } else {
                    return Err(e);
                }
            }
        }
        
        self.state.is_initialized = true;
        Ok(())
    }
    
    /// Render system metrics using the current renderer
    pub fn render(&mut self, metrics: &SystemMetrics) -> DisplayResult<()> {
        if !self.state.is_initialized {
            return Err(DisplayError::DisplayNotInitialized);
        }
        
        // Check if enough time has passed since last update
        let now = Instant::now();
        if now.duration_since(self.state.last_update) < self.config.refresh_rate {
            return Ok(());
        }
        
        // Check for terminal resize before rendering
        if let Ok(Some(_new_size)) = self.terminal_controller.check_resize() {
            // Terminal was resized, the renderer will handle this in its render method
        }
        
        // Attempt to render with error handling and fallback
        let render_result = self.renderer.render(metrics);
        
        match render_result {
            Ok(()) => {
                self.state.last_update = now;
                self.state.update_count += 1;
                Ok(())
            }
            Err(e) => {
                if self.config.fallback_on_error && self.state.current_mode != DisplayMode::Scrolling {
                    // Try to fall back to scrolling mode
                    if let Ok(fallback_renderer) = Self::create_scrolling_renderer() {
                        self.renderer = fallback_renderer;
                        self.state.current_mode = DisplayMode::Scrolling;
                        
                        // Try to initialize and render with fallback
                        self.renderer.initialize()?;
                        let fallback_result = self.renderer.render(metrics);
                        
                        if fallback_result.is_ok() {
                            self.state.last_update = now;
                            self.state.update_count += 1;
                        }
                        
                        return fallback_result;
                    }
                }
                Err(e)
            }
        }
    }
    
    /// Clean up the display manager and its renderer
    pub fn cleanup(&mut self) -> DisplayResult<()> {
        if !self.state.is_initialized {
            return Ok(());
        }
        
        let result = self.renderer.cleanup();
        self.state.is_initialized = false;
        result
    }
    
    /// Switch to a different display mode
    pub fn switch_mode(&mut self, new_mode: DisplayMode) -> DisplayResult<()> {
        if new_mode == self.state.current_mode {
            return Ok(());
        }
        
        // Clean up current renderer
        if self.state.is_initialized {
            self.renderer.cleanup()?;
        }
        
        // Determine actual mode based on capabilities
        let capabilities = self.terminal_controller.capabilities();
        let actual_mode = Self::determine_display_mode(&new_mode, capabilities)?;
        
        // Create new renderer
        self.renderer = Self::create_renderer(&actual_mode, &self.terminal_controller)?;
        self.state.current_mode = actual_mode;
        self.state.is_initialized = false;
        
        // Initialize new renderer
        self.initialize()
    }
    
    /// Determine the actual display mode based on configuration and terminal capabilities
    fn determine_display_mode(
        requested_mode: &DisplayMode,
        capabilities: &TerminalCapabilities,
    ) -> DisplayResult<DisplayMode> {
        match requested_mode {
            DisplayMode::InPlace => {
                if capabilities.supports_ansi && capabilities.supports_cursor_control {
                    Ok(DisplayMode::InPlace)
                } else {
                    // Fall back to scrolling if terminal doesn't support in-place
                    Ok(DisplayMode::Scrolling)
                }
            }
            DisplayMode::Scrolling => Ok(DisplayMode::Scrolling),
            DisplayMode::Auto => {
                // Enhanced auto-detection based on comprehensive capabilities
                Self::auto_detect_best_mode(capabilities)
            }
        }
    }
    
    /// Enhanced auto-detection of the best display mode
    fn auto_detect_best_mode(capabilities: &TerminalCapabilities) -> DisplayResult<DisplayMode> {
        // Basic requirements for in-place mode
        if !capabilities.supports_ansi || !capabilities.supports_cursor_control {
            return Ok(DisplayMode::Scrolling);
        }
        
        // Check terminal size - very small terminals work better with scrolling
        let (width, height) = capabilities.terminal_size;
        if width < 40 || height < 10 {
            return Ok(DisplayMode::Scrolling);
        }
        
        // Check if alternate screen is supported for better in-place experience
        if capabilities.supports_alternate_screen {
            return Ok(DisplayMode::InPlace);
        }
        
        // Default to in-place if basic requirements are met
        Ok(DisplayMode::InPlace)
    }
    
    /// Create the appropriate renderer based on display mode
    fn create_renderer(
        mode: &DisplayMode,
        _terminal_controller: &TerminalController,
    ) -> DisplayResult<Box<dyn DisplayRenderer>> {
        match mode {
            DisplayMode::InPlace => {
                // Import InPlaceRenderer when it's implemented
                use super::InPlaceRenderer;
                Ok(Box::new(InPlaceRenderer::new()?))
            }
            DisplayMode::Scrolling => Self::create_scrolling_renderer(),
            DisplayMode::Auto => {
                // This should not happen as Auto mode should be resolved by determine_display_mode
                Err(DisplayError::UnsupportedDisplayMode(
                    "Auto mode should be resolved before creating renderer".to_string(),
                ))
            }
        }
    }
    
    /// Create a scrolling renderer (fallback implementation)
    fn create_scrolling_renderer() -> DisplayResult<Box<dyn DisplayRenderer>> {
        Ok(Box::new(ScrollingRenderer::new()))
    }
}

/// Scrolling renderer implementation (fallback mode)
struct ScrollingRenderer {
    initialized: bool,
}

impl ScrollingRenderer {
    fn new() -> Self {
        Self { initialized: false }
    }
}

impl DisplayRenderer for ScrollingRenderer {
    fn render(&mut self, metrics: &SystemMetrics) -> DisplayResult<()> {
        if !self.initialized {
            return Err(DisplayError::DisplayNotInitialized);
        }
        
        // Simple scrolling output - just print metrics to stdout
        println!("{}", format_metrics_for_scrolling(metrics));
        Ok(())
    }
    
    fn initialize(&mut self) -> DisplayResult<()> {
        self.initialized = true;
        println!("Soul Collector - Scrolling Display Mode");
        println!("Press Ctrl+C to exit");
        println!();
        Ok(())
    }
    
    fn cleanup(&mut self) -> DisplayResult<()> {
        if self.initialized {
            println!("\nDisplay cleanup complete.");
        }
        self.initialized = false;
        Ok(())
    }
    
    fn is_initialized(&self) -> bool {
        self.initialized
    }
}

/// Format metrics for scrolling display output
fn format_metrics_for_scrolling(metrics: &SystemMetrics) -> String {
    use std::fmt::Write;
    
    let mut output = String::new();
    
    // Add timestamp
    writeln!(output, "=== System Metrics - {} ===", 
        chrono::DateTime::from_timestamp(metrics.timestamp as i64, 0)
            .map(|dt| dt.format("%Y-%m-%d %H:%M:%S").to_string())
            .unwrap_or_else(|| "Unknown".to_string())
    ).unwrap();
    
    // CPU metrics
    if !metrics.cpu_usage.is_empty() {
        writeln!(output, "CPU Usage:").unwrap();
        for (i, usage) in metrics.cpu_usage.iter().enumerate() {
            writeln!(output, "  Core {}: {:.1}%", i, usage).unwrap();
        }
    }
    
    // Memory metrics
    let memory_used_mb = metrics.memory.used / (1024 * 1024);
    let memory_total_mb = metrics.memory.total / (1024 * 1024);
    writeln!(output, "Memory: {:.1}% ({} MB / {} MB)", 
        metrics.memory.usage_percentage,
        memory_used_mb,
        memory_total_mb
    ).unwrap();
    
    // Disk metrics
    if !metrics.disk.is_empty() {
        writeln!(output, "Disk Usage:").unwrap();
        for disk in &metrics.disk {
            let used_gb = disk.used_space / (1024 * 1024 * 1024);
            let total_gb = disk.total_space / (1024 * 1024 * 1024);
            writeln!(output, "  {}: {:.1}% ({} GB / {} GB)", 
                disk.mount_point,
                disk.usage_percentage,
                used_gb,
                total_gb
            ).unwrap();
        }
    }
    
    // Network metrics
    if !metrics.network.is_empty() {
        let total_rx = metrics.network.iter().map(|n| n.bytes_received).sum::<u64>();
        let total_tx = metrics.network.iter().map(|n| n.bytes_transmitted).sum::<u64>();
        let rx_mbps = total_rx as f64 / (1024.0 * 1024.0);
        let tx_mbps = total_tx as f64 / (1024.0 * 1024.0);
        writeln!(output, "Network: ↓ {:.1} MB ↑ {:.1} MB", rx_mbps, tx_mbps).unwrap();
    }
    
    writeln!(output).unwrap(); // Empty line separator
    
    output
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::metrics::*;
    
    fn create_test_metrics() -> SystemMetrics {
        use crate::metrics::*;
        
        SystemMetrics {
            timestamp: 1234567890,
            metadata: MetricsMetadata {
                collection_time_ms: 10.0,
                metrics_count: 5,
                library_version: "0.1.0".to_string(),
                platform: "test".to_string(),
                collection_interval_ms: None,
                server_version: None,
                data_freshness_ms: None,
            },
            cpu_usage: vec![25.5, 30.2, 15.8, 45.1],
            memory: MemoryMetrics {
                total: 16384 * 1024 * 1024, // 16GB in bytes
                used: 8192 * 1024 * 1024,   // 8GB in bytes
                available: 8192 * 1024 * 1024, // 8GB in bytes
                free: 8192 * 1024 * 1024,   // 8GB in bytes
                swap_total: 0,
                swap_used: 0,
                swap_free: 0,
                usage_percentage: 50.0,
            },
            disk: vec![
                DiskMetrics {
                    name: "/dev/sda1".to_string(),
                    mount_point: "/".to_string(),
                    total_space: 500 * 1024 * 1024 * 1024, // 500GB in bytes
                    used_space: 250 * 1024 * 1024 * 1024,  // 250GB in bytes
                    available_space: 250 * 1024 * 1024 * 1024, // 250GB in bytes
                    file_system: "ext4".to_string(),
                    read_bytes: 0,
                    write_bytes: 0,
                    usage_percentage: 50.0,
                    is_removable: false,
                }
            ],
            network: vec![
                NetworkMetrics {
                    interface_name: "eth0".to_string(),
                    bytes_received: 10 * 1024 * 1024, // 10MB
                    bytes_transmitted: 2 * 1024 * 1024, // 2MB
                    bytes_received_per_sec: 10240, // 10KB/s
                    bytes_transmitted_per_sec: 2048, // 2KB/s
                    packets_received: 1000,
                    packets_transmitted: 500,
                    errors_received: 0,
                    errors_transmitted: 0,
                    is_up: true,
                    speed_bps: Some(1_000_000_000), // 1Gbps
                }
            ],
            gpu: None,
            system_info: SystemInfo {
                os_name: "Test OS".to_string(),
                os_version: "1.0".to_string(),
                kernel_version: "1.0.0".to_string(),
                hostname: "test-host".to_string(),
                uptime: 3600,
                boot_time: 1234567890 - 3600,
                cpu_count: 4,
                cpu_arch: "x86_64".to_string(),
                process_count: 100,
                load_average: Some([1.0, 1.5, 2.0]),
                temperature: Some(45.0),
                battery_level: None,
            },
            #[cfg(not(target_arch = "wasm32"))]
            processes: None,
        }
    }
    
    #[test]
    fn test_display_mode_determination() {
        let capabilities_with_ansi = TerminalCapabilities {
            supports_ansi: true,
            supports_cursor_control: true,
            supports_colors: true,
            terminal_size: (80, 24),
            supports_alternate_screen: true,
        };
        
        let capabilities_without_ansi = TerminalCapabilities {
            supports_ansi: false,
            supports_cursor_control: false,
            supports_colors: false,
            terminal_size: (80, 24),
            supports_alternate_screen: false,
        };
        
        // Test InPlace mode with capable terminal
        assert_eq!(
            DisplayManager::determine_display_mode(&DisplayMode::InPlace, &capabilities_with_ansi).unwrap(),
            DisplayMode::InPlace
        );
        
        // Test InPlace mode with incapable terminal (should fall back)
        assert_eq!(
            DisplayManager::determine_display_mode(&DisplayMode::InPlace, &capabilities_without_ansi).unwrap(),
            DisplayMode::Scrolling
        );
        
        // Test Scrolling mode (should always work)
        assert_eq!(
            DisplayManager::determine_display_mode(&DisplayMode::Scrolling, &capabilities_with_ansi).unwrap(),
            DisplayMode::Scrolling
        );
        
        // Test Auto mode with capable terminal
        assert_eq!(
            DisplayManager::determine_display_mode(&DisplayMode::Auto, &capabilities_with_ansi).unwrap(),
            DisplayMode::InPlace
        );
        
        // Test Auto mode with incapable terminal
        assert_eq!(
            DisplayManager::determine_display_mode(&DisplayMode::Auto, &capabilities_without_ansi).unwrap(),
            DisplayMode::Scrolling
        );
    }
    
    #[test]
    fn test_enhanced_auto_detection() {
        // Test very small terminal - should prefer scrolling
        let small_terminal_caps = TerminalCapabilities {
            supports_ansi: true,
            supports_cursor_control: true,
            supports_colors: true,
            terminal_size: (30, 8), // Very small
            supports_alternate_screen: true,
        };
        
        assert_eq!(
            DisplayManager::auto_detect_best_mode(&small_terminal_caps).unwrap(),
            DisplayMode::Scrolling
        );
        
        // Test normal terminal with alternate screen - should prefer in-place
        let normal_terminal_caps = TerminalCapabilities {
            supports_ansi: true,
            supports_cursor_control: true,
            supports_colors: true,
            terminal_size: (80, 24),
            supports_alternate_screen: true,
        };
        
        assert_eq!(
            DisplayManager::auto_detect_best_mode(&normal_terminal_caps).unwrap(),
            DisplayMode::InPlace
        );
        
        // Test terminal without alternate screen but with basic capabilities
        let basic_terminal_caps = TerminalCapabilities {
            supports_ansi: true,
            supports_cursor_control: true,
            supports_colors: true,
            terminal_size: (80, 24),
            supports_alternate_screen: false,
        };
        
        assert_eq!(
            DisplayManager::auto_detect_best_mode(&basic_terminal_caps).unwrap(),
            DisplayMode::InPlace
        );
    }
    
    #[test]
    fn test_scrolling_renderer() {
        let mut renderer = ScrollingRenderer::new();
        
        // Test initial state
        assert!(!renderer.is_initialized());
        
        // Test initialization
        assert!(renderer.initialize().is_ok());
        assert!(renderer.is_initialized());
        
        // Test rendering
        let metrics = create_test_metrics();
        assert!(renderer.render(&metrics).is_ok());
        
        // Test cleanup
        assert!(renderer.cleanup().is_ok());
        assert!(!renderer.is_initialized());
    }
    
    #[test]
    fn test_format_metrics_for_scrolling() {
        let metrics = create_test_metrics();
        let formatted = format_metrics_for_scrolling(&metrics);
        
        // Check that output contains expected sections
        assert!(formatted.contains("System Metrics"));
        assert!(formatted.contains("CPU Usage:"));
        assert!(formatted.contains("Memory:"));
        assert!(formatted.contains("Disk Usage:"));
        assert!(formatted.contains("Network:"));
        
        // Check specific values
        assert!(formatted.contains("Core 0: 25.5%"));
        assert!(formatted.contains("Memory: 50.0%"));
        assert!(formatted.contains("/: 50.0%"));
        assert!(formatted.contains("↓ 10.0 MB ↑ 2.0 MB")); // Updated to match actual format
    }
}