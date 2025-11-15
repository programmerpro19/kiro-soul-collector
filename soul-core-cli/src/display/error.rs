//! Display error types
//!
//! Error types for display operations that are available in both CLI and WASM contexts

use thiserror::Error;

/// Errors that can occur during display operations
#[derive(Debug, Error)]
pub enum DisplayError {
    #[error("Terminal does not support required capabilities: {0}")]
    UnsupportedTerminal(String),

    #[error("Failed to write to terminal: {0}")]
    TerminalWriteError(#[from] std::io::Error),

    #[error("Display buffer overflow: content too large for terminal")]
    BufferOverflow,

    #[error("Terminal resize detected, reinitializing display")]
    TerminalResized,

    #[error("Display mode not supported in current environment: {0}")]
    UnsupportedDisplayMode(String),

    #[error("Display initialization failed: {0}")]
    InitializationFailed(String),

    #[error("Display cleanup failed: {0}")]
    CleanupFailed(String),

    #[error("Signal handling error: {0}")]
    SignalHandlingError(String),

    #[error("Terminal capability detection failed: {0}")]
    CapabilityDetectionFailed(String),

    #[error("Screen buffer operation failed: {0}")]
    ScreenBufferError(String),

    #[error("Cursor control operation failed: {0}")]
    CursorControlError(String),

    #[error("Terminal state restoration failed: {0}")]
    StateRestorationFailed(String),

    #[error("Display not initialized")]
    DisplayNotInitialized,
}

/// Result type for display operations
pub type DisplayResult<T> = Result<T, DisplayError>;
