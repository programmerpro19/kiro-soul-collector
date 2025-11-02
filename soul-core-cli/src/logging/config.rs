//! Logging Configuration Management
//! 
//! Handles loading and saving of logging configuration.

use crate::SoulCollectorError;
use super::LogConfig;

/// Load logging configuration from file
pub fn load_config(config_path: &str) -> Result<LogConfig, SoulCollectorError> {
    // Implementation will be added in task 4.2
    Ok(LogConfig::default())
}

/// Save logging configuration to file
pub fn save_config(config: &LogConfig, config_path: &str) -> Result<(), SoulCollectorError> {
    // Implementation will be added in task 4.2
    Ok(())
}

/// Validate logging configuration
pub fn validate_config(config: &LogConfig) -> Result<(), SoulCollectorError> {
    if config.rotation.max_size_mb == 0 {
        return Err(SoulCollectorError::ProcessingError(
            "Max log size must be greater than 0".to_string()
        ));
    }
    
    if config.rotation.max_files == 0 {
        return Err(SoulCollectorError::ProcessingError(
            "Max log files must be greater than 0".to_string()
        ));
    }
    
    Ok(())
}