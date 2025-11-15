//! Display module for CLI output formatting and terminal control
//!
//! This module provides display functionality for the CLI, including:
//! - Terminal control and ANSI sequences (CLI-only)
//! - In-place display updates
//! - Scrolling display mode
//! - Display mode selection and fallback

// Error types that are available regardless of feature flags
pub mod error;
pub use error::DisplayError;

// Trait definitions that can be used in both CLI and WASM contexts
pub mod traits;
pub use traits::{DisplayRenderer, ScreenBufferManager, TerminalControl};

// WASM-safe stub implementations (also used as placeholders for CLI during development)
pub mod wasm_stubs;

#[cfg(target_arch = "wasm32")]
pub use wasm_stubs::*;

// CLI-specific modules
#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub mod terminal_controller;

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub mod signal_handler;

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub mod display_manager;

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub mod in_place_renderer;

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub mod screen_buffer;

// Re-export CLI-specific types when available
#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub use terminal_controller::{TerminalCapabilities, TerminalController, TerminalState};

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub use signal_handler::{install_panic_hook, SignalHandler, SimpleSignalHandler};

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub use display_manager::DisplayManager;

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub use screen_buffer::{BufferDiff, BufferStats, ScreenBuffer};

#[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
pub use in_place_renderer::{InPlaceConfig, InPlaceRenderer, InPlaceStats};

// Always export these types from WASM stubs for consistency
pub use wasm_stubs::{DisplayConfig, DisplayMode, DisplayState};

// Tests for conditional compilation
#[cfg(test)]
mod tests;

// Integration tests for display system
#[cfg(test)]
mod integration_tests;
