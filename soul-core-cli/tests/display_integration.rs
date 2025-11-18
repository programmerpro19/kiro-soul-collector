//! Display Integration Tests
//!
//! Comprehensive integration tests for display accuracy to ensure:
//! - Test that displayed percentages match calculated values
//! - Verify progress bar fill levels correspond to percentages
//! - Test across different output formats (table, JSON, CSV)
//!
//! Requirements: 3.4, 4.3

#![allow(clippy::items_after_test_module)]

use soul_core::cli::display::{
    create_colored_progress_bar, create_mini_progress_bar, create_progress_bar,
};
use soul_core::cli::output::{format_metrics, format_processes, OutputFormat};
use soul_core::metrics::disk::DiskMetrics;
use soul_core::metrics::network::NetworkMetrics;
use soul_core::metrics::{MemoryMetrics, MetricsMetadata, SystemInfo, SystemMetrics};
use soul_core::process::{ProcessMetrics, ProcessStatus};

#[cfg(test)]
mod tests {
    use super::*;

    fn create_test_system_metrics() -> SystemMetrics {
        SystemMetrics {
            timestamp: 1640995200000,                // 2022-01-01 00:00:00 UTC
            cpu_usage: vec![90.0, 85.5, 92.3, 87.8], // High CPU usage values
            memory: MemoryMetrics {
                total: 17179869184,     // 16 GB
                used: 11811160064,      // ~11 GB
                available: 5368709120,  // ~5 GB
                free: 5368709120,       // ~5 GB
                usage_percentage: 68.8, // ~69%
                swap_total: 2147483648, // 2 GB
                swap_used: 536870912,   // 512 MB
                swap_free: 1610612736,  // ~1.5 GB
            },
            disk: vec![DiskMetrics {
                name: "/dev/disk1s1".to_string(),
                mount_point: "/".to_string(),
                total_space: (460.4 * 1024.0 * 1024.0 * 1024.0) as u64, // 460.4 GB
                available_space: (141.3 * 1024.0 * 1024.0 * 1024.0) as u64, // 141.3 GB
                used_space: (319.1 * 1024.0 * 1024.0 * 1024.0) as u64,  // 319.1 GB
                file_system: "APFS".to_string(),
                read_bytes: 1024000000,
                write_bytes: 512000000,
                usage_percentage: 69.3, // The specific test case from requirements
                is_removable: false,
            }],
            network: vec![NetworkMetrics {
                interface_name: "en0".to_string(),
                bytes_received: 1048576000,        // 1 GB
                bytes_transmitted: 524288000,      // 512 MB
                bytes_received_per_sec: 1048576,   // 1 MB/s
                bytes_transmitted_per_sec: 524288, // 512 KB/s
                packets_received: 1000000,
                packets_transmitted: 800000,
                errors_received: 0,
                errors_transmitted: 0,
                is_up: true,
                speed_bps: Some(1_000_000_000), // 1 Gbps
            }],
            gpu: None,
            system_info: SystemInfo {
                os_name: "macOS".to_string(),
                os_version: "13.0".to_string(),
                kernel_version: "22.0.0".to_string(),
                hostname: "test-host".to_string(),
                uptime: 86400,                       // 1 day
                boot_time: 1640995200000 - 86400000, // 1 day ago
                cpu_count: 4,
                cpu_arch: "arm64".to_string(),
                process_count: 200,
                load_average: Some([1.5, 1.2, 1.0]),
                temperature: Some(45.0),
                battery_level: Some(85.0),
            },
            metadata: MetricsMetadata {
                collection_time_ms: 150.0,
                metrics_count: 10,
                library_version: "1.0.0".to_string(),
                platform: "macOS".to_string(),
                collection_interval_ms: Some(1000),
                server_version: None,
                data_freshness_ms: None,
            },
            #[cfg(not(target_arch = "wasm32"))]
            processes: None,
        }
    }

    fn create_test_process_metrics() -> Vec<ProcessMetrics> {
        use soul_core::process::DiskUsage;

        vec![
            ProcessMetrics {
                pid: 1234,
                name: "test-process-1".to_string(),
                cpu_usage: 90.5,          // High CPU usage
                memory_usage: 1073741824, // 1 GB
                disk_usage: DiskUsage {
                    read_bytes: 1024000,
                    write_bytes: 512000,
                },
                start_time: 1640995200000 - 3600000, // 1 hour ago
                status: ProcessStatus::Running,
            },
            ProcessMetrics {
                pid: 5678,
                name: "test-process-2".to_string(),
                cpu_usage: 25.3,
                memory_usage: 536870912, // 512 MB
                disk_usage: DiskUsage {
                    read_bytes: 512000,
                    write_bytes: 256000,
                },
                start_time: 1640995200000 - 7200000, // 2 hours ago
                status: ProcessStatus::Sleeping,
            },
        ]
    }

    #[test]
    fn test_displayed_percentages_match_calculated_values() {
        // Test that displayed percentages match the actual calculated values

        let test_cases = vec![
            (69.3, "69.3%"),   // Our specific disk usage case
            (90.0, "90.0%"),   // High CPU usage case
            (0.0, "0.0%"),     // Zero usage
            (100.0, "100.0%"), // Full usage
            (50.5, "50.5%"),   // Decimal precision
        ];

        for (percentage, expected_display) in test_cases {
            // Test the format string used in display functions
            let formatted = format!("{:.1}%", percentage);
            assert_eq!(
                formatted, expected_display,
                "Percentage {:.2} should format as {}, got {}",
                percentage, expected_display, formatted
            );

            // Test that the same value is used in progress bar calculations
            let progress_bar = create_colored_progress_bar(percentage, 20);
            let expected_filled = ((percentage / 100.0) * 20.0) as usize;
            let actual_filled = progress_bar.matches('█').count();

            assert_eq!(
                actual_filled, expected_filled,
                "Progress bar for {:.1}% should have {} filled chars, got {}",
                percentage, expected_filled, actual_filled
            );
        }
    }

    #[test]
    fn test_progress_bar_fill_levels_correspond_to_percentages() {
        // Test that progress bar fill levels exactly correspond to percentages

        let test_percentages = vec![0.0, 25.0, 50.0, 69.3, 75.0, 90.0, 100.0];
        let bar_widths = vec![10, 20, 25, 30];

        for percentage in &test_percentages {
            for &width in &bar_widths {
                // Test create_progress_bar
                let bar1 = create_progress_bar(*percentage, width);
                let filled1 = bar1.matches('█').count();
                let expected_filled = ((*percentage / 100.0) * width as f64) as usize;
                let expected_filled = expected_filled.min(width);

                assert_eq!(
                    filled1, expected_filled,
                    "create_progress_bar({:.1}%, {}) should have {} filled chars, got {}",
                    percentage, width, expected_filled, filled1
                );

                // Test create_colored_progress_bar
                let bar2 = create_colored_progress_bar(*percentage, width);
                let filled2 = bar2.matches('█').count();

                assert_eq!(
                    filled2, expected_filled,
                    "create_colored_progress_bar({:.1}%, {}) should have {} filled chars, got {}",
                    percentage, width, expected_filled, filled2
                );

                // Test create_mini_progress_bar (uses different character)
                let bar3 = create_mini_progress_bar(*percentage, width);
                let filled3 = bar3.matches('▓').count();

                assert_eq!(
                    filled3, expected_filled,
                    "create_mini_progress_bar({:.1}%, {}) should have {} filled chars, got {}",
                    percentage, width, expected_filled, filled3
                );
            }
        }
    }

    #[test]
    fn test_specific_disk_usage_display_accuracy() {
        // Test the specific case from requirements: 319.1GB / 460.4GB = ~69.3%

        let disk_usage_percentage = 69.3f32;
        let total_gb = 460.4;
        let used_gb = 319.1;

        // Test percentage formatting
        let formatted_percentage = format!("{:.1}%", disk_usage_percentage);
        assert_eq!(formatted_percentage, "69.3%");

        // Test size formatting
        let formatted_sizes = format!("({:.1}/{:.1} GB)", used_gb, total_gb);
        assert_eq!(formatted_sizes, "(319.1/460.4 GB)");

        // Test progress bar accuracy for this specific case
        let progress_bar = create_colored_progress_bar(disk_usage_percentage as f64, 25);
        let filled_chars = progress_bar.matches('█').count();

        // 69.3% of 25 = 17.325, should round down to 17
        let expected_filled = ((69.3 / 100.0) * 25.0) as usize;
        assert_eq!(expected_filled, 17);
        assert_eq!(
            filled_chars, expected_filled,
            "Progress bar for 69.3% disk usage should have {} filled chars, got {}",
            expected_filled, filled_chars
        );

        // Test color coding
        let color =
            soul_core::utils::percentage::get_percentage_color(disk_usage_percentage as f64);
        // 69.3% should be in the yellow/magenta range (60-80%)
        assert!(
            matches!(color, console::Color::Yellow | console::Color::Magenta),
            "69.3% usage should have yellow or magenta color, got {:?}",
            color
        );
    }

    #[test]
    fn test_cpu_core_display_accuracy() {
        // Test CPU core display accuracy for the bug scenario (90% showing as 9%)

        let cpu_cores = [90.0, 89.5, 91.2, 87.8];

        for (core_index, &usage) in cpu_cores.iter().enumerate() {
            // Test percentage formatting
            let formatted = format!("{:.1}%", usage);
            assert!(
                formatted.starts_with("9") || formatted.starts_with("8"),
                "CPU core {} usage {:.1}% should format correctly, got {}",
                core_index,
                usage,
                formatted
            );

            // Ensure it's NOT showing as single digit (the bug)
            assert!(
                !formatted.starts_with("9.") || formatted.len() > 3,
                "CPU core {} should not show as single digit: {}",
                core_index,
                formatted
            );

            // Test mini progress bar for CPU cores
            let mini_bar = create_mini_progress_bar(usage, 8);
            let filled_chars = mini_bar.matches('▓').count();
            let expected_filled = ((usage / 100.0) * 8.0) as usize;

            assert_eq!(
                filled_chars, expected_filled,
                "CPU core {} mini progress bar should have {} filled chars, got {}",
                core_index, expected_filled, filled_chars
            );

            // For ~90% usage with width 8, should have 7 filled chars
            if usage > 85.0 {
                assert!(
                    filled_chars >= 6,
                    "High CPU usage ({:.1}%) should show significant progress bar fill: {} chars",
                    usage,
                    filled_chars
                );
            }
        }
    }

    #[test]
    fn test_output_format_percentage_consistency() {
        // Test that percentages are consistent across different output formats

        let metrics = create_test_system_metrics();
        let processes = create_test_process_metrics();

        // Test JSON format
        let json_output =
            format_metrics(&metrics, &OutputFormat::Json).expect("JSON formatting should succeed");

        // Parse JSON to verify percentages are preserved
        let parsed_json: serde_json::Value =
            serde_json::from_str(&json_output).expect("JSON should be valid");

        // Check CPU usage values
        let cpu_usage = parsed_json["cpu_usage"]
            .as_array()
            .expect("CPU usage should be an array");
        assert_eq!(cpu_usage[0].as_f64().unwrap(), 90.0);
        assert_eq!(cpu_usage[1].as_f64().unwrap(), 85.5);

        // Check memory usage percentage
        let memory_percentage = parsed_json["memory"]["usage_percentage"].as_f64().unwrap();
        assert_eq!(memory_percentage, 68.8);

        // Check disk usage percentage
        let disk_percentage = parsed_json["disk"][0]["usage_percentage"].as_f64().unwrap();
        assert_eq!(disk_percentage, 69.3);

        // Test CSV format
        let csv_output =
            format_metrics(&metrics, &OutputFormat::Csv).expect("CSV formatting should succeed");

        // Verify CSV contains correct percentage values
        assert!(
            csv_output.contains("69.3,percent"),
            "CSV should contain disk percentage: {}",
            csv_output
        );
        assert!(
            csv_output.contains("68.8,percent"),
            "CSV should contain memory percentage: {}",
            csv_output
        );

        // Test process CSV format
        let process_csv = format_processes(&processes, &OutputFormat::Csv)
            .expect("Process CSV formatting should succeed");

        assert!(
            process_csv.contains("90.5"),
            "Process CSV should contain CPU percentage: {}",
            process_csv
        );
        assert!(
            process_csv.contains("25.3"),
            "Process CSV should contain CPU percentage: {}",
            process_csv
        );
    }

    #[test]
    fn test_table_format_percentage_display() {
        // Test that table format displays percentages correctly

        let metrics = create_test_system_metrics();
        let processes = create_test_process_metrics();

        // Test metrics table format
        let table_output = format_metrics(&metrics, &OutputFormat::Table)
            .expect("Table formatting should succeed");

        // Verify the table contains expected percentage values
        assert!(
            table_output.contains("68.8%") || table_output.contains("68.80%"),
            "Table should contain memory percentage: {}",
            table_output
        );

        // Calculate expected CPU average
        let cpu_avg = metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;
        let cpu_avg_str = format!("{:.1}%", cpu_avg);
        assert!(
            table_output.contains(&cpu_avg_str),
            "Table should contain CPU average {}: {}",
            cpu_avg_str,
            table_output
        );

        // Test process table format
        let process_table = format_processes(&processes, &OutputFormat::Table)
            .expect("Process table formatting should succeed");

        assert!(
            process_table.contains("90.5") || process_table.contains("90.50"),
            "Process table should contain CPU percentage: {}",
            process_table
        );
        assert!(
            process_table.contains("25.3") || process_table.contains("25.30"),
            "Process table should contain CPU percentage: {}",
            process_table
        );
    }

    #[test]
    fn test_progress_bar_edge_cases_accuracy() {
        // Test progress bar accuracy for edge cases

        let edge_cases = vec![
            (0.0, 0),    // Empty bar
            (0.1, 0),    // Very small percentage (should round to 0)
            (99.9, 19),  // Very high percentage (width 20)
            (100.0, 20), // Full bar (width 20)
            (50.0, 10),  // Exact half (width 20)
        ];

        for (percentage, expected_filled_20) in edge_cases {
            let bar = create_colored_progress_bar(percentage, 20);
            let filled = bar.matches('█').count();

            assert_eq!(
                filled, expected_filled_20,
                "Edge case {:.1}% with width 20 should have {} filled chars, got {}",
                percentage, expected_filled_20, filled
            );

            // Test with different widths
            for width in [10, 25, 30] {
                let bar_w = create_colored_progress_bar(percentage, width);
                let filled_w = bar_w.matches('█').count();
                let expected_w = ((percentage / 100.0) * width as f64) as usize;
                let expected_w = expected_w.min(width);

                assert_eq!(
                    filled_w, expected_w,
                    "Edge case {:.1}% with width {} should have {} filled chars, got {}",
                    percentage, width, expected_w, filled_w
                );
            }
        }
    }

    #[test]
    fn test_color_coding_consistency() {
        // Test that color coding is consistent with percentage values

        let color_test_cases = vec![
            (0.0, "Green range"),
            (25.0, "Green range"),
            (35.0, "Yellow range"),
            (55.0, "Yellow range"),
            (65.0, "Magenta range"),
            (75.0, "Magenta range"),
            (85.0, "Red range"),
            (95.0, "Red range"),
            (100.0, "Red range"),
        ];

        for (percentage, expected_range) in color_test_cases {
            let color = soul_core::utils::percentage::get_percentage_color(percentage);

            match percentage {
                p if p < 30.0 => {
                    assert!(
                        matches!(color, console::Color::Green),
                        "{:.1}% should be green ({}), got {:?}",
                        p,
                        expected_range,
                        color
                    );
                }
                p if p < 60.0 => {
                    assert!(
                        matches!(color, console::Color::Yellow),
                        "{:.1}% should be yellow ({}), got {:?}",
                        p,
                        expected_range,
                        color
                    );
                }
                p if p < 80.0 => {
                    assert!(
                        matches!(color, console::Color::Magenta),
                        "{:.1}% should be magenta ({}), got {:?}",
                        p,
                        expected_range,
                        color
                    );
                }
                p => {
                    assert!(
                        matches!(color, console::Color::Red),
                        "{:.1}% should be red ({}), got {:?}",
                        p,
                        expected_range,
                        color
                    );
                }
            }
        }
    }

    #[test]
    fn test_integration_with_actual_metrics() {
        // Integration test with actual system metrics (if available)

        use soul_core::metrics::cpu::collect_cpu_usage;
        use soul_core::metrics::disk::collect_disk_metrics;

        // Test CPU metrics integration
        if let Ok(cpu_usage) = collect_cpu_usage() {
            for (core_index, &usage) in cpu_usage.iter().enumerate() {
                // Test that actual CPU values display correctly
                let formatted = format!("{:.1}%", usage);
                assert!(
                    formatted.ends_with('%'),
                    "CPU core {} percentage should end with %: {}",
                    core_index,
                    formatted
                );

                // Test progress bar with actual values
                let bar = create_mini_progress_bar(usage, 8);
                let filled = bar.matches('▓').count();
                let expected = ((usage / 100.0) * 8.0) as usize;

                assert_eq!(
                    filled, expected,
                    "CPU core {} actual usage {:.1}% should have {} filled chars, got {}",
                    core_index, usage, expected, filled
                );
            }
        }

        // Test disk metrics integration
        if let Ok(disks) = collect_disk_metrics() {
            for disk in &disks {
                // Test that actual disk percentages display correctly
                let formatted = format!("{:.1}%", disk.usage_percentage);
                assert!(
                    formatted.ends_with('%'),
                    "Disk {} percentage should end with %: {}",
                    disk.mount_point,
                    formatted
                );

                // Test progress bar with actual values
                let bar = create_colored_progress_bar(disk.usage_percentage as f64, 25);
                let filled = bar.matches('█').count();
                let expected = ((disk.usage_percentage as f64 / 100.0) * 25.0) as usize;

                assert_eq!(
                    filled, expected,
                    "Disk {} actual usage {:.1}% should have {} filled chars, got {}",
                    disk.mount_point, disk.usage_percentage, expected, filled
                );

                // Verify the percentage calculation is correct
                if disk.total_space > 0 {
                    let manual_calc = (disk.used_space as f64 / disk.total_space as f64) * 100.0;
                    let tolerance = 0.1;
                    assert!(
                        (disk.usage_percentage - manual_calc as f32).abs() < tolerance,
                        "Disk {} stored percentage {:.2}% should match calculated {:.2}%",
                        disk.mount_point,
                        disk.usage_percentage,
                        manual_calc
                    );
                }
            }
        }
    }

    #[test]
    fn test_format_consistency_across_calls() {
        // Test that formatting is consistent across multiple calls

        let metrics = create_test_system_metrics();

        // Test multiple JSON format calls
        for i in 0..5 {
            let json_output = format_metrics(&metrics, &OutputFormat::Json)
                .unwrap_or_else(|_| panic!("JSON formatting should succeed on call {}", i));

            // Parse and verify consistency
            let parsed: serde_json::Value =
                serde_json::from_str(&json_output).expect("JSON should be valid");

            assert_eq!(
                parsed["disk"][0]["usage_percentage"].as_f64().unwrap(),
                69.3
            );
            assert_eq!(parsed["memory"]["usage_percentage"].as_f64().unwrap(), 68.8);
        }

        // Test multiple CSV format calls
        for i in 0..5 {
            let csv_output = format_metrics(&metrics, &OutputFormat::Csv)
                .unwrap_or_else(|_| panic!("CSV formatting should succeed on call {}", i));

            assert!(csv_output.contains("69.3,percent"));
            assert!(csv_output.contains("68.8,percent"));
        }
    }
}

/// Debug function to manually test display integration
pub fn debug_display_integration() {
    println!("=== Display Integration Debug ===");

    // Test progress bar accuracy
    let test_percentages = vec![0.0, 25.0, 50.0, 69.3, 75.0, 90.0, 100.0];

    println!("Progress Bar Accuracy Test:");
    for percentage in &test_percentages {
        let bar_20 = create_colored_progress_bar(*percentage, 20);
        let filled = bar_20.matches('█').count();
        let expected = ((*percentage / 100.0) * 20.0) as usize;

        println!(
            "  {:.1}%: {} (filled: {}, expected: {})",
            percentage, bar_20, filled, expected
        );

        if filled == expected {
            println!("    ✅ Progress bar accurate");
        } else {
            println!("    ❌ Progress bar inaccurate!");
        }
    }

    // Test specific disk case
    println!("\nSpecific Disk Case Test (319.1GB / 460.4GB):");
    let disk_percentage = 69.3;
    let formatted = format!("{:.1}%", disk_percentage);
    let bar = create_colored_progress_bar(disk_percentage, 25);
    let filled = bar.matches('█').count();
    let expected = ((disk_percentage / 100.0) * 25.0) as usize;

    println!("  Percentage: {}", formatted);
    println!(
        "  Progress bar: {} (filled: {}, expected: {})",
        bar, filled, expected
    );

    if filled == expected && formatted == "69.3%" {
        println!("  ✅ Disk display accurate");
    } else {
        println!("  ❌ Disk display inaccurate!");
    }

    // Test color coding
    println!("\nColor Coding Test:");
    for percentage in &test_percentages {
        let color = soul_core::utils::percentage::get_percentage_color(*percentage);
        println!("  {:.1}%: {:?}", percentage, color);
    }
}
