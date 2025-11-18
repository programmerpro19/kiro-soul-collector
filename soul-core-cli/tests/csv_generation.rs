//! Test CSV generation for disk metrics

#![allow(clippy::manual_range_contains)]

use soul_core::cli::output::{format_metrics, OutputFormat};
use soul_core::metrics::collect_system_metrics;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_csv_disk_percentage_generation() {
        // Collect real metrics
        let metrics = collect_system_metrics().expect("Failed to collect metrics");

        // Generate CSV output
        let csv_output =
            format_metrics(&metrics, &OutputFormat::Csv).expect("Failed to format CSV");

        println!("=== CSV Output ===");
        println!("{}", csv_output);

        // Check that disk usage percentage lines are present
        let lines: Vec<&str> = csv_output.lines().collect();
        let disk_percentage_lines: Vec<&str> = lines
            .iter()
            .filter(|line| line.contains("disk") && line.contains("usage_percentage"))
            .cloned()
            .collect();

        println!("=== Disk Percentage Lines ===");
        for line in &disk_percentage_lines {
            println!("{}", line);
        }

        // We should have at least one disk with usage percentage
        assert!(
            !disk_percentage_lines.is_empty(),
            "CSV output should contain disk usage percentage lines"
        );

        // Verify the format of the percentage lines
        for line in &disk_percentage_lines {
            let parts: Vec<&str> = line.split(',').collect();
            assert_eq!(parts.len(), 5, "CSV line should have 5 parts: {}", line);
            assert_eq!(parts[0], "disk", "First part should be 'disk': {}", line);
            assert!(
                parts[1].ends_with("_usage_percentage"),
                "Second part should end with '_usage_percentage': {}",
                line
            );
            assert_eq!(
                parts[3], "percent",
                "Fourth part should be 'percent': {}",
                line
            );

            // Parse the percentage value
            let percentage: f32 = parts[2].parse().expect("Should be a valid percentage");
            assert!(
                percentage >= 0.0 && percentage <= 100.0,
                "Percentage should be 0-100: {}",
                percentage
            );
        }
    }

    #[test]
    fn test_csv_disk_name_replacement() {
        // Test the disk name replacement logic
        let test_cases = vec![
            ("/", "root"),
            ("/home", "roothome"),
            ("/System/Volumes/Data", "rootSystemrootVolumesrootData"),
        ];

        for (input, expected) in test_cases {
            let result = input.replace("/", "root");
            assert_eq!(
                result, expected,
                "Disk name replacement failed for '{}'",
                input
            );
        }
    }
}
