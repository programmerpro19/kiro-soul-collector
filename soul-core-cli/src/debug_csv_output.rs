//! Debug CSV output generation
//!
//! This module helps debug issues with CSV output formatting

use crate::metrics::collect_system_metrics;

pub fn debug_csv_disk_output() {
    println!("=== Debug CSV Disk Output ===");
    
    match collect_system_metrics() {
        Ok(metrics) => {
            println!("Found {} disk(s)", metrics.disk.len());
            
            for (i, disk) in metrics.disk.iter().enumerate() {
                println!("Disk {}: {}", i, disk.mount_point);
                println!("  Total: {} bytes", disk.total_space);
                println!("  Used: {} bytes", disk.used_space);
                println!("  Usage percentage: {:.2}%", disk.usage_percentage);
                
                let disk_name = disk.mount_point.replace("/", "root");
                println!("  CSV disk name: '{}'", disk_name);
                
                // Generate the CSV lines that should be produced
                let total_line = format!(
                    "disk,{}_total,{},bytes,{}\n",
                    disk_name, disk.total_space, metrics.timestamp
                );
                let used_line = format!(
                    "disk,{}_used,{},bytes,{}\n",
                    disk_name, disk.used_space, metrics.timestamp
                );
                let percentage_line = format!(
                    "disk,{}_usage_percentage,{:.2},percent,{}\n",
                    disk_name, disk.usage_percentage, metrics.timestamp
                );
                
                println!("  Expected CSV lines:");
                println!("    {}", total_line.trim());
                println!("    {}", used_line.trim());
                println!("    {}", percentage_line.trim());
                println!();
            }
        }
        Err(e) => {
            println!("Failed to collect metrics: {}", e);
        }
    }
}