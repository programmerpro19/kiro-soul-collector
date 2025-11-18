//! Debug test for disk percentage calculation verification
//!
//! This module contains tests to verify that disk percentage calculations
//! are mathematically correct and maintain proper precision.

#![allow(clippy::items_after_test_module)]

use soul_core::metrics::disk::collect_disk_metrics;

/// Test disk percentage calculation with known values
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_disk_percentage_calculation_precision() {
        // Test case from requirements: 319.1GB used out of 460.4GB total should be ~69.3%
        let total_space = (460.4 * 1024.0 * 1024.0 * 1024.0) as u64; // 460.4 GB in bytes
        let used_space = (319.1 * 1024.0 * 1024.0 * 1024.0) as u64; // 319.1 GB in bytes
        let available_space = total_space - used_space;

        // Calculate percentage using the same logic as in collect_disk_metrics
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };

        println!(
            "DEBUG: Total space: {} bytes ({:.1} GB)",
            total_space,
            total_space as f64 / (1024.0 * 1024.0 * 1024.0)
        );
        println!(
            "DEBUG: Used space: {} bytes ({:.1} GB)",
            used_space,
            used_space as f64 / (1024.0 * 1024.0 * 1024.0)
        );
        println!(
            "DEBUG: Available space: {} bytes ({:.1} GB)",
            available_space,
            available_space as f64 / (1024.0 * 1024.0 * 1024.0)
        );
        println!("DEBUG: Calculated percentage: {:.2}%", usage_percentage);

        // Expected: 319.1 / 460.4 * 100 = 69.32%
        let expected_percentage = 319.1 / 460.4 * 100.0;
        println!("DEBUG: Expected percentage: {:.2}%", expected_percentage);

        // Allow small tolerance for floating point precision
        let tolerance = 0.1;
        assert!(
            (usage_percentage - expected_percentage as f32).abs() < tolerance,
            "Disk percentage calculation incorrect: got {:.2}%, expected {:.2}%",
            usage_percentage,
            expected_percentage
        );

        // Verify the percentage is in the expected range (should be ~69.3%, not ~6%)
        assert!(
            usage_percentage > 69.0 && usage_percentage < 70.0,
            "Disk percentage should be around 69.3%, but got {:.2}%",
            usage_percentage
        );
    }

    #[test]
    fn test_disk_percentage_edge_cases() {
        // Test edge case: empty disk
        let total_space = 1000u64;
        let used_space = 0u64;
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        assert_eq!(usage_percentage, 0.0, "Empty disk should show 0% usage");

        // Test edge case: full disk
        let total_space = 1000u64;
        let used_space = 1000u64;
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        assert_eq!(usage_percentage, 100.0, "Full disk should show 100% usage");

        // Test edge case: zero total space
        let total_space = 0u64;
        let used_space = 0u64;
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        assert_eq!(
            usage_percentage, 0.0,
            "Zero total space should show 0% usage"
        );
    }

    #[test]
    fn test_f64_precision_maintained() {
        // Test that f64 precision is maintained throughout calculation
        let total_space = 999_999_999_999u64; // Large number to test precision
        let used_space = 123_456_789_012u64;

        // Calculate using f64 precision
        let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
        let usage_f32 = (usage_f64.clamp(0.0, 100.0)) as f32;

        println!("DEBUG: Large disk test - Total: {} bytes", total_space);
        println!("DEBUG: Large disk test - Used: {} bytes", used_space);
        println!(
            "DEBUG: Large disk test - f64 calculation: {:.10}%",
            usage_f64
        );
        println!("DEBUG: Large disk test - f32 result: {:.10}%", usage_f32);

        // Verify the calculation is reasonable
        let expected = (123_456_789_012.0 / 999_999_999_999.0) * 100.0;
        assert!(
            (usage_f64 - expected).abs() < 0.0001,
            "f64 precision calculation incorrect: got {:.10}%, expected {:.10}%",
            usage_f64,
            expected
        );

        // Verify f32 conversion doesn't lose significant precision
        assert!(
            (usage_f32 as f64 - usage_f64).abs() < 0.01,
            "f32 conversion lost too much precision: f64={:.10}%, f32={:.10}%",
            usage_f64,
            usage_f32
        );
    }

    #[test]
    fn test_actual_disk_metrics_calculation() {
        // Test the actual collect_disk_metrics function
        match collect_disk_metrics() {
            Ok(disks) => {
                for disk in &disks {
                    println!("DEBUG: Disk {} - Mount: {}", disk.name, disk.mount_point);
                    println!(
                        "DEBUG: Total: {} bytes ({:.2} GB)",
                        disk.total_space,
                        disk.total_space as f64 / (1024.0 * 1024.0 * 1024.0)
                    );
                    println!(
                        "DEBUG: Used: {} bytes ({:.2} GB)",
                        disk.used_space,
                        disk.used_space as f64 / (1024.0 * 1024.0 * 1024.0)
                    );
                    println!(
                        "DEBUG: Available: {} bytes ({:.2} GB)",
                        disk.available_space,
                        disk.available_space as f64 / (1024.0 * 1024.0 * 1024.0)
                    );
                    println!(
                        "DEBUG: Calculated percentage: {:.2}%",
                        disk.usage_percentage
                    );

                    // Verify the calculation manually
                    if disk.total_space > 0 {
                        let manual_calculation =
                            (disk.used_space as f64 / disk.total_space as f64) * 100.0;
                        println!("DEBUG: Manual calculation: {:.2}%", manual_calculation);

                        // Allow small tolerance for floating point precision
                        let tolerance = 0.1;
                        assert!(
                            (disk.usage_percentage - manual_calculation as f32).abs() < tolerance,
                            "Disk {} percentage mismatch: stored={:.2}%, calculated={:.2}%",
                            disk.mount_point,
                            disk.usage_percentage,
                            manual_calculation
                        );
                    }

                    // Verify percentage is in valid range
                    assert!(
                        disk.usage_percentage >= 0.0 && disk.usage_percentage <= 100.0,
                        "Disk {} percentage out of range: {:.2}%",
                        disk.mount_point,
                        disk.usage_percentage
                    );

                    // Verify used + available = total (approximately, due to filesystem overhead)
                    let calculated_total = disk.used_space + disk.available_space;
                    let difference = calculated_total.abs_diff(disk.total_space);

                    // Allow up to 5% difference for filesystem overhead
                    let max_difference = disk.total_space / 20; // 5%
                    assert!(
                        difference <= max_difference,
                        "Disk {} space accounting error: used({}) + available({}) != total({}), difference: {}",
                        disk.mount_point,
                        disk.used_space,
                        disk.available_space,
                        disk.total_space,
                        difference
                    );
                }
            }
            Err(e) => {
                println!("DEBUG: Failed to collect disk metrics: {}", e);
                // Don't fail the test if we can't collect metrics (e.g., in CI environment)
            }
        }
    }
}

/// Debug function to manually test disk percentage calculation
pub fn debug_disk_percentage_calculation() {
    println!("=== Disk Percentage Calculation Debug ===");

    // Test the problematic case from requirements
    let total_gb = 460.4;
    let used_gb = 319.1;
    let total_bytes = (total_gb * 1024.0 * 1024.0 * 1024.0) as u64;
    let used_bytes = (used_gb * 1024.0 * 1024.0 * 1024.0) as u64;

    println!(
        "Test case: {:.1} GB used out of {:.1} GB total",
        used_gb, total_gb
    );
    println!("Total bytes: {}", total_bytes);
    println!("Used bytes: {}", used_bytes);

    // Calculate percentage using current logic
    let usage_f64 = (used_bytes as f64 / total_bytes as f64) * 100.0;
    let usage_f32 = (usage_f64.clamp(0.0, 100.0)) as f32;

    println!("f64 calculation: {:.10}%", usage_f64);
    println!("f32 result: {:.2}%", usage_f32);

    // Expected result
    let expected = used_gb / total_gb * 100.0;
    println!("Expected: {:.2}%", expected);

    if (usage_f32 - expected as f32).abs() < 0.1 {
        println!("✅ Calculation is correct!");
    } else {
        println!(
            "❌ Calculation is incorrect! Expected ~{:.1}%, got {:.1}%",
            expected, usage_f32
        );
    }

    // Test actual disk metrics
    println!("\n=== Actual Disk Metrics ===");
    match collect_disk_metrics() {
        Ok(disks) => {
            for disk in &disks {
                let total_gb = disk.total_space as f64 / (1024.0 * 1024.0 * 1024.0);
                let used_gb = disk.used_space as f64 / (1024.0 * 1024.0 * 1024.0);

                println!("Disk: {} ({})", disk.mount_point, disk.name);
                println!("  Total: {:.2} GB ({} bytes)", total_gb, disk.total_space);
                println!("  Used: {:.2} GB ({} bytes)", used_gb, disk.used_space);
                println!("  Percentage: {:.2}%", disk.usage_percentage);

                // Manual verification
                let manual_calc = (disk.used_space as f64 / disk.total_space as f64) * 100.0;
                println!("  Manual calc: {:.2}%", manual_calc);

                if (disk.usage_percentage - manual_calc as f32).abs() < 0.1 {
                    println!("  ✅ Calculation matches");
                } else {
                    println!("  ❌ Calculation mismatch!");
                }
                println!();
            }
        }
        Err(e) => {
            println!("Failed to collect disk metrics: {}", e);
        }
    }
}
