//! WASM-safe stub implementations for display functionality
//!
//! These stubs ensure that display-related code can compile for WASM targets
//! without including terminal-specific dependencies

use crate::metrics::SystemMetrics;
use super::error::{DisplayError, DisplayResult};
use super::traits::{DisplayRenderer, TerminalControl, ScreenBufferManager};

/// Display mode enumeration (WASM-safe)
#[derive(Debug, Clone, PartialEq)]
pub enum DisplayMode {
    /// In-place display mode (not supported in WASM)
    InPlace,
    /// Scrolling display mode (not supported in WASM)
    Scrolling,
    /// Auto-detect mode (not supported in WASM)
    Auto,
}

impl std::str::FromStr for DisplayMode {
    type Err = String;
    
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.to_lowercase().as_str() {
            "in-place" | "inplace" => Ok(DisplayMode::InPlace),
            "scrolling" | "scroll" => Ok(DisplayMode::Scrolling),
            "auto" => Ok(DisplayMode::Auto),
            _ => Err(format!("Invalid display mode '{}'. Valid options: in-place, scrolling, auto", s)),
        }
    }
}

/// Display configuration (WASM-safe stub)
#[derive(Debug, Clone)]
pub struct DisplayConfig {
    pub mode: DisplayMode,
    pub refresh_rate: std::time::Duration,
    pub enable_colors: bool,
    pub fallback_on_error: bool,
}

impl Default for DisplayConfig {
    fn default() -> Self {
        Self {
            mode: DisplayMode::Scrolling,
            refresh_rate: std::time::Duration::from_millis(1000),
            enable_colors: false,
            fallback_on_error: true,
        }
    }
}

/// Display state information
#[derive(Debug)]
pub struct DisplayState {
    pub current_mode: DisplayMode,
    pub is_initialized: bool,
    pub last_update: std::time::Instant,
    pub update_count: u64,
}

impl Default for DisplayState {
    fn default() -> Self {
        Self {
            current_mode: DisplayMode::Scrolling,
            is_initialized: false,
            last_update: std::time::Instant::now(),
            update_count: 0,
        }
    }
}

/// Terminal state for restoration
#[derive(Debug, Clone)]
pub struct TerminalState {
    pub cursor_visible: bool,
    pub cursor_position: (u16, u16),
    pub raw_mode_enabled: bool,
}

impl Default for TerminalState {
    fn default() -> Self {
        Self {
            cursor_visible: true,
            cursor_position: (0, 0),
            raw_mode_enabled: false,
        }
    }
}

/// Display manager stub for WASM
pub struct DisplayManager {
    config: DisplayConfig,
}

impl DisplayManager {
    /// Create a new display manager (WASM stub)
    pub fn new(config: DisplayConfig) -> DisplayResult<Self> {
        Ok(Self { config })
    }
    
    /// Get the current display mode
    pub fn display_mode(&self) -> &DisplayMode {
        &self.config.mode
    }
    
    /// Render metrics (WASM stub - does nothing)
    pub fn render(&mut self, _metrics: &SystemMetrics) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedDisplayMode(
            "Display rendering not supported in WASM environment".to_string()
        ))
    }
    
    /// Initialize display (WASM stub)
    pub fn initialize(&mut self) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedDisplayMode(
            "Display initialization not supported in WASM environment".to_string()
        ))
    }
    
    /// Cleanup display (WASM stub)
    pub fn cleanup(&mut self) -> DisplayResult<()> {
        Ok(()) // No cleanup needed for stub
    }
}

/// Terminal capabilities stub for WASM
#[derive(Debug, Clone)]
pub struct TerminalCapabilities {
    pub supports_ansi: bool,
    pub supports_cursor_control: bool,
    pub supports_colors: bool,
    pub terminal_size: (u16, u16),
}

impl Default for TerminalCapabilities {
    fn default() -> Self {
        Self {
            supports_ansi: false,
            supports_cursor_control: false,
            supports_colors: false,
            terminal_size: (80, 24),
        }
    }
}

/// Terminal controller stub for WASM
pub struct TerminalController {
    capabilities: TerminalCapabilities,
}

impl TerminalController {
    /// Create a new terminal controller (WASM stub)
    pub fn new() -> DisplayResult<Self> {
        Ok(Self {
            capabilities: TerminalCapabilities::default(),
        })
    }
    
    /// Get terminal capabilities
    pub fn capabilities(&self) -> &TerminalCapabilities {
        &self.capabilities
    }
}

impl TerminalControl for TerminalController {
    /// Move cursor (WASM stub - not supported)
    fn move_cursor_to(&mut self, _row: u16, _col: u16) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedTerminal(
            "Cursor control not supported in WASM environment".to_string()
        ))
    }
    
    /// Clear screen (WASM stub - not supported)
    fn clear_screen(&mut self) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedTerminal(
            "Screen clearing not supported in WASM environment".to_string()
        ))
    }
    
    /// Hide cursor (WASM stub - not supported)
    fn hide_cursor(&mut self) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedTerminal(
            "Cursor control not supported in WASM environment".to_string()
        ))
    }
    
    /// Show cursor (WASM stub - not supported)
    fn show_cursor(&mut self) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedTerminal(
            "Cursor control not supported in WASM environment".to_string()
        ))
    }
    
    /// Get terminal size (WASM stub)
    fn terminal_size(&self) -> DisplayResult<(u16, u16)> {
        Ok(self.capabilities.terminal_size)
    }
    
    /// Check ANSI support (WASM stub - always false)
    fn supports_ansi(&self) -> bool {
        self.capabilities.supports_ansi
    }
    
    /// Check cursor control support (WASM stub - always false)
    fn supports_cursor_control(&self) -> bool {
        self.capabilities.supports_cursor_control
    }
    
    /// Check color support (WASM stub - always false)
    fn supports_colors(&self) -> bool {
        self.capabilities.supports_colors
    }
}

/// In-place renderer stub for WASM
pub struct InPlaceRenderer {
    initialized: bool,
}

impl Default for InPlaceRenderer {
    fn default() -> Self {
        Self::new()
    }
}

impl InPlaceRenderer {
    /// Create a new in-place renderer (WASM stub)
    pub fn new() -> Self {
        Self { initialized: false }
    }
}

impl DisplayRenderer for InPlaceRenderer {
    fn render(&mut self, _metrics: &SystemMetrics) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedDisplayMode(
            "In-place rendering not supported in WASM environment".to_string()
        ))
    }
    
    fn initialize(&mut self) -> DisplayResult<()> {
        Err(DisplayError::UnsupportedDisplayMode(
            "Display initialization not supported in WASM environment".to_string()
        ))
    }
    
    fn cleanup(&mut self) -> DisplayResult<()> {
        Ok(()) // No cleanup needed for stub
    }
    
    fn is_initialized(&self) -> bool {
        self.initialized
    }
}

/// Screen buffer stub for WASM
pub struct ScreenBuffer {
    width: u16,
    height: u16,
}

impl ScreenBuffer {
    /// Create a new screen buffer (WASM stub)
    pub fn new(width: u16, height: u16) -> Self {
        Self { width, height }
    }
}

impl ScreenBufferManager for ScreenBuffer {
    /// Update buffer content (WASM stub - does nothing)
    fn update_content(&mut self, _content: &str) -> DisplayResult<()> {
        Ok(()) // Stub implementation
    }
    
    /// Get changed lines (WASM stub - returns empty)
    fn get_changed_lines(&self) -> Vec<(usize, String)> {
        Vec::new()
    }
    
    /// Clear buffer (WASM stub - does nothing)
    fn clear(&mut self) {
        // Stub implementation
    }
    
    /// Resize buffer (WASM stub)
    fn resize(&mut self, width: u16, height: u16) {
        self.width = width;
        self.height = height;
    }
    
    /// Get buffer dimensions
    fn dimensions(&self) -> (u16, u16) {
        (self.width, self.height)
    }
}