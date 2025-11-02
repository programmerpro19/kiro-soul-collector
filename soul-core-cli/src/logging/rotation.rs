//! Log File Rotation
//! 
//! Manages log file rotation based on size and time constraints.

use crate::SoulCollectorError;
use super::RotationConfig;
use std::fs;
use std::path::{Path, PathBuf};
use chrono::{DateTime, Utc, NaiveDateTime};

/// Check if log rotation is needed
pub fn should_rotate(
    file_path: &str,
    config: &RotationConfig,
) -> Result<bool, SoulCollectorError> {
    let path = Path::new(file_path);
    
    // Check if file exists
    if !path.exists() {
        return Ok(false);
    }
    
    // Check file size
    let metadata = fs::metadata(path)
        .map_err(|e| SoulCollectorError::SystemMetricsError(
            format!("Failed to get file metadata for {}: {}", file_path, e)
        ))?;
    
    let file_size_mb = metadata.len() / (1024 * 1024);
    
    if file_size_mb >= config.max_size_mb {
        return Ok(true);
    }
    
    // Check daily rotation
    if config.rotate_daily {
        let modified_time = metadata.modified()
            .map_err(|e| SoulCollectorError::SystemMetricsError(
                format!("Failed to get file modification time: {}", e)
            ))?;
        
        let modified_datetime: DateTime<Utc> = modified_time.into();
        let now = Utc::now();
        
        // Rotate if the file was last modified on a different day
        if modified_datetime.date_naive() != now.date_naive() {
            return Ok(true);
        }
    }
    
    Ok(false)
}

/// Rotate log files
pub fn rotate_logs(
    file_path: &str,
    config: &RotationConfig,
) -> Result<(), SoulCollectorError> {
    let path = Path::new(file_path);
    
    if !path.exists() {
        return Ok(());
    }
    
    let parent_dir = path.parent().unwrap_or_else(|| Path::new("."));
    let file_stem = path.file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("soul-collector");
    let extension = path.extension()
        .and_then(|s| s.to_str())
        .unwrap_or("log");
    
    // Generate timestamp for rotated file
    let timestamp = Utc::now().format("%Y%m%d_%H%M%S");
    let rotated_name = format!("{}.{}.{}", file_stem, timestamp, extension);
    let rotated_path = parent_dir.join(rotated_name);
    
    // Move current log file to rotated name
    fs::rename(path, &rotated_path)
        .map_err(|e| SoulCollectorError::SystemMetricsError(
            format!("Failed to rotate log file from {} to {}: {}", 
                file_path, rotated_path.display(), e)
        ))?;
    
    // Clean up old log files
    cleanup_old_logs(parent_dir.to_str().unwrap_or("."), config)?;
    
    Ok(())
}

/// Clean up old log files
pub fn cleanup_old_logs(
    base_path: &str,
    config: &RotationConfig,
) -> Result<(), SoulCollectorError> {
    let dir = Path::new(base_path);
    
    if !dir.is_dir() {
        return Ok(());
    }
    
    // Read directory entries
    let entries = fs::read_dir(dir)
        .map_err(|e| SoulCollectorError::SystemMetricsError(
            format!("Failed to read directory {}: {}", base_path, e)
        ))?;
    
    // Collect log files with their modification times
    let mut log_files: Vec<(PathBuf, DateTime<Utc>)> = Vec::new();
    
    for entry in entries {
        let entry = entry.map_err(|e| SoulCollectorError::SystemMetricsError(
            format!("Failed to read directory entry: {}", e)
        ))?;
        
        let path = entry.path();
        let file_name = path.file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("");
        
        // Check if this is a rotated log file (contains timestamp pattern)
        if file_name.contains("soul-collector") && 
           file_name.matches('_').count() >= 1 &&
           (file_name.ends_with(".log") || file_name.ends_with(".json")) {
            
            if let Ok(metadata) = fs::metadata(&path) {
                if let Ok(modified) = metadata.modified() {
                    let modified_datetime: DateTime<Utc> = modified.into();
                    log_files.push((path, modified_datetime));
                }
            }
        }
    }
    
    // Sort by modification time (newest first)
    log_files.sort_by(|a, b| b.1.cmp(&a.1));
    
    // Remove files beyond the max_files limit
    if log_files.len() > config.max_files as usize {
        for (path, _) in log_files.iter().skip(config.max_files as usize) {
            if let Err(e) = fs::remove_file(path) {
                eprintln!("Warning: Failed to remove old log file {}: {}", 
                    path.display(), e);
            }
        }
    }
    
    Ok(())
}

/// Get log file pattern for cleanup
pub fn get_log_file_pattern(base_name: &str) -> String {
    format!("{}.*.log", base_name)
}

/// Parse timestamp from rotated log filename
pub fn parse_timestamp_from_filename(filename: &str) -> Option<DateTime<Utc>> {
    // Expected format: soul-collector.20231102_143045.log
    let parts: Vec<&str> = filename.split('.').collect();
    if parts.len() >= 3 {
        let timestamp_part = parts[1];
        if let Ok(naive_dt) = NaiveDateTime::parse_from_str(timestamp_part, "%Y%m%d_%H%M%S") {
            return Some(DateTime::from_naive_utc_and_offset(naive_dt, Utc));
        }
    }
    None
}