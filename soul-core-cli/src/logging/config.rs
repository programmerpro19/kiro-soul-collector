//! Logging Configuration Management
//!
//! Handles loading and saving of logging configuration.

use super::{LogConfig, LogFormat, LogLevel, RotationConfig};
use crate::SoulCollectorError;
use std::fs;
use std::path::Path;

/// Load logging configuration from file
pub fn load_config(config_path: &str) -> Result<LogConfig, SoulCollectorError> {
    let path = Path::new(config_path);

    if !path.exists() {
        // Return default config if file doesn't exist
        return Ok(LogConfig::default());
    }

    let content = fs::read_to_string(path).map_err(|e| {
        SoulCollectorError::SystemMetricsError(format!(
            "Failed to read config file {}: {}",
            config_path, e
        ))
    })?;

    let config: LogConfig = serde_json::from_str(&content).map_err(|e| {
        SoulCollectorError::SerializationError(format!(
            "Failed to parse config file {}: {}",
            config_path, e
        ))
    })?;

    validate_config(&config)?;

    Ok(config)
}

/// Save logging configuration to file
pub fn save_config(config: &LogConfig, config_path: &str) -> Result<(), SoulCollectorError> {
    validate_config(config)?;

    let content = serde_json::to_string_pretty(config).map_err(|e| {
        SoulCollectorError::SerializationError(format!("Failed to serialize config: {}", e))
    })?;

    // Create parent directory if it doesn't exist
    if let Some(parent) = Path::new(config_path).parent() {
        fs::create_dir_all(parent).map_err(|e| {
            SoulCollectorError::SystemMetricsError(format!(
                "Failed to create config directory {}: {}",
                parent.display(),
                e
            ))
        })?;
    }

    fs::write(config_path, content).map_err(|e| {
        SoulCollectorError::SystemMetricsError(format!(
            "Failed to write config file {}: {}",
            config_path, e
        ))
    })?;

    Ok(())
}

/// Validate logging configuration
pub fn validate_config(config: &LogConfig) -> Result<(), SoulCollectorError> {
    if config.rotation.max_size_mb == 0 {
        return Err(SoulCollectorError::ProcessingError(
            "Max log size must be greater than 0".to_string(),
        ));
    }

    if config.rotation.max_files == 0 {
        return Err(SoulCollectorError::ProcessingError(
            "Max log files must be greater than 0".to_string(),
        ));
    }

    // Validate output path if specified
    if let Some(ref path) = config.output_path {
        if let Some(parent) = Path::new(path).parent() {
            if !parent.exists() {
                // Try to create the directory
                fs::create_dir_all(parent).map_err(|e| {
                    SoulCollectorError::SystemMetricsError(format!(
                        "Cannot create log directory {}: {}",
                        parent.display(),
                        e
                    ))
                })?;
            }
        }
    }

    Ok(())
}

/// Create default configuration for CLI usage
pub fn create_cli_config(output_file: Option<&str>) -> LogConfig {
    LogConfig {
        output_path: output_file.map(|s| s.to_string()),
        format: LogFormat::Json,
        rotation: RotationConfig {
            max_size_mb: 10,
            max_files: 5,
            rotate_daily: false,
        },
        level: LogLevel::Info,
    }
}

/// Create default configuration for WASM usage
pub fn create_wasm_config() -> LogConfig {
    LogConfig {
        output_path: None, // WASM logs to console
        format: LogFormat::Json,
        rotation: RotationConfig {
            max_size_mb: 1, // Smaller for WASM
            max_files: 3,
            rotate_daily: false,
        },
        level: LogLevel::Info,
    }
}

/// Get default log file path based on system
pub fn get_default_log_path() -> Result<String, SoulCollectorError> {
    let home_dir = dirs::home_dir().ok_or_else(|| {
        SoulCollectorError::SystemMetricsError("Cannot determine home directory".to_string())
    })?;

    let log_dir = home_dir.join(".soul-collector").join("logs");

    // Create log directory if it doesn't exist
    fs::create_dir_all(&log_dir).map_err(|e| {
        SoulCollectorError::SystemMetricsError(format!(
            "Failed to create log directory {}: {}",
            log_dir.display(),
            e
        ))
    })?;

    let log_file = log_dir.join("soul-collector.log");

    Ok(log_file.to_string_lossy().to_string())
}
