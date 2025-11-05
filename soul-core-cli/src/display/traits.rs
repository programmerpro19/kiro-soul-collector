//! Display trait definitions
//!
//! Trait definitions for display renderers that can be used in both CLI and WASM contexts

use crate::metrics::SystemMetrics;
use super::error::DisplayResult;

/// Trait for display renderers that can render system metrics
pub trait DisplayRenderer {
    /// Render the given metrics to the display
    fn render(&mut self, metrics: &SystemMetrics) -> DisplayResult<()>;
    
    /// Initialize the display renderer
    fn initialize(&mut self) -> DisplayResult<()>;
    
    /// Clean up the display renderer
    fn cleanup(&mut self) -> DisplayResult<()>;
    
    /// Check if the renderer is initialized
    fn is_initialized(&self) -> bool;
}

/// Trait for terminal control operations (CLI-only)
pub trait TerminalControl {
    /// Move cursor to specified position
    fn move_cursor_to(&mut self, row: u16, col: u16) -> DisplayResult<()>;
    
    /// Clear the entire screen
    fn clear_screen(&mut self) -> DisplayResult<()>;
    
    /// Hide the cursor
    fn hide_cursor(&mut self) -> DisplayResult<()>;
    
    /// Show the cursor
    fn show_cursor(&mut self) -> DisplayResult<()>;
    
    /// Get terminal size
    fn terminal_size(&self) -> DisplayResult<(u16, u16)>;
    
    /// Check if terminal supports ANSI sequences
    fn supports_ansi(&self) -> bool;
    
    /// Check if terminal supports cursor control
    fn supports_cursor_control(&self) -> bool;
    
    /// Check if terminal supports colors
    fn supports_colors(&self) -> bool;
}

/// Trait for screen buffer management
pub trait ScreenBufferManager {
    /// Update buffer content
    fn update_content(&mut self, content: &str) -> DisplayResult<()>;
    
    /// Get changed lines since last update
    fn get_changed_lines(&self) -> Vec<(usize, String)>;
    
    /// Clear the buffer
    fn clear(&mut self);
    
    /// Resize the buffer
    fn resize(&mut self, width: u16, height: u16);
    
    /// Get buffer dimensions
    fn dimensions(&self) -> (u16, u16);
}