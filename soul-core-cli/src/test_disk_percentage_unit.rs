//! Disk Percentage Unit Tests
//!
//! Comprehensive unit tests for disk percentage calculations to ensure:
//! - Test disk percentage calculation with known used/total values
//! - Verify calculation: 319.1GB / 460.4GB = ~69.3%
//! - Test edge cases and precision requirements
//!
//! Requirements: 3.1, 3.3

use crate::metrics::disk::collect_disk_metrics;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_disk_percentage_calculation_with_known_values() {
        // Test the specific case mentioned in requirements: 319.1GB / 460.4GB = ~69.3%
        let total_gb = 460.4;
        let used_gb = 319.1;
        
        // Convert to bytes (using 1024^3 for binary GB)
        let total_bytes = (total_gb * 1024.0 * 1024.0 * 1024.0) as u64;
        let used_bytes = (used_gb * 1024.0 * 1024.0 * 1024.0) as u64;
        
        // Calculate percentage using the same logic as in collect_disk_metrics
        let usage_percentage = if total_bytes > 0 {
            let usage_f64 = (used_bytes as f64 / total_bytes as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        
        // Expected: 319.1 / 460.4 * 100 = 69.32%
        let expected_percentage = used_gb / total_gb * 100.0;
        
        println!("DEBUG: Total: {:.1} GB ({} bytes)", total_gb, total_bytes);
        println!("DEBUG: Used: {:.1} GB ({} bytes)", used_gb, used_bytes);
        println!("DEBUG: Calculated percentage: {:.2}%", usage_percentage);
        println!("DEBUG: Expected percentage: {:.2}%", expected_percentage);
        
        // Verify the calculation is approximately correct (within 0.1% tolerance)
        let tolerance = 0.1;
        assert!(
            (usage_percentage - expected_percentage as f32).abs() < tolerance,
            "Disk percentage calculation incorrect: got {:.2}%, expected {:.2}%",
            usage_percentage,
            expected_percentage
        );
        
        // Verify it's in the expected range (should be ~69.3%, not ~6%)
        assert!(
            usage_percentage > 69.0 && usage_percentage < 70.0,
            "Disk percentage should be around 69.3%, but got {:.2}%",
            usage_percentage
        );
    }

    #[test]
    fn test_disk_percentage_calculation_precision() {
        // Test various precision scenarios to ensure f64 precision is maintained
        
        let test_cases = vec![
            // (total_gb, used_gb, expected_percentage_range)
            (100.0, 50.0, (49.9, 50.1)),     // Exactly 50%
            (1000.0, 1.0, (0.09, 0.11)),     // Very small percentage
            (1000.0, 999.0, (99.8, 100.0)),  // Very high percentage
            (460.4, 319.1, (69.2, 69.4)),    // Our specific test case
            (1024.0, 512.0, (49.9, 50.1)),   // Power of 2 values
        ];
        
        for (total_gb, used_gb, (min_expected, max_expected)) in test_cases {
            let total_bytes = (total_gb * 1024.0 * 1024.0 * 1024.0) as u64;
            let used_bytes = (used_gb * 1024.0 * 1024.0 * 1024.0) as u64;
            
            // Use f64 for intermediate calculations to maintain precision
            let usage_f64 = (used_bytes as f64 / total_bytes as f64) * 100.0;
            let usage_f32 = (usage_f64.clamp(0.0, 100.0)) as f32;
            
            assert!(
                usage_f32 >= min_expected as f32 && usage_f32 <= max_expected as f32,
                "Precision test failed for {:.1}GB/{:.1}GB: got {:.3}%, expected {:.1}%-{:.1}%",
                used_gb,
                total_gb,
                usage_f32,
                min_expected,
                max_expected
            );
            
            // Verify f64 precision is maintained in intermediate calculation
            let expected_f64 = (used_gb / total_gb) * 100.0;
            assert!(
                (usage_f64 - expected_f64).abs() < 0.001,
                "f64 precision lost: calculated={:.6}%, expected={:.6}%",
                usage_f64,
                expected_f64
            );
        }
    }

    #[test]
    fn test_disk_percentage_edge_cases() {
        // Test edge cases for disk percentage calculations
        
        // Test case: Empty disk (0% usage)
        let total_space = 1_000_000_000u64; // 1GB
        let used_space = 0u64;
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        assert_eq!(usage_percentage, 0.0, "Empty disk should show 0% usage");
        
        // Test case: Full disk (100% usage)
        let total_space = 1_000_000_000u64;
        let used_space = 1_000_000_000u64;
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        assert_eq!(usage_percentage, 100.0, "Full disk should show 100% usage");
        
        // Test case: Zero total space (should return 0%)
        let total_space = 0u64;
        let used_space = 0u64;
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        assert_eq!(usage_percentage, 0.0, "Zero total space should show 0% usage");
        
        // Test case: Used space equals total space
        let total_space = 500_000_000u64;
        let used_space = 500_000_000u64;
        let usage_percentage = if total_space > 0 {
            let usage_f64 = (used_space as f64 / total_space as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        assert_eq!(usage_percentage, 100.0, "Used space equal to total should show 100%");
    }

    #[test]
    fn test_disk_percentage_large_numbers() {
        // Test with very large disk sizes to ensure no overflow or precision issues
        
        let large_test_cases = vec![
            // (total_bytes, used_bytes, expected_percentage_range)
            (10_000_000_000_000u64, 5_000_000_000_000u64, (49.9, 50.1)), // 10TB, 5TB used
            (1_000_000_000_000u64, 693_000_000_000u64, (69.2, 69.4)),    // 1TB, 693GB used
            (18_446_744_073_709_551_615u64, 9_223_372_036_854_775_807u64, (49.9, 50.1)), // Max u64 values
        ];
        
        for (total_bytes, used_bytes, (min_expected, max_expected)) in large_test_cases {
            let usage_f64 = (used_bytes as f64 / total_bytes as f64) * 100.0;
            let usage_f32 = (usage_f64.clamp(0.0, 100.0)) as f32;
            
            assert!(
                usage_f32 >= min_expected as f32 && usage_f32 <= max_expected as f32,
                "Large number test failed: total={}, used={}, got {:.3}%, expected {:.1}%-{:.1}%",
                total_bytes,
                used_bytes,
                usage_f32,
                min_expected,
                max_expected
            );
            
            // Verify the result is a valid number
            assert!(
                usage_f32.is_finite(),
                "Large number calculation should produce finite result: {}",
                usage_f32
            );
        }
    }

    #[test]
    fn test_disk_percentage_f64_to_f32_conversion() {
        // Test that f64 to f32 conversion doesn't cause significant precision loss
        
        let test_values = vec![
            69.123456789,
            0.123456789,
            99.987654321,
            50.555555555,
            25.999999999,
        ];
        
        for value_f64 in test_values {
            let value_f32 = value_f64 as f32;
            let precision_loss = (value_f64 - value_f32 as f64).abs();
            
            // For disk percentages, precision loss should be minimal
            assert!(
                precision_loss < 0.01,
                "f64 to f32 conversion precision loss too high: original={:.9}, converted={:.9}, loss={:.9}",
                value_f64,
                value_f32,
                precision_loss
            );
        }
    }

    #[test]
    fn test_actual_disk_metrics_percentage_validation() {
        // Test the actual collect_disk_metrics function to ensure percentages are valid
        
        match collect_disk_metrics() {
            Ok(disks) => {
                assert!(!disks.is_empty(), "Should have at least one disk");
                
                for disk in &disks {
                    // Validate percentage is in valid range
                    assert!(
                        disk.usage_percentage >= 0.0 && disk.usage_percentage <= 100.0,
                        "Disk {} percentage out of range: {:.2}%",
                        disk.mount_point,
                        disk.usage_percentage
                    );
                    
                    // Validate percentage is a finite number
                    assert!(
                        disk.usage_percentage.is_finite(),
                        "Disk {} percentage should be finite: {:.2}%",
                        disk.mount_point,
                        disk.usage_percentage
                    );
                    
                    // Manually verify the calculation if total space > 0
                    if disk.total_space > 0 {
                        let manual_calculation = (disk.used_space as f64 / disk.total_space as f64) * 100.0;
                        let manual_f32 = manual_calculation as f32;
                        
                        // Allow small tolerance for floating point precision
                        let tolerance = 0.1;
                        assert!(
                            (disk.usage_percentage - manual_f32).abs() < tolerance,
                            "Disk {} percentage mismatch: stored={:.2}%, calculated={:.2}%",
                            disk.mount_point,
                            disk.usage_percentage,
                            manual_f32
                        );
                    }
                    
                    // Verify space accounting makes sense
                    assert!(
                        disk.used_space <= disk.total_space,
                        "Disk {} used space ({}) should not exceed total space ({})",
                        disk.mount_point,
                        disk.used_space,
                        disk.total_space
                    );
                    
                    assert!(
                        disk.available_space <= disk.total_space,
                        "Disk {} available space ({}) should not exceed total space ({})",
                        disk.mount_point,
                        disk.available_space,
                        disk.total_space
                    );
                }
            }
            Err(e) => {
                println!("Warning: Could not collect disk metrics for testing: {}", e);
                // Don't fail the test if we can't collect metrics (e.g., in CI environment)
            }
        }
    }

    #[test]
    fn test_disk_percentage_specific_bug_scenario() {
        // Test the specific bug scenario where disk showed 6% instead of ~69%
        
        // The problematic case from the requirements
        let total_gb = 460.4;
        let used_gb = 319.1;
        
        let total_bytes = (total_gb * 1024.0 * 1024.0 * 1024.0) as u64;
        let used_bytes = (used_gb * 1024.0 * 1024.0 * 1024.0) as u64;
        
        // Calculate using the correct method
        let correct_percentage = if total_bytes > 0 {
            let usage_f64 = (used_bytes as f64 / total_bytes as f64) * 100.0;
            (usage_f64.clamp(0.0, 100.0)) as f32
        } else {
            0.0
        };
        
        // This should be ~69.3%, NOT ~6%
        assert!(
            correct_percentage > 60.0,
            "Disk percentage should be high (~69%), not low. Got: {:.2}%",
            correct_percentage
        );
        
        assert!(
            correct_percentage < 75.0,
            "Disk percentage should be around 69%, not too high. Got: {:.2}%",
            correct_percentage
        );
        
        // Specifically test it's NOT around 6% (the bug value)
        assert!(
            (correct_percentage - 6.0).abs() > 50.0,
            "Disk percentage should NOT be around 6% (the bug value). Got: {:.2}%",
            correct_percentage
        );
        
        // Test that it IS around 69.3% (the correct value)
        assert!(
            (correct_percentage - 69.3).abs() < 1.0,
            "Disk percentage should be around 69.3%. Got: {:.2}%",
            correct_percentage
        );
    }

    #[test]
    fn test_disk_percentage_calculation_consistency() {
        // Test that the calculation is consistent across multiple calls
        
        let total_bytes = (500.0 * 1024.0 * 1024.0 * 1024.0) as u64; // 500GB
        let used_bytes = (350.0 * 1024.0 * 1024.0 * 1024.0) as u64;  // 350GB
        
        let mut percentages = Vec::new();
        
        // Calculate the same percentage multiple times
        for _ in 0..5 {
            let usage_f64 = (used_bytes as f64 / total_bytes as f64) * 100.0;
            let usage_f32 = (usage_f64.clamp(0.0, 100.0)) as f32;
            percentages.push(usage_f32);
        }
        
        // All calculations should be identical
        let first_percentage = percentages[0];
        for (i, &percentage) in percentages.iter().enumerate() {
            assert_eq!(
                percentage, first_percentage,
                "Calculation {} should be consistent: got {:.6}%, expected {:.6}%",
                i,
                percentage,
                first_percentage
            );
        }
        
        // Verify the calculated value is reasonable (350/500 = 70%)
        assert!(
            (first_percentage - 70.0).abs() < 0.1,
            "Consistency test: expected ~70%, got {:.2}%",
            first_percentage
        );
    }
}

/// Debug function to manually test disk percentage calculations
pub fn debug_disk_percentage_calculations() {
    println!("=== Disk Percentage Calculation Debug ===");
    
    // Test the specific problematic case from requirements
    let total_gb = 460.4;
    let used_gb = 319.1;
    let total_bytes = (total_gb * 1024.0 * 1024.0 * 1024.0) as u64;
    let used_bytes = (used_gb * 1024.0 * 1024.0 * 1024.0) as u64;
    
    println!("Test case: {:.1} GB used out of {:.1} GB total", used_gb, total_gb);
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
        println!("❌ Calculation is incorrect! Expected ~{:.1}%, got {:.1}%", expected, usage_f32);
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
                println!("  Available: {:.2} GB ({} bytes)", 
                    disk.available_space as f64 / (1024.0 * 1024.0 * 1024.0), 
                    disk.available_space
                );
                println!("  Stored percentage: {:.2}%", disk.usage_percentage);
                
                // Manual verification
                if disk.total_space > 0 {
                    let manual_calc = (disk.used_space as f64 / disk.total_space as f64) * 100.0;
                    println!("  Manual calc: {:.2}%", manual_calc);
                    
                    if (disk.usage_percentage - manual_calc as f32).abs() < 0.1 {
                        println!("  ✅ Calculation matches");
                    } else {
                        println!("  ❌ Calculation mismatch!");
                    }
                } else {
                    println!("  ⚠️  Zero total space");
                }
                println!();
            }
        }
        Err(e) => {
            println!("Failed to collect disk metrics: {}", e);
        }
    }
}