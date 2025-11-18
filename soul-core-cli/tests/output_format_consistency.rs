//! Output Format Consistency Tests
//!
//! Tests to ensure percentage accuracy across table, JSON, and CSV output formats.

#[cfg(test)]
mod tests {
    use soul_core::cli::output::{format_metrics, format_processes, OutputFormat};
    use soul_core::metrics::{DiskMetrics, MemoryMetrics, MetricsMetadata, SystemMetrics};
    use soul_core::process::{DiskUsage, ProcessMetrics, ProcessStatus};
    use soul_core::utils::percentage;

    /// Test that percentage values are consistent across all output formats
    #[test]
    fn test_percentage_consistency_across_formats() {
        let metrics = create_test_system_metrics();

        // Format in all three formats
        let json_output = format_metrics(&metrics, &OutputFormat::Json).unwrap();
        let table_output = format_metrics(&metrics, &OutputFormat::Table).unwrap();
        let csv_output = format_metrics(&metrics, &OutputFormat::Csv).unwrap();

        // Parse JSON to verify percentage values
        let json_metrics: SystemMetrics = serde_json::from_str(&json_output).unwrap();

        // Verify CPU percentages are identical
        assert_eq!(json_metrics.cpu_usage, metrics.cpu_usage);

        // Verify memory percentage is identical
        assert_eq!(
            json_metrics.memory.usage_percentage,
            metrics.memory.usage_percentage
        );

        // Verify disk percentages are identical
        for (original, parsed) in metrics.disk.iter().zip(json_metrics.disk.iter()) {
            assert_eq!(original.usage_percentage, parsed.usage_percentage);
        }

        // Check that table format contains the same percentage values
        let cpu_avg = metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;
        let expected_cpu_display = percentage::format_percentage(cpu_avg);
        let expected_memory_display =
            percentage::format_percentage(metrics.memory.usage_percentage as f64);

        assert!(
            table_output.contains(&expected_cpu_display),
            "Table output should contain CPU percentage: {}",
            expected_cpu_display
        );
        assert!(
            table_output.contains(&expected_memory_display),
            "Table output should contain memory percentage: {}",
            expected_memory_display
        );

        // Check that CSV format contains the same percentage values (without % symbol)
        let expected_cpu_csv = percentage::format_percentage_csv(cpu_avg);
        let expected_memory_csv =
            percentage::format_percentage_csv(metrics.memory.usage_percentage as f64);

        assert!(
            csv_output.contains(&expected_cpu_csv),
            "CSV output should contain CPU percentage: {}",
            expected_cpu_csv
        );
        assert!(
            csv_output.contains(&expected_memory_csv),
            "CSV output should contain memory percentage: {}",
            expected_memory_csv
        );

        // Verify disk percentages in CSV
        for disk in &metrics.disk {
            let expected_disk_csv = percentage::format_percentage_csv(disk.usage_percentage as f64);
            assert!(
                csv_output.contains(&expected_disk_csv),
                "CSV output should contain disk percentage: {}",
                expected_disk_csv
            );
        }
    }

    /// Test process percentage consistency across formats
    #[test]
    fn test_process_percentage_consistency_across_formats() {
        let processes = create_test_processes();

        // Format in all three formats
        let json_output = format_processes(&processes, &OutputFormat::Json).unwrap();
        let table_output = format_processes(&processes, &OutputFormat::Table).unwrap();
        let csv_output = format_processes(&processes, &OutputFormat::Csv).unwrap();

        // Parse JSON to verify percentage values
        let json_processes: Vec<ProcessMetrics> = serde_json::from_str(&json_output).unwrap();

        // Verify CPU percentages are identical
        for (original, parsed) in processes.iter().zip(json_processes.iter()) {
            assert_eq!(original.cpu_usage, parsed.cpu_usage);
        }

        // Check that table and CSV formats contain the same percentage values
        for process in &processes {
            let expected_percentage_display =
                percentage::format_percentage(process.cpu_usage as f64);
            let expected_percentage_csv =
                percentage::format_percentage_csv(process.cpu_usage as f64);

            assert!(
                table_output.contains(&expected_percentage_display),
                "Table output should contain process CPU percentage: {}",
                expected_percentage_display
            );
            assert!(
                csv_output.contains(&expected_percentage_csv),
                "CSV output should contain process CPU percentage: {}",
                expected_percentage_csv
            );
        }
    }

    /// Test that percentage formatting precision is consistent
    #[test]
    fn test_percentage_precision_consistency() {
        let test_values = vec![
            69.25f32, // Should format as 69.3%
            69.24f32, // Should format as 69.2%
            0.05f32,  // Should format as 0.1%
            99.95f32, // Should format as 100.0%
        ];

        for value in test_values {
            let display_format = percentage::format_percentage(value as f64);
            let csv_format = percentage::format_percentage_csv(value as f64);

            // Verify that CSV format is just the display format without the % symbol
            assert_eq!(format!("{}%", csv_format), display_format);

            // Verify precision is consistent (1 decimal place)
            assert!(
                display_format.matches('.').count() == 1,
                "Display format should have exactly one decimal point: {}",
                display_format
            );
            assert!(
                csv_format.matches('.').count() == 1,
                "CSV format should have exactly one decimal point: {}",
                csv_format
            );
        }
    }

    /// Test edge case percentage values across formats
    #[test]
    fn test_edge_case_percentages_across_formats() {
        let mut metrics = create_test_system_metrics();

        // Set edge case values
        metrics.cpu_usage = vec![0.0, 100.0, 50.0, 99.95]; // Mix of edge cases
        metrics.memory.usage_percentage = 0.05; // Very small percentage
        metrics.disk[0].usage_percentage = 99.95; // Near 100%

        // Format in all formats
        let json_output = format_metrics(&metrics, &OutputFormat::Json).unwrap();
        let table_output = format_metrics(&metrics, &OutputFormat::Table).unwrap();
        let csv_output = format_metrics(&metrics, &OutputFormat::Csv).unwrap();

        // Parse JSON and verify values are preserved exactly
        let json_metrics: SystemMetrics = serde_json::from_str(&json_output).unwrap();

        for (original, parsed) in metrics.cpu_usage.iter().zip(json_metrics.cpu_usage.iter()) {
            assert_eq!(*original, *parsed);
        }

        assert_eq!(
            metrics.memory.usage_percentage,
            json_metrics.memory.usage_percentage
        );
        assert_eq!(
            metrics.disk[0].usage_percentage,
            json_metrics.disk[0].usage_percentage
        );

        // Verify that display formats handle edge cases correctly
        // Table format shows overall CPU average, not individual cores
        let cpu_avg = metrics.cpu_usage.iter().sum::<f64>() / metrics.cpu_usage.len() as f64;
        let expected_cpu_display = percentage::format_percentage(cpu_avg);
        assert!(
            table_output.contains(&expected_cpu_display),
            "Table should contain CPU average: {}",
            expected_cpu_display
        );

        // Memory percentage should be formatted correctly
        let expected_memory_display =
            percentage::format_percentage(metrics.memory.usage_percentage as f64);
        assert!(
            table_output.contains(&expected_memory_display),
            "Table should contain memory: {}",
            expected_memory_display
        );

        // Verify CSV formats
        assert!(csv_output.contains("0.0")); // 0% without symbol
        assert!(csv_output.contains("100.0")); // 100% without symbol
        assert!(csv_output.contains("0.1")); // 0.05% rounds to 0.1
    }

    /// Test that mathematical calculations are consistent across formats
    #[test]
    fn test_calculation_consistency_across_formats() {
        // Create metrics with known calculation inputs
        let mut metrics = create_test_system_metrics();

        // Set up disk with known values for percentage calculation
        let total_bytes = 460_400_000_000u64; // 460.4 GB
        let used_bytes = 319_100_000_000u64; // 319.1 GB
        let expected_percentage = percentage::calculate_percentage_u64(used_bytes, total_bytes);

        metrics.disk[0].total_space = total_bytes;
        metrics.disk[0].used_space = used_bytes;
        metrics.disk[0].usage_percentage = expected_percentage;

        // Format in all formats
        let json_output = format_metrics(&metrics, &OutputFormat::Json).unwrap();
        let _table_output = format_metrics(&metrics, &OutputFormat::Table).unwrap();
        let csv_output = format_metrics(&metrics, &OutputFormat::Csv).unwrap();

        // Parse JSON and verify calculation
        let json_metrics: SystemMetrics = serde_json::from_str(&json_output).unwrap();
        assert_eq!(json_metrics.disk[0].usage_percentage, expected_percentage);

        // Verify that all formats show the same calculated percentage
        let _expected_display = percentage::format_percentage(expected_percentage as f64);
        let expected_csv = percentage::format_percentage_csv(expected_percentage as f64);

        // Table format doesn't include disk information, only CPU and memory
        // So we can't test disk percentage in table format
        // But we can verify CSV format has the correct disk percentage
        assert!(
            csv_output.contains(&expected_csv),
            "CSV should contain disk percentage: {}",
            expected_csv
        );

        // Verify the calculation is approximately 69.3%
        assert!(
            (expected_percentage - 69.3).abs() < 0.1,
            "Expected percentage should be approximately 69.3%, got {}",
            expected_percentage
        );
    }

    // Helper functions to create test data

    fn create_test_system_metrics() -> SystemMetrics {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        SystemMetrics {
            timestamp,
            metadata: MetricsMetadata {
                collection_time_ms: 10.0,
                metrics_count: 5,
                library_version: "0.1.0".to_string(),
                platform: "test".to_string(),
                collection_interval_ms: None,
                server_version: None,
                data_freshness_ms: None,
            },
            cpu_usage: vec![45.5, 67.2, 23.8, 89.1],
            memory: MemoryMetrics {
                total: 8 * 1024 * 1024 * 1024,
                used: 5_788_262_400,
                available: 2_211_737_600,
                free: 2_211_737_600,
                swap_total: 2 * 1024 * 1024 * 1024,
                swap_used: 0,
                swap_free: 2 * 1024 * 1024 * 1024,
                usage_percentage: 72.3,
            },
            disk: vec![DiskMetrics {
                name: "/dev/sda1".to_string(),
                mount_point: "/".to_string(),
                total_space: 1_000_000_000_000,
                available_space: 300_000_000_000,
                used_space: 700_000_000_000,
                file_system: "ext4".to_string(),
                read_bytes: 0,
                write_bytes: 0,
                usage_percentage: 70.0,
                is_removable: false,
            }],
            network: vec![],
            gpu: None,
            system_info: soul_core::metrics::SystemInfo {
                os_name: "Test OS".to_string(),
                os_version: "1.0".to_string(),
                kernel_version: "1.0.0".to_string(),
                hostname: "test-host".to_string(),
                uptime: 3600,
                boot_time: 0,
                cpu_count: 4,
                cpu_arch: "x86_64".to_string(),
                process_count: 0,
                load_average: None,
                battery_level: None,
                temperature: None,
            },
            processes: None,
        }
    }

    fn create_test_processes() -> Vec<ProcessMetrics> {
        vec![
            ProcessMetrics {
                pid: 1234,
                name: "test_process_1".to_string(),
                cpu_usage: 25.5,
                memory_usage: 1024 * 1024 * 100, // 100MB
                disk_usage: DiskUsage {
                    read_bytes: 1024 * 1024,
                    write_bytes: 512 * 1024,
                },
                start_time: 1640995200, // 2022-01-01 00:00:00 UTC
                status: ProcessStatus::Running,
            },
            ProcessMetrics {
                pid: 5678,
                name: "test_process_2".to_string(),
                cpu_usage: 67.8,
                memory_usage: 1024 * 1024 * 250, // 250MB
                disk_usage: DiskUsage {
                    read_bytes: 2 * 1024 * 1024,
                    write_bytes: 1024 * 1024,
                },
                start_time: 1640995300, // 2022-01-01 00:01:40 UTC
                status: ProcessStatus::Sleeping,
            },
            ProcessMetrics {
                pid: 9012,
                name: "test_process_3".to_string(),
                cpu_usage: 0.1,
                memory_usage: 1024 * 1024 * 10, // 10MB
                disk_usage: DiskUsage {
                    read_bytes: 512 * 1024,
                    write_bytes: 256 * 1024,
                },
                start_time: 1640995400, // 2022-01-01 00:03:20 UTC
                status: ProcessStatus::Running,
            },
        ]
    }
}
