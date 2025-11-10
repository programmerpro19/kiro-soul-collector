//! Percentage Formatting Utilities
//!
//! Provides standardized percentage calculation and formatting functions
//! to ensure consistency across all metrics display formats.

use crate::SoulCollectorError;

/// Standard decimal precision for percentage display (1 decimal place)
pub const PERCENTAGE_PRECISION: usize = 1;

/// Format a percentage value with standard precision
///
/// This function ensures all percentage values are displayed with consistent
/// decimal precision across the entire application.
///
/// # Arguments
/// * `value` - The percentage value (0.0 to 100.0)
///
/// # Returns
/// * Formatted percentage string with standard precision (e.g., "69.3%")
pub fn format_percentage(value: f64) -> String {
    format!("{:.1}%", value)
}

/// Format a percentage value for CSV output
///
/// CSV output uses numeric values without the % symbol for easier data processing.
///
/// # Arguments
/// * `value` - The percentage value (0.0 to 100.0)
///
/// # Returns
/// * Formatted percentage string for CSV (e.g., "69.3")
pub fn format_percentage_csv(value: f64) -> String {
    format!("{:.1}", value)
}

/// Calculate percentage from used and total values with proper precision
///
/// This function performs the standard percentage calculation with f64 precision
/// to avoid floating-point precision issues, then returns the result as f32
/// for storage compatibility.
///
/// # Arguments
/// * `used` - Used amount (any numeric type that can be converted to f64)
/// * `total` - Total amount (same type as used)
///
/// # Returns
/// * Percentage value (0.0 to 100.0) as f32
pub fn calculate_percentage<T>(used: T, total: T) -> f32
where
    T: Copy,
    f64: From<T>,
{
    let used_f64 = f64::from(used);
    let total_f64 = f64::from(total);
    
    if total_f64 <= 0.0 {
        return 0.0;
    }
    
    let percentage = (used_f64 / total_f64) * 100.0;
    
    // Clamp to valid range and convert to f32
    percentage.clamp(0.0, 100.0) as f32
}

/// Calculate percentage from u64 values (common for disk/memory metrics)
///
/// This is a specialized version for u64 values which are commonly used
/// for byte counts in disk and memory metrics.
///
/// # Arguments
/// * `used` - Used amount in bytes
/// * `total` - Total amount in bytes
///
/// # Returns
/// * Percentage value (0.0 to 100.0) as f32
pub fn calculate_percentage_u64(used: u64, total: u64) -> f32 {
    if total == 0 {
        return 0.0;
    }
    
    let percentage = (used as f64 / total as f64) * 100.0;
    
    // Clamp to valid range and convert to f32
    percentage.clamp(0.0, 100.0) as f32
}

/// Validate that a percentage value is within the expected range
///
/// # Arguments
/// * `value` - The percentage value to validate
/// * `context` - Context string for error messages
///
/// # Returns
/// * Result indicating if the value is valid
pub fn validate_percentage(value: f64, context: &str) -> Result<(), SoulCollectorError> {
    if !(0.0..=100.0).contains(&value) {
        return Err(SoulCollectorError::SystemMetricsError(
            format!("Invalid percentage value for {}: {}%. Expected range: 0.0-100.0", context, value),
        ));
    }
    Ok(())
}

/// Calculate progress bar fill width based on percentage
///
/// This function ensures progress bars use the same percentage values as text display
/// and provides mathematically correct fill calculations. Uses truncation to match
/// the original behavior for consistency with existing tests.
///
/// # Arguments
/// * `percentage` - The percentage value (0.0 to 100.0)
/// * `bar_width` - Total width of the progress bar in characters
///
/// # Returns
/// * Number of characters to fill in the progress bar
pub fn calculate_progress_bar_fill(percentage: f64, bar_width: usize) -> usize {
    if percentage <= 0.0 {
        return 0;
    }
    if percentage >= 100.0 {
        return bar_width;
    }
    
    let filled_width = ((percentage / 100.0) * bar_width as f64) as usize;
    filled_width.min(bar_width)
}

/// Format percentage with styled console output (native only)
///
/// This function provides consistent color coding based on percentage thresholds
/// while maintaining the standard percentage formatting.
///
/// # Arguments
/// * `value` - The percentage value (0.0 to 100.0)
///
/// # Returns
/// * Styled percentage string with appropriate color
#[cfg(not(target_arch = "wasm32"))]
pub fn format_percentage_styled(value: f64) -> console::StyledObject<String> {
    use console::style;
    
    let formatted = format_percentage(value);
    let color = get_percentage_color(value);
    
    style(formatted).fg(color).bold()
}

/// Get appropriate color for percentage value based on standard thresholds (native only)
///
/// # Arguments
/// * `percentage` - The percentage value (0.0 to 100.0)
///
/// # Returns
/// * Console color appropriate for the percentage level
#[cfg(not(target_arch = "wasm32"))]
pub fn get_percentage_color(percentage: f64) -> console::Color {
    match percentage {
        p if p < 30.0 => console::Color::Green,
        p if p < 60.0 => console::Color::Yellow,
        p if p < 80.0 => console::Color::Magenta,
        _ => console::Color::Red,
    }
}

/// Format multiple percentage values consistently
///
/// Utility function for formatting arrays of percentage values with consistent precision.
///
/// # Arguments
/// * `values` - Slice of percentage values
///
/// # Returns
/// * Vector of formatted percentage strings
pub fn format_percentage_list(values: &[f64]) -> Vec<String> {
    values.iter().map(|&v| format_percentage(v)).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_format_percentage() {
        assert_eq!(format_percentage(0.0), "0.0%");
        assert_eq!(format_percentage(50.0), "50.0%");
        assert_eq!(format_percentage(69.3), "69.3%");
        assert_eq!(format_percentage(100.0), "100.0%");
        assert_eq!(format_percentage(99.95), "100.0%"); // Rounds to 100.0
    }

    #[test]
    fn test_format_percentage_csv() {
        assert_eq!(format_percentage_csv(0.0), "0.0");
        assert_eq!(format_percentage_csv(50.0), "50.0");
        assert_eq!(format_percentage_csv(69.3), "69.3");
        assert_eq!(format_percentage_csv(100.0), "100.0");
    }

    #[test]
    fn test_calculate_percentage() {
        // Test with integers that can convert to f64
        assert_eq!(calculate_percentage(50u32, 100u32), 50.0);
        assert_eq!(calculate_percentage(0u32, 100u32), 0.0);
        assert_eq!(calculate_percentage(100u32, 100u32), 100.0);
        
        // Test with floats
        assert!((calculate_percentage(319.1f64, 460.4f64) - 69.3).abs() < 0.1);
        
        // Test edge cases
        assert_eq!(calculate_percentage(50u32, 0u32), 0.0); // Division by zero
        assert_eq!(calculate_percentage(150u32, 100u32), 100.0); // Over 100% clamped
    }

    #[test]
    fn test_calculate_percentage_u64() {
        // Test with u64 values (common for disk/memory metrics)
        assert_eq!(calculate_percentage_u64(50, 100), 50.0);
        assert_eq!(calculate_percentage_u64(0, 100), 0.0);
        assert_eq!(calculate_percentage_u64(100, 100), 100.0);
        
        // Test with large values (disk sizes)
        let used_gb = 319_100_000_000u64; // 319.1 GB in bytes
        let total_gb = 460_400_000_000u64; // 460.4 GB in bytes
        let result = calculate_percentage_u64(used_gb, total_gb);
        assert!((result - 69.3).abs() < 0.1);
        
        // Test edge cases
        assert_eq!(calculate_percentage_u64(50, 0), 0.0); // Division by zero
        assert_eq!(calculate_percentage_u64(150, 100), 100.0); // Over 100% clamped
    }

    #[test]
    fn test_validate_percentage() {
        assert!(validate_percentage(0.0, "test").is_ok());
        assert!(validate_percentage(50.0, "test").is_ok());
        assert!(validate_percentage(100.0, "test").is_ok());
        
        assert!(validate_percentage(-1.0, "test").is_err());
        assert!(validate_percentage(101.0, "test").is_err());
    }

    #[test]
    fn test_calculate_progress_bar_fill() {
        assert_eq!(calculate_progress_bar_fill(0.0, 20), 0);
        assert_eq!(calculate_progress_bar_fill(50.0, 20), 10);
        assert_eq!(calculate_progress_bar_fill(100.0, 20), 20);
        assert_eq!(calculate_progress_bar_fill(25.0, 20), 5);
        
        // Test truncation (matches original behavior)
        assert_eq!(calculate_progress_bar_fill(12.5, 20), 2); // 2.5 truncates to 2
        assert_eq!(calculate_progress_bar_fill(87.5, 20), 17); // 17.5 truncates to 17
        assert_eq!(calculate_progress_bar_fill(69.3, 20), 13); // 13.86 truncates to 13
    }

    #[test]
    #[cfg(not(target_arch = "wasm32"))]
    fn test_get_percentage_color() {
        use console::Color;
        
        assert_eq!(get_percentage_color(10.0), Color::Green);
        assert_eq!(get_percentage_color(45.0), Color::Yellow);
        assert_eq!(get_percentage_color(70.0), Color::Magenta);
        assert_eq!(get_percentage_color(90.0), Color::Red);
    }

    #[test]
    fn test_format_percentage_list() {
        let values = vec![10.5, 25.0, 69.3, 95.7];
        let formatted = format_percentage_list(&values);
        
        assert_eq!(formatted, vec!["10.5%", "25.0%", "69.3%", "95.7%"]);
    }

    #[test]
    fn test_precision_consistency() {
        // Test that our formatting is consistent with the expected precision
        let test_values = vec![
            (69.26, "69.3%"), // Rounds up
            (69.24, "69.2%"), // Rounds down
            (0.05, "0.1%"),   // Rounds up from very small
            (99.95, "100.0%"), // Rounds to 100
        ];
        
        for (input, expected) in test_values {
            let actual = format_percentage(input);
            assert_eq!(actual, expected, "Input: {} should format as {}, got {}", input, expected, actual);
        }
    }
}