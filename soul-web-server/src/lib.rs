// Soul Collector Web Server Library
// Provides HTTP/WebSocket server for system metrics

pub mod config;
pub mod error;
pub mod metrics;
pub mod server;

// Re-export commonly used types
pub use config::ServerConfig;
pub use error::{Result, ServerError};
