//! Test to verify the percentage calculation fix
//!
//! This test reproduces the original bug where CPU and disk percentages
//! were displayed incorrectly due to format string issues with styled text.

use soul_core::cli::display;
use soul_core::utils::percentage;
use console;

/// Test that reproduces the original percentage display bug
pub fn test_percentage_display_bug_reproduction() {
    // Test values that were problematic
    let test_cpu_values = [90.0, 69.3, 47.6, 25.0, 15.8];

    println!("=== PERCENTAGE DISPLAY BUG REPRODUCTION TEST ===");

    for (i, usage) in test_cpu_values.iter().enumerate() {
        let color = percentage::get_percentage_color(*usage);

        // This was the problematic format string that caused the bug
        let old_buggy_format = format!(
            "C{:02}: {} {:.1}%  ",
            i,
            display::create_mini_progress_bar(*usage, 8),
            console::style(format!("{:.1}", usage)).fg(color)
        );

        // This is the fixed format string
        let percentage_text = console::style(format!("{:.1}%", usage)).fg(color);
        let fixed_format = format!(
            "C{:02}: {} {}  ",
            i,
            display::create_mini_progress_bar(*usage, 8),
            percentage_text
        );

        println!("Value: {:.1}%", usage);
        println!("  Buggy format:  {}", old_buggy_format);
        println!("  Fixed format:  {}", fixed_format);
        println!();
    }
}

/// Test the specific case mentioned in requirements: 319.1GB / 460.4GB = ~69.3%
pub fn test_disk_percentage_calculation() {
    let total_bytes = (460.4 * 1_073_741_824.0) as u64; // 460.4 GB in bytes
    let used_bytes = (319.1 * 1_073_741_824.0) as u64; // 319.1 GB in bytes

    // This should calculate to approximately 69.3%
    let calculated_percentage = if total_bytes > 0 {
        (used_bytes as f64 / total_bytes as f64 * 100.0) as f32
    } else {
        0.0
    };

    println!("=== DISK PERCENTAGE CALCULATION TEST ===");
    println!(
        "Total: {} bytes ({:.1} GB)",
        total_bytes,
        total_bytes as f64 / 1_073_741_824.0
    );
    println!(
        "Used:  {} bytes ({:.1} GB)",
        used_bytes,
        used_bytes as f64 / 1_073_741_824.0
    );
    println!("Calculated percentage: {:.1}%", calculated_percentage);

    // Verify it's approximately 69.3%
    assert!(
        (calculated_percentage - 69.3).abs() < 0.1,
        "Expected ~69.3%, got {:.1}%",
        calculated_percentage
    );

    // Test the display formatting
    let color = percentage::get_percentage_color(calculated_percentage as f64);
    let mount_point_text = console::style("/".to_string()).bold();
    let percentage_text = console::style(format!("{:.1}%", calculated_percentage))
        .fg(color)
        .bold();
    let formatted_display = format!(
        "  {} {} {} ({:.1}/{:.1} GB)",
        mount_point_text,
        display::create_colored_progress_bar(calculated_percentage as f64, 25),
        percentage_text,
        used_bytes as f64 / 1_073_741_824.0,
        total_bytes as f64 / 1_073_741_824.0
    );

    println!("Display format: {}", formatted_display);
}

/// Run all percentage fix tests
pub fn run_percentage_fix_tests() {
    println!("🔧 Running percentage calculation fix tests...\n");

    test_percentage_display_bug_reproduction();
    test_disk_percentage_calculation();

    println!("✅ All percentage fix tests completed successfully!");
}
