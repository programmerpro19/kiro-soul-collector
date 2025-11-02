//! Alert Generation System
//! 
//! Generates and manages high resource usage alerts with deduplication.


use super::{ProcessMetrics, HighUsageAlert, ResourceType, ResourceThreshold};
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

/// Generate alerts for processes exceeding thresholds
pub fn generate_alerts(
    processes: &[ProcessMetrics],
    thresholds: &ResourceThreshold,
) -> Vec<HighUsageAlert> {
    let mut alerts = Vec::new();
    
    for process in processes {
        // Check CPU threshold if monitoring is enabled
        if thresholds.monitor_cpu {
            if let Some(alert) = check_cpu_threshold(process, thresholds.cpu_threshold) {
                alerts.push(alert);
            }
        }
        
        // Check memory threshold if monitoring is enabled
        if thresholds.monitor_memory {
            if let Some(alert) = check_memory_threshold(process, thresholds.memory_threshold) {
                alerts.push(alert);
            }
        }
        
        // Check disk threshold if monitoring is enabled
        if thresholds.monitor_disk {
            if let Some(alert) = check_disk_threshold(process, thresholds.disk_threshold) {
                alerts.push(alert);
            }
        }
    }
    
    alerts
}

/// Check if a process exceeds CPU threshold
pub fn check_cpu_threshold(
    process: &ProcessMetrics,
    threshold: f32,
) -> Option<HighUsageAlert> {
    if process.cpu_usage > threshold {
        Some(create_alert(
            process,
            ResourceType::CPU,
            process.cpu_usage,
            threshold,
        ))
    } else {
        None
    }
}

/// Check if a process exceeds memory threshold
pub fn check_memory_threshold(
    process: &ProcessMetrics,
    threshold: f32,
) -> Option<HighUsageAlert> {
    // Calculate memory usage percentage (assuming system has some total memory)
    // For now, we'll use a simple heuristic: if memory usage > 1GB and threshold is exceeded
    let memory_gb = process.memory_usage as f64 / (1024.0 * 1024.0 * 1024.0);
    let memory_percentage = if memory_gb > 0.1 { // If using more than 100MB
        // Estimate percentage based on typical system memory (this is a simplification)
        // In a real implementation, we'd get total system memory
        (memory_gb / 16.0 * 100.0) as f32 // Assume 16GB system for calculation
    } else {
        0.0
    };
    
    if memory_percentage > threshold {
        Some(create_alert(
            process,
            ResourceType::Memory,
            memory_percentage,
            threshold,
        ))
    } else {
        None
    }
}

/// Check if a process exceeds disk I/O threshold
pub fn check_disk_threshold(
    process: &ProcessMetrics,
    threshold: f32,
) -> Option<HighUsageAlert> {
    // Calculate disk I/O rate as a percentage (simplified heuristic)
    let total_io = process.disk_usage.read_bytes + process.disk_usage.write_bytes;
    let io_mb = total_io as f64 / (1024.0 * 1024.0);
    
    // Simple heuristic: if total I/O > 100MB, calculate percentage
    let io_percentage = if io_mb > 100.0 {
        // Estimate percentage based on typical I/O patterns
        ((io_mb / 1000.0) * 100.0).min(100.0) as f32 // Cap at 100%
    } else {
        0.0
    };
    
    if io_percentage > threshold {
        Some(create_alert(
            process,
            ResourceType::Disk,
            io_percentage,
            threshold,
        ))
    } else {
        None
    }
}

/// Create a high usage alert
fn create_alert(
    process: &ProcessMetrics,
    resource_type: ResourceType,
    usage_percentage: f32,
    threshold: f32,
) -> HighUsageAlert {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;
    
    HighUsageAlert {
        process_name: process.name.clone(),
        pid: process.pid,
        resource_type,
        usage_percentage,
        threshold,
        timestamp,
    }
}

/// Deduplicate alerts to prevent spam
pub fn deduplicate_alerts(alerts: Vec<HighUsageAlert>) -> Vec<HighUsageAlert> {
    let mut seen = HashMap::new();
    let mut deduplicated = Vec::new();
    
    for alert in alerts {
        // Create a unique key for each process + resource type combination
        let key = format!("{}:{:?}", alert.pid, alert.resource_type);
        
        // Only keep the alert if we haven't seen this combination before
        // or if this alert has higher usage than the previous one
        match seen.get(&key) {
            Some(existing_usage) => {
                if alert.usage_percentage > *existing_usage {
                    // Replace with higher usage alert
                    seen.insert(key, alert.usage_percentage);
                    // Remove the old alert and add the new one
                    deduplicated.retain(|a: &HighUsageAlert| !(a.pid == alert.pid && std::mem::discriminant(&a.resource_type) == std::mem::discriminant(&alert.resource_type)));
                    deduplicated.push(alert);
                }
            }
            None => {
                seen.insert(key, alert.usage_percentage);
                deduplicated.push(alert);
            }
        }
    }
    
    deduplicated
}

/// Alert manager for handling rate limiting and history
pub struct AlertManager {
    alert_history: Vec<HighUsageAlert>,
    last_alert_times: HashMap<String, u64>,
    max_history: usize,
    cooldown_seconds: u64,
}

impl AlertManager {
    /// Create a new alert manager
    pub fn new(max_history: usize, cooldown_seconds: u64) -> Self {
        Self {
            alert_history: Vec::new(),
            last_alert_times: HashMap::new(),
            max_history,
            cooldown_seconds,
        }
    }
    
    /// Add alerts with rate limiting
    pub fn add_alerts(&mut self, mut alerts: Vec<HighUsageAlert>) -> Vec<HighUsageAlert> {
        let current_time = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();
        
        // Filter alerts based on cooldown period
        alerts.retain(|alert| {
            let key = format!("{}:{:?}", alert.pid, alert.resource_type);
            
            match self.last_alert_times.get(&key) {
                Some(last_time) => {
                    let time_diff = current_time - last_time;
                    if time_diff >= self.cooldown_seconds {
                        self.last_alert_times.insert(key, current_time);
                        true
                    } else {
                        false // Still in cooldown period
                    }
                }
                None => {
                    self.last_alert_times.insert(key, current_time);
                    true
                }
            }
        });
        
        // Add to history
        for alert in &alerts {
            self.alert_history.push(alert.clone());
        }
        
        // Trim history if it exceeds max size
        if self.alert_history.len() > self.max_history {
            let excess = self.alert_history.len() - self.max_history;
            self.alert_history.drain(0..excess);
        }
        
        alerts
    }
    
    /// Get recent alerts from history
    pub fn get_recent_alerts(&self, limit: usize) -> Vec<HighUsageAlert> {
        let start_index = if self.alert_history.len() > limit {
            self.alert_history.len() - limit
        } else {
            0
        };
        
        self.alert_history[start_index..].to_vec()
    }
    
    /// Get all alerts for a specific process
    pub fn get_alerts_for_process(&self, pid: u32) -> Vec<HighUsageAlert> {
        self.alert_history
            .iter()
            .filter(|alert| alert.pid == pid)
            .cloned()
            .collect()
    }
    
    /// Get alerts by resource type
    pub fn get_alerts_by_resource(&self, resource_type: ResourceType) -> Vec<HighUsageAlert> {
        self.alert_history
            .iter()
            .filter(|alert| std::mem::discriminant(&alert.resource_type) == std::mem::discriminant(&resource_type))
            .cloned()
            .collect()
    }
    
    /// Clear old alerts beyond a certain age
    pub fn cleanup_old_alerts(&mut self, max_age_seconds: u64) {
        let current_time = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;
        
        let cutoff_time = current_time - (max_age_seconds * 1000);
        
        self.alert_history.retain(|alert| alert.timestamp > cutoff_time);
        
        // Also cleanup old cooldown entries
        let current_time_secs = current_time / 1000;
        self.last_alert_times.retain(|_, &mut last_time| {
            current_time_secs - last_time < self.cooldown_seconds * 2 // Keep for 2x cooldown period
        });
    }
    
    /// Get alert statistics
    pub fn get_alert_stats(&self) -> AlertStats {
        let total_alerts = self.alert_history.len();
        let cpu_alerts = self.get_alerts_by_resource(ResourceType::CPU).len();
        let memory_alerts = self.get_alerts_by_resource(ResourceType::Memory).len();
        let disk_alerts = self.get_alerts_by_resource(ResourceType::Disk).len();
        
        // Get unique processes that have generated alerts
        let mut unique_processes = std::collections::HashSet::new();
        for alert in &self.alert_history {
            unique_processes.insert(alert.pid);
        }
        
        AlertStats {
            total_alerts,
            cpu_alerts,
            memory_alerts,
            disk_alerts,
            unique_processes: unique_processes.len(),
        }
    }
}

/// Alert statistics
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct AlertStats {
    pub total_alerts: usize,
    pub cpu_alerts: usize,
    pub memory_alerts: usize,
    pub disk_alerts: usize,
    pub unique_processes: usize,
}

/// Generate alerts with full processing pipeline
pub fn generate_alerts_with_deduplication(
    processes: &[ProcessMetrics],
    thresholds: &ResourceThreshold,
) -> Vec<HighUsageAlert> {
    let alerts = generate_alerts(processes, thresholds);
    deduplicate_alerts(alerts)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::process::{ProcessStatus, DiskUsage};

    fn create_test_process(pid: u32, name: &str, cpu_usage: f32, memory_usage: u64) -> ProcessMetrics {
        ProcessMetrics {
            pid,
            name: name.to_string(),
            cpu_usage,
            memory_usage,
            disk_usage: DiskUsage {
                read_bytes: 1024 * 1024 * 100, // 100MB
                write_bytes: 1024 * 1024 * 50,  // 50MB
            },
            start_time: 1699123456,
            status: ProcessStatus::Running,
        }
    }

    #[test]
    fn test_check_cpu_threshold() {
        let process = create_test_process(1234, "test_process", 85.0, 1024 * 1024 * 1024);
        
        // Should generate alert when above threshold
        let alert = check_cpu_threshold(&process, 80.0);
        assert!(alert.is_some());
        
        let alert = alert.unwrap();
        assert_eq!(alert.pid, 1234);
        assert_eq!(alert.process_name, "test_process");
        assert!(matches!(alert.resource_type, ResourceType::CPU));
        assert_eq!(alert.usage_percentage, 85.0);
        assert_eq!(alert.threshold, 80.0);
        
        // Should not generate alert when below threshold
        let no_alert = check_cpu_threshold(&process, 90.0);
        assert!(no_alert.is_none());
    }

    #[test]
    fn test_generate_alerts() {
        let processes = vec![
            create_test_process(1, "high_cpu", 95.0, 1024 * 1024 * 1024),      // High CPU
            create_test_process(2, "high_memory", 50.0, 8 * 1024 * 1024 * 1024), // High memory
            create_test_process(3, "normal", 30.0, 512 * 1024 * 1024),         // Normal usage
        ];
        
        let thresholds = ResourceThreshold {
            cpu_threshold: 80.0,
            memory_threshold: 40.0,
            disk_threshold: 70.0,
            monitor_cpu: true,
            monitor_memory: true,
            monitor_disk: true,
            alert_cooldown_seconds: 60,
            max_alerts_history: 100,
        };
        
        let alerts = generate_alerts(&processes, &thresholds);
        
        // Should have at least one alert (high_cpu process)
        assert!(!alerts.is_empty());
        
        // Check that we have CPU alert for process 1
        let cpu_alerts: Vec<_> = alerts.iter()
            .filter(|a| a.pid == 1 && matches!(a.resource_type, ResourceType::CPU))
            .collect();
        assert_eq!(cpu_alerts.len(), 1);
    }

    #[test]
    fn test_deduplicate_alerts() {
        let alerts = vec![
            HighUsageAlert {
                process_name: "test".to_string(),
                pid: 1,
                resource_type: ResourceType::CPU,
                usage_percentage: 85.0,
                threshold: 80.0,
                timestamp: 1699123456,
            },
            HighUsageAlert {
                process_name: "test".to_string(),
                pid: 1,
                resource_type: ResourceType::CPU,
                usage_percentage: 90.0, // Higher usage
                threshold: 80.0,
                timestamp: 1699123457,
            },
            HighUsageAlert {
                process_name: "test".to_string(),
                pid: 1,
                resource_type: ResourceType::Memory,
                usage_percentage: 75.0,
                threshold: 70.0,
                timestamp: 1699123458,
            },
        ];
        
        let deduplicated = deduplicate_alerts(alerts);
        
        // Should have 2 alerts: one CPU (higher usage) and one Memory
        assert_eq!(deduplicated.len(), 2);
        
        // CPU alert should have the higher usage value
        let cpu_alert = deduplicated.iter()
            .find(|a| matches!(a.resource_type, ResourceType::CPU))
            .unwrap();
        assert_eq!(cpu_alert.usage_percentage, 90.0);
    }

    #[test]
    fn test_alert_manager() {
        let mut manager = AlertManager::new(10, 5); // 10 max alerts, 5 second cooldown
        
        let alert1 = HighUsageAlert {
            process_name: "test".to_string(),
            pid: 1,
            resource_type: ResourceType::CPU,
            usage_percentage: 85.0,
            threshold: 80.0,
            timestamp: 1699123456,
        };
        
        let alert2 = HighUsageAlert {
            process_name: "test".to_string(),
            pid: 1,
            resource_type: ResourceType::CPU,
            usage_percentage: 90.0,
            threshold: 80.0,
            timestamp: 1699123457,
        };
        
        // First alert should be added
        let added1 = manager.add_alerts(vec![alert1.clone()]);
        assert_eq!(added1.len(), 1);
        
        // Second alert for same process+resource should be filtered due to cooldown
        let added2 = manager.add_alerts(vec![alert2]);
        assert_eq!(added2.len(), 0); // Filtered due to cooldown
        
        // Check history
        let recent = manager.get_recent_alerts(5);
        assert_eq!(recent.len(), 1);
        
        // Check stats
        let stats = manager.get_alert_stats();
        assert_eq!(stats.total_alerts, 1);
        assert_eq!(stats.cpu_alerts, 1);
        assert_eq!(stats.unique_processes, 1);
    }
}