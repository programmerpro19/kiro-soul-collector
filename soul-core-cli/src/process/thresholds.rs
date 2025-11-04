//! Resource Threshold Management
//!
//! Manages configurable thresholds for resource usage alerts.

use super::ResourceThreshold;
use crate::SoulCollectorError;
use std::fs;
use std::path::Path;

/// Load thresholds from configuration file
pub fn load_thresholds_from_config(
    config_path: &str,
) -> Result<ResourceThreshold, SoulCollectorError> {
    if !Path::new(config_path).exists() {
        // If config file doesn't exist, return default thresholds
        return Ok(ResourceThreshold::default());
    }

    let config_content = fs::read_to_string(config_path).map_err(|e| {
        SoulCollectorError::ProcessingError(format!(
            "Failed to read threshold config file '{}': {}",
            config_path, e
        ))
    })?;

    let thresholds: ResourceThreshold = serde_json::from_str(&config_content).map_err(|e| {
        SoulCollectorError::SerializationError(format!("Failed to parse threshold config: {}", e))
    })?;

    // Validate loaded thresholds
    validate_thresholds(&thresholds)?;

    Ok(thresholds)
}

/// Save thresholds to configuration file
pub fn save_thresholds_to_config(
    thresholds: &ResourceThreshold,
    config_path: &str,
) -> Result<(), SoulCollectorError> {
    // Validate thresholds before saving
    validate_thresholds(thresholds)?;

    // Create parent directory if it doesn't exist
    if let Some(parent) = Path::new(config_path).parent() {
        fs::create_dir_all(parent).map_err(|e| {
            SoulCollectorError::ProcessingError(format!("Failed to create config directory: {}", e))
        })?;
    }

    let config_json = serde_json::to_string_pretty(thresholds).map_err(|e| {
        SoulCollectorError::SerializationError(format!("Failed to serialize thresholds: {}", e))
    })?;

    fs::write(config_path, config_json).map_err(|e| {
        SoulCollectorError::ProcessingError(format!(
            "Failed to write threshold config file '{}': {}",
            config_path, e
        ))
    })?;

    Ok(())
}

/// Validate threshold values
pub fn validate_thresholds(thresholds: &ResourceThreshold) -> Result<(), SoulCollectorError> {
    if thresholds.cpu_threshold < 0.0 || thresholds.cpu_threshold > 100.0 {
        return Err(SoulCollectorError::ProcessingError(
            "CPU threshold must be between 0 and 100".to_string(),
        ));
    }

    if thresholds.memory_threshold < 0.0 || thresholds.memory_threshold > 100.0 {
        return Err(SoulCollectorError::ProcessingError(
            "Memory threshold must be between 0 and 100".to_string(),
        ));
    }

    if thresholds.disk_threshold < 0.0 || thresholds.disk_threshold > 100.0 {
        return Err(SoulCollectorError::ProcessingError(
            "Disk threshold must be between 0 and 100".to_string(),
        ));
    }

    if thresholds.alert_cooldown_seconds == 0 {
        return Err(SoulCollectorError::ProcessingError(
            "Alert cooldown must be greater than 0 seconds".to_string(),
        ));
    }

    if thresholds.max_alerts_history == 0 {
        return Err(SoulCollectorError::ProcessingError(
            "Max alerts history must be greater than 0".to_string(),
        ));
    }

    Ok(())
}

/// CLI threshold arguments structure
#[derive(Debug, Clone)]
pub struct ThresholdArgs {
    pub cpu_threshold: Option<f32>,
    pub memory_threshold: Option<f32>,
    pub disk_threshold: Option<f32>,
    pub monitor_cpu: Option<bool>,
    pub monitor_memory: Option<bool>,
    pub monitor_disk: Option<bool>,
    pub alert_cooldown_seconds: Option<u64>,
    pub max_alerts_history: Option<usize>,
}

/// Create thresholds from CLI arguments
pub fn create_thresholds_from_args(args: &ThresholdArgs) -> ResourceThreshold {
    let mut thresholds = ResourceThreshold::default();

    if let Some(cpu) = args.cpu_threshold {
        thresholds.cpu_threshold = cpu;
    }

    if let Some(memory) = args.memory_threshold {
        thresholds.memory_threshold = memory;
    }

    if let Some(disk) = args.disk_threshold {
        thresholds.disk_threshold = disk;
    }

    if let Some(monitor_cpu) = args.monitor_cpu {
        thresholds.monitor_cpu = monitor_cpu;
    }

    if let Some(monitor_memory) = args.monitor_memory {
        thresholds.monitor_memory = monitor_memory;
    }

    if let Some(monitor_disk) = args.monitor_disk {
        thresholds.monitor_disk = monitor_disk;
    }

    if let Some(cooldown) = args.alert_cooldown_seconds {
        thresholds.alert_cooldown_seconds = cooldown;
    }

    if let Some(max_alerts) = args.max_alerts_history {
        thresholds.max_alerts_history = max_alerts;
    }

    thresholds
}

/// Merge CLI arguments with config file thresholds (CLI takes precedence)
pub fn merge_thresholds_with_cli(
    config_thresholds: ResourceThreshold,
    args: &ThresholdArgs,
) -> ResourceThreshold {
    ResourceThreshold {
        cpu_threshold: args
            .cpu_threshold
            .unwrap_or(config_thresholds.cpu_threshold),
        memory_threshold: args
            .memory_threshold
            .unwrap_or(config_thresholds.memory_threshold),
        disk_threshold: args
            .disk_threshold
            .unwrap_or(config_thresholds.disk_threshold),
        monitor_cpu: args.monitor_cpu.unwrap_or(config_thresholds.monitor_cpu),
        monitor_memory: args
            .monitor_memory
            .unwrap_or(config_thresholds.monitor_memory),
        monitor_disk: args.monitor_disk.unwrap_or(config_thresholds.monitor_disk),
        alert_cooldown_seconds: args
            .alert_cooldown_seconds
            .unwrap_or(config_thresholds.alert_cooldown_seconds),
        max_alerts_history: args
            .max_alerts_history
            .unwrap_or(config_thresholds.max_alerts_history),
    }
}

/// Get default config file path
pub fn get_default_config_path() -> String {
    if let Some(home_dir) = dirs::home_dir() {
        home_dir
            .join(".soul-collector")
            .join("thresholds.json")
            .to_string_lossy()
            .to_string()
    } else {
        "./soul-collector-thresholds.json".to_string()
    }
}

/// Load thresholds with CLI override support
pub fn load_thresholds_with_cli_override(
    config_path: Option<&str>,
    args: &ThresholdArgs,
) -> Result<ResourceThreshold, SoulCollectorError> {
    // Determine config file path
    let default_path = get_default_config_path();
    let config_file = config_path.unwrap_or(&default_path);

    // Load from config file (or get defaults if file doesn't exist)
    let config_thresholds = load_thresholds_from_config(config_file)?;

    // Merge with CLI arguments (CLI takes precedence)
    let final_thresholds = merge_thresholds_with_cli(config_thresholds, args);

    // Validate final thresholds
    validate_thresholds(&final_thresholds)?;

    Ok(final_thresholds)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn test_validate_thresholds() {
        let valid_thresholds = ResourceThreshold {
            cpu_threshold: 80.0,
            memory_threshold: 90.0,
            disk_threshold: 95.0,
            monitor_cpu: true,
            monitor_memory: true,
            monitor_disk: true,
            alert_cooldown_seconds: 60,
            max_alerts_history: 100,
        };
        assert!(validate_thresholds(&valid_thresholds).is_ok());

        let invalid_cpu = ResourceThreshold {
            cpu_threshold: 150.0,
            ..valid_thresholds.clone()
        };
        assert!(validate_thresholds(&invalid_cpu).is_err());

        let invalid_memory = ResourceThreshold {
            memory_threshold: -10.0,
            ..valid_thresholds.clone()
        };
        assert!(validate_thresholds(&invalid_memory).is_err());

        let invalid_cooldown = ResourceThreshold {
            alert_cooldown_seconds: 0,
            ..valid_thresholds.clone()
        };
        assert!(validate_thresholds(&invalid_cooldown).is_err());
    }

    #[test]
    fn test_create_thresholds_from_args() {
        let args = ThresholdArgs {
            cpu_threshold: Some(75.0),
            memory_threshold: Some(85.0),
            disk_threshold: None,
            monitor_cpu: Some(false),
            monitor_memory: None,
            monitor_disk: None,
            alert_cooldown_seconds: Some(120),
            max_alerts_history: None,
        };

        let thresholds = create_thresholds_from_args(&args);
        assert_eq!(thresholds.cpu_threshold, 75.0);
        assert_eq!(thresholds.memory_threshold, 85.0);
        assert_eq!(thresholds.disk_threshold, 95.0); // Default value
        assert!(!thresholds.monitor_cpu);
        assert!(thresholds.monitor_memory); // Default value
        assert_eq!(thresholds.alert_cooldown_seconds, 120);
    }

    #[test]
    fn test_merge_thresholds_with_cli() {
        let config_thresholds = ResourceThreshold {
            cpu_threshold: 70.0,
            memory_threshold: 80.0,
            disk_threshold: 90.0,
            monitor_cpu: true,
            monitor_memory: false,
            monitor_disk: true,
            alert_cooldown_seconds: 30,
            max_alerts_history: 50,
        };

        let args = ThresholdArgs {
            cpu_threshold: Some(85.0),        // Override CPU
            memory_threshold: None,           // Keep config memory
            disk_threshold: Some(98.0),       // Override disk
            monitor_cpu: None,                // Keep config
            monitor_memory: Some(true),       // Override memory monitoring
            monitor_disk: None,               // Keep config
            alert_cooldown_seconds: Some(90), // Override cooldown
            max_alerts_history: None,         // Keep config
        };

        let merged = merge_thresholds_with_cli(config_thresholds, &args);

        assert_eq!(merged.cpu_threshold, 85.0);
        assert_eq!(merged.memory_threshold, 80.0); // From config
        assert_eq!(merged.disk_threshold, 98.0);
        assert!(merged.monitor_cpu); // From config
        assert!(merged.monitor_memory); // Overridden
        assert_eq!(merged.alert_cooldown_seconds, 90); // Overridden
        assert_eq!(merged.max_alerts_history, 50); // From config
    }

    #[test]
    fn test_save_and_load_config() {
        let temp_dir = std::env::temp_dir();
        let config_path = temp_dir.join("test_thresholds.json");
        let config_path_str = config_path.to_string_lossy();

        let original_thresholds = ResourceThreshold {
            cpu_threshold: 75.0,
            memory_threshold: 85.0,
            disk_threshold: 92.0,
            monitor_cpu: false,
            monitor_memory: true,
            monitor_disk: true,
            alert_cooldown_seconds: 45,
            max_alerts_history: 200,
        };

        // Save thresholds
        let save_result = save_thresholds_to_config(&original_thresholds, &config_path_str);
        assert!(save_result.is_ok(), "Should be able to save thresholds");

        // Load thresholds
        let loaded_result = load_thresholds_from_config(&config_path_str);
        assert!(loaded_result.is_ok(), "Should be able to load thresholds");

        let loaded_thresholds = loaded_result.unwrap();
        assert_eq!(
            loaded_thresholds.cpu_threshold,
            original_thresholds.cpu_threshold
        );
        assert_eq!(
            loaded_thresholds.memory_threshold,
            original_thresholds.memory_threshold
        );
        assert_eq!(
            loaded_thresholds.disk_threshold,
            original_thresholds.disk_threshold
        );
        assert_eq!(
            loaded_thresholds.monitor_cpu,
            original_thresholds.monitor_cpu
        );
        assert_eq!(
            loaded_thresholds.monitor_memory,
            original_thresholds.monitor_memory
        );
        assert_eq!(
            loaded_thresholds.monitor_disk,
            original_thresholds.monitor_disk
        );
        assert_eq!(
            loaded_thresholds.alert_cooldown_seconds,
            original_thresholds.alert_cooldown_seconds
        );
        assert_eq!(
            loaded_thresholds.max_alerts_history,
            original_thresholds.max_alerts_history
        );

        // Clean up
        let _ = fs::remove_file(&config_path);
    }

    #[test]
    fn test_load_nonexistent_config() {
        let nonexistent_path = "/tmp/nonexistent_thresholds.json";
        let result = load_thresholds_from_config(nonexistent_path);
        assert!(
            result.is_ok(),
            "Should return default thresholds for nonexistent file"
        );

        let thresholds = result.unwrap();
        let defaults = ResourceThreshold::default();
        assert_eq!(thresholds.cpu_threshold, defaults.cpu_threshold);
        assert_eq!(thresholds.memory_threshold, defaults.memory_threshold);
        assert_eq!(thresholds.disk_threshold, defaults.disk_threshold);
    }
}
