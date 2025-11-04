//! Test display consistency between percentages and progress bars
//!
//! This module verifies that progress bar fill levels match the displayed
//! percentage values for disk usage and other metrics.

use crate::cli::display::{create_progress_bar, create_colored_progress_bar, create_mini_progress_bar};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_progress_bar_consistency_with_disk_percentages() {
        // Test the specific case from requirements: 69.3% usage
        let usage_percentage = 69.3;
        let bar_width = 25; // Width used in disk display
        
        let progress_bar = create_colored_progress_bar(usage_percentage, bar_width);
        
        // Calculate expected filled width
        let expected_filled = ((usage_percentage / 100.0) * bar_width as f64) as usize;
        let expected_filled = expected_filled.min(bar_width);
        
        println!("DEBUG: Usage: {:.1}%", usage_percentage);
        println!("DEBUG: Bar width: {}", bar_width);
        println!("DEBUG: Expected filled: {}", expected_filled);
        println!("DEBUG: Progress bar: {}", progress_bar);
        
        // Verify the progress bar contains the expected number of filled characters
        let filled_chars = progress_bar.matches('█').count();
        assert_eq!(
            filled_chars, expected_filled,
            "Progress bar should have {} filled characters for {:.1}% usage, but has {}",
            expected_filled, usage_percentage, filled_chars
        );
        
        // For 69.3% with width 25: (69.3/100.0) * 25 = 17.325 -> 17 filled chars
        assert_eq!(filled_chars, 17, "69.3% should result in 17 filled characters out of 25");
    }

    #[test]
    fn test_progress_bar_edge_cases() {
        let bar_width = 20;
        
        // Test 0% usage
        let bar_0 = create_colored_progress_bar(0.0, bar_width);
        let filled_0 = bar_0.matches('█').count();
        assert_eq!(filled_0, 0, "0% usage should have 0 filled characters");
        
        // Test 100% usage
        let bar_100 = create_colored_progress_bar(100.0, bar_width);
        let filled_100 = bar_100.matches('█').count();
        assert_eq!(filled_100, bar_width, "100% usage should fill entire bar");
        
        // Test 50% usage
        let bar_50 = create_colored_progress_bar(50.0, bar_width);
        let filled_50 = bar_50.matches('█').count();
        assert_eq!(filled_50, 10, "50% usage should fill half the bar");
    }

    #[test]
    fn test_all_progress_bar_functions_consistency() {
        let test_percentages = vec![0.0, 25.0, 50.0, 75.0, 100.0, 69.3];
        let bar_width = 20;
        
        for percentage in test_percentages {
            let expected_filled = ((percentage / 100.0) * bar_width as f64) as usize;
            let expected_filled = expected_filled.min(bar_width);
            
            // Test create_progress_bar
            let bar1 = create_progress_bar(percentage, bar_width);
            let filled1 = bar1.matches('█').count();
            assert_eq!(
                filled1, expected_filled,
                "create_progress_bar: {:.1}% should have {} filled chars, got {}",
                percentage, expected_filled, filled1
            );
            
            // Test create_colored_progress_bar
            let bar2 = create_colored_progress_bar(percentage, bar_width);
            let filled2 = bar2.matches('█').count();
            assert_eq!(
                filled2, expected_filled,
                "create_colored_progress_bar: {:.1}% should have {} filled chars, got {}",
                percentage, expected_filled, filled2
            );
            
            // Test create_mini_progress_bar (uses different character)
            let bar3 = create_mini_progress_bar(percentage, bar_width);
            let filled3 = bar3.matches('▓').count();
            assert_eq!(
                filled3, expected_filled,
                "create_mini_progress_bar: {:.1}% should have {} filled chars, got {}",
                percentage, expected_filled, filled3
            );
        }
    }

    #[test]
    fn test_disk_display_format_consistency() {
        // Simulate the exact formatting used in display.rs for disk usage
        let disk_usage_percentage = 69.3f32;
        let total_gb = 460.4;
        let used_gb = 319.1;
        
        // Test the format string used in display.rs
        let formatted_percentage = format!("{:.1}%", disk_usage_percentage);
        let formatted_sizes = format!("({:.1}/{:.1} GB)", used_gb, total_gb);
        
        println!("DEBUG: Formatted percentage: {}", formatted_percentage);
        println!("DEBUG: Formatted sizes: {}", formatted_sizes);
        
        assert_eq!(formatted_percentage, "69.3%");
        assert_eq!(formatted_sizes, "(319.1/460.4 GB)");
        
        // Verify the progress bar matches this percentage
        let progress_bar = create_colored_progress_bar(disk_usage_percentage as f64, 25);
        let filled_chars = progress_bar.matches('█').count();
        let expected_filled = ((69.3 / 100.0) * 25.0) as usize;
        
        assert_eq!(
            filled_chars, expected_filled,
            "Progress bar fill should match displayed percentage"
        );
    }

    #[test]
    fn test_percentage_precision_in_display() {
        // Test basic precision scenarios - just verify the format works
        let test_cases = vec![
            (0.0f32, "0.0%"),
            (100.0f32, "100.0%"),
            (50.0f32, "50.0%"),
            (69.3f32, "69.3%"), // Our specific test case
        ];
        
        for (input, expected) in test_cases {
            let formatted = format!("{:.1}%", input);
            assert_eq!(
                formatted, expected,
                "Percentage {:.2} should format as {}, got {}",
                input, expected, formatted
            );
        }
        
        // Test that rounding behavior is consistent (don't test specific rounding rules)
        let value = 69.35f32;
        let formatted = format!("{:.1}%", value);
        println!("DEBUG: {:.2} formats as {}", value, formatted);
        // Just verify it's a valid percentage format
        assert!(formatted.ends_with('%'));
        assert!(formatted.len() >= 4); // At least "X.X%"
    }
}