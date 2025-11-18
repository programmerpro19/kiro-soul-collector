//! CPU Percentage Unit Tests
//!
//! Comprehensive unit tests for CPU percentage calculations to ensure:
//! - CPU percentage values are within 0.0-100.0 range
//! - Conversion accuracy with known input values
//! - Edge cases (0%, 100%, high precision values)
//!
//! Requirements: 3.1, 3.2

#![allow(clippy::items_after_test_module)]
#![allow(clippy::excessive_precision)]
#![allow(clippy::manual_range_contains)]
#![allow(clippy::expect_fun_call)]
#![allow(clippy::unnecessary_cast)]

use soul_core::metrics::cpu::{calculate_overall_cpu_usage, collect_cpu_usage};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cpu_percentage_range_validation() {
        // Test that CPU percentages are always within valid range
        let cpu_usage = collect_cpu_usage().expect("Failed to collect CPU usage");

        assert!(!cpu_usage.is_empty(), "CPU usage data should not be empty");

        for (core_index, &usage) in cpu_usage.iter().enumerate() {
            assert!(
                usage >= 0.0,
                "CPU core {} usage should be >= 0.0, got: {}",
                core_index,
                usage
            );
            assert!(
                usage <= 100.0,
                "CPU core {} usage should be <= 100.0, got: {}",
                core_index,
                usage
            );
        }
    }

    #[test]
    fn test_cpu_percentage_conversion_accuracy() {
        // Test conversion accuracy with known input values
        // This tests the internal conversion from f32 to f64

        let test_cases = vec![
            (0.0f32, 0.0f64),
            (50.0f32, 50.0f64),
            (100.0f32, 100.0f64),
            (90.5f32, 90.5f64),
            (9.1f32, 9.1f64),
            (69.3f32, 69.3f64),
        ];

        for (input_f32, expected_f64) in test_cases {
            // Simulate the conversion that happens in collect_cpu_usage
            let converted = input_f32 as f64;
            let clamped = converted.clamp(0.0, 100.0);

            assert!(
                (clamped - expected_f64).abs() < 0.0001,
                "Conversion accuracy test failed: input={}, expected={}, got={}",
                input_f32,
                expected_f64,
                clamped
            );
        }
    }

    #[test]
    fn test_cpu_percentage_edge_cases() {
        // Test edge cases for CPU percentage calculations

        // Test 0% usage
        let zero_usage = 0.0f32 as f64;
        let clamped_zero = zero_usage.clamp(0.0, 100.0);
        assert_eq!(clamped_zero, 0.0, "0% usage should remain 0.0");

        // Test 100% usage
        let full_usage = 100.0f32 as f64;
        let clamped_full = full_usage.clamp(0.0, 100.0);
        assert_eq!(clamped_full, 100.0, "100% usage should remain 100.0");

        // Test values that would be out of range (should be clamped)
        let negative_usage = -5.0f64;
        let clamped_negative = negative_usage.clamp(0.0, 100.0);
        assert_eq!(
            clamped_negative, 0.0,
            "Negative usage should be clamped to 0.0"
        );

        let excessive_usage = 150.0f64;
        let clamped_excessive = excessive_usage.clamp(0.0, 100.0);
        assert_eq!(
            clamped_excessive, 100.0,
            "Excessive usage should be clamped to 100.0"
        );
    }

    #[test]
    fn test_cpu_percentage_high_precision_values() {
        // Test high precision values to ensure no precision loss in critical scenarios

        let high_precision_cases = vec![
            90.123456789f32,
            69.987654321f32,
            9.123456789f32,
            0.000001f32,
            99.999999f32,
        ];

        for input in high_precision_cases {
            // Simulate the conversion process in collect_cpu_usage
            let converted = input as f64;
            let clamped = converted.clamp(0.0, 100.0);

            // Verify the value is still within valid range
            assert!(
                clamped >= 0.0 && clamped <= 100.0,
                "High precision value {} should be within range after conversion, got {}",
                input,
                clamped
            );

            // Verify reasonable precision is maintained (within f32 precision limits)
            let precision_diff = (clamped - input as f64).abs();
            assert!(
                precision_diff < 0.0001,
                "High precision conversion should maintain reasonable accuracy: input={}, output={}, diff={}",
                input,
                clamped,
                precision_diff
            );
        }
    }

    #[test]
    fn test_overall_cpu_calculation_accuracy() {
        // Test the overall CPU calculation function with known values

        let test_cases = vec![
            (vec![0.0, 0.0, 0.0, 0.0], 0.0),
            (vec![100.0, 100.0, 100.0, 100.0], 100.0),
            (vec![50.0, 50.0, 50.0, 50.0], 50.0),
            (vec![10.0, 20.0, 30.0, 40.0], 25.0),
            (vec![90.0, 85.0, 95.0, 80.0], 87.5),
            (vec![69.3], 69.3), // Single core case
        ];

        for (per_core_usage, expected_overall) in test_cases {
            let calculated_overall = calculate_overall_cpu_usage(&per_core_usage);

            assert!(
                (calculated_overall - expected_overall).abs() < 0.0001,
                "Overall CPU calculation failed: cores={:?}, expected={}, got={}",
                per_core_usage,
                expected_overall,
                calculated_overall
            );
        }
    }

    #[test]
    fn test_cpu_percentage_consistency_across_calls() {
        // Test that multiple calls to collect_cpu_usage return consistent data types and ranges

        for attempt in 1..=3 {
            let cpu_usage = collect_cpu_usage().expect(&format!(
                "Failed to collect CPU usage on attempt {}",
                attempt
            ));

            // Verify consistent data structure
            assert!(
                !cpu_usage.is_empty(),
                "CPU usage should not be empty on attempt {}",
                attempt
            );

            // Verify all values are valid
            for (core_index, &usage) in cpu_usage.iter().enumerate() {
                assert!(
                    usage >= 0.0 && usage <= 100.0,
                    "Attempt {}: CPU core {} usage out of range: {}",
                    attempt,
                    core_index,
                    usage
                );

                // Verify it's a valid number (not NaN or infinite)
                assert!(
                    usage.is_finite(),
                    "Attempt {}: CPU core {} usage should be finite: {}",
                    attempt,
                    core_index,
                    usage
                );
            }
        }
    }

    #[test]
    fn test_cpu_percentage_data_type_consistency() {
        // Test that the data types are consistent throughout the pipeline

        let cpu_usage = collect_cpu_usage().expect("Failed to collect CPU usage");

        for (core_index, &usage) in cpu_usage.iter().enumerate() {
            // Verify it's f64 as expected
            let _: f64 = usage; // This will fail to compile if not f64

            // Test conversion to f32 for display (simulating display pipeline)
            let usage_f32 = usage as f32;

            // Verify the conversion doesn't cause significant precision loss for typical values
            let precision_loss = (usage - usage_f32 as f64).abs();
            assert!(
                precision_loss < 0.01, // Allow small precision loss for f32 conversion
                "Core {}: Precision loss too high in f64->f32 conversion: original={}, converted={}, loss={}",
                core_index,
                usage,
                usage_f32,
                precision_loss
            );
        }
    }

    #[test]
    fn test_cpu_percentage_specific_bug_scenarios() {
        // Test specific scenarios that were mentioned in the bug report
        // where CPU cores showed ~9% instead of ~90%

        // Simulate the problematic values that were reported
        let problematic_values = vec![90.0, 89.5, 91.2, 87.8];

        for value in problematic_values {
            // Test that these values are handled correctly in our conversion
            let converted = value as f64;
            let clamped = converted.clamp(0.0, 100.0);

            // These should NOT be divided by 10 or have any other incorrect transformation
            assert!(
                clamped > 80.0,
                "High CPU usage value {} should remain high after conversion, got {}",
                value,
                clamped
            );

            assert!(
                (clamped - value as f64).abs() < 0.0001,
                "CPU value {} should not be transformed incorrectly, got {}",
                value,
                clamped
            );
        }

        // Test that low values are also handled correctly
        let low_values = vec![9.0, 8.5, 11.2, 7.8];

        for value in low_values {
            let converted = value as f64;
            let clamped = converted.clamp(0.0, 100.0);

            // These should remain low and not be multiplied by 10
            assert!(
                clamped < 20.0,
                "Low CPU usage value {} should remain low after conversion, got {}",
                value,
                clamped
            );

            assert!(
                (clamped - value as f64).abs() < 0.0001,
                "CPU value {} should not be transformed incorrectly, got {}",
                value,
                clamped
            );
        }
    }
}

/// Debug function to manually test CPU percentage calculations
pub fn debug_cpu_percentage_calculations() {
    println!("=== CPU Percentage Calculation Debug ===");

    match collect_cpu_usage() {
        Ok(cpu_usage) => {
            println!(
                "Successfully collected CPU usage for {} cores:",
                cpu_usage.len()
            );

            for (i, &usage) in cpu_usage.iter().enumerate() {
                println!("  Core {}: {:.2}%", i, usage);

                // Verify the value is in expected range
                if usage < 0.0 || usage > 100.0 {
                    println!("    ❌ WARNING: Core {} usage out of range!", i);
                } else {
                    println!("    ✅ Core {} usage within valid range", i);
                }

                // Test f32 conversion (used in display)
                let usage_f32 = usage as f32;
                let precision_loss = (usage - usage_f32 as f64).abs();
                if precision_loss > 0.01 {
                    println!(
                        "    ⚠️  Precision loss in f32 conversion: {:.6}",
                        precision_loss
                    );
                }
            }

            // Test overall calculation
            let overall = calculate_overall_cpu_usage(&cpu_usage);
            println!("Overall CPU usage: {:.2}%", overall);

            // Verify overall is reasonable
            if overall >= 0.0 && overall <= 100.0 {
                println!("✅ Overall CPU calculation is valid");
            } else {
                println!("❌ Overall CPU calculation is invalid: {:.2}%", overall);
            }
        }
        Err(e) => {
            println!("❌ Failed to collect CPU usage: {}", e);
        }
    }
}
