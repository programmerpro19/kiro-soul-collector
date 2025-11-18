//! Debug test module for reproducing percentage calculation bugs
//!
//! This module contains minimal tests to reproduce the percentage display issues
//! where CPU cores show ~9% instead of ~90% and disk usage shows 6% instead of ~69%.

use soul_core::cli::display;
use soul_core::metrics::{cpu, disk};
use soul_core::SoulCollectorError;

/// Test to reproduce CPU percentage display bug
pub fn test_cpu_percentage_bug() -> Result<(), SoulCollectorError> {
    println!("=== CPU PERCENTAGE DEBUG TEST ===");

    // Collect CPU usage with debug logging
    let cpu_usage = cpu::collect_cpu_usage()?;

    println!("Collected CPU usage values: {:?}", cpu_usage);

    // Test the overall calculation
    let overall_cpu = cpu::calculate_overall_cpu_usage(&cpu_usage);
    println!("Overall CPU usage: {:.1}%", overall_cpu);

    // Test individual core display formatting
    for (i, usage) in cpu_usage.iter().enumerate() {
        let progress_bar = display::create_progress_bar(*usage, 20);
        let mini_progress_bar = display::create_mini_progress_bar(*usage, 8);
        println!(
            "Core {}: {} {:.1}% | Mini: {} {:.1}%",
            i, progress_bar, usage, mini_progress_bar, usage
        );

        // Test the exact format string used in display
        let color = soul_core::utils::percentage::get_percentage_color(*usage);

        // Test different formatting approaches
        let simple_format = format!("{:.1}%", usage);
        let styled_format = console::style(format!("{:.1}%", usage)).fg(color);
        let old_format = format!("{:.1}", usage);
        let old_styled = console::style(format!("{:.1}", usage)).fg(color);

        println!("  Simple format: {}", simple_format);
        println!("  Styled format: {}", styled_format);
        println!("  Old format: {}", old_format);
        println!("  Old styled: {}", old_styled);

        // Test the new format string
        let percentage_text = console::style(format!("{:.1}%", usage)).fg(color);
        let new_formatted_line = format!(
            "C{:02}: {} {}  ",
            i,
            display::create_mini_progress_bar(*usage, 8),
            percentage_text
        );
        println!("  New formatted: {}", new_formatted_line);

        // Test the old format string that was causing issues
        let old_formatted_line = format!(
            "C{:02}: {} {:.1}%  ",
            i,
            display::create_mini_progress_bar(*usage, 8),
            console::style(format!("{:.1}", usage)).fg(color)
        );
        println!("  Old formatted: {}", old_formatted_line);
    }

    Ok(())
}

/// Test to reproduce disk percentage display bug
pub fn test_disk_percentage_bug() -> Result<(), SoulCollectorError> {
    println!("\n=== DISK PERCENTAGE DEBUG TEST ===");

    // Collect disk metrics with debug logging
    let disk_metrics = disk::collect_disk_metrics()?;

    for disk in &disk_metrics {
        println!("Disk: {}", disk.mount_point);
        println!(
            "  Total space: {} bytes ({:.2} GB)",
            disk.total_space,
            disk.total_space as f64 / 1_073_741_824.0
        );
        println!(
            "  Used space: {} bytes ({:.2} GB)",
            disk.used_space,
            disk.used_space as f64 / 1_073_741_824.0
        );
        println!(
            "  Available space: {} bytes ({:.2} GB)",
            disk.available_space,
            disk.available_space as f64 / 1_073_741_824.0
        );
        println!("  Usage percentage: {:.1}%", disk.usage_percentage);

        // Manual calculation verification
        if disk.total_space > 0 {
            let manual_percentage = (disk.used_space as f64 / disk.total_space as f64) * 100.0;
            println!("  Manual calculation: {:.1}%", manual_percentage);

            if (disk.usage_percentage as f64 - manual_percentage).abs() > 0.1 {
                println!(
                    "  ⚠️  MISMATCH DETECTED! Stored: {:.1}%, Manual: {:.1}%",
                    disk.usage_percentage, manual_percentage
                );
            }
        }

        // Test progress bar display
        let progress_bar = display::create_progress_bar(disk.usage_percentage as f64, 25);
        println!(
            "  Progress bar: {} {:.1}%",
            progress_bar, disk.usage_percentage
        );
        println!();
    }

    Ok(())
}

/// Test specific known values that should reproduce the bug
pub fn test_known_problematic_values() {
    println!("=== KNOWN PROBLEMATIC VALUES TEST ===");

    // Test the specific case mentioned in requirements: 319.1GB / 460.4GB = ~69.3%
    let total_bytes = (460.4 * 1_073_741_824.0) as u64; // 460.4 GB in bytes
    let used_bytes = (319.1 * 1_073_741_824.0) as u64; // 319.1 GB in bytes

    println!("Test case: 319.1GB used / 460.4GB total");
    println!("Total bytes: {}", total_bytes);
    println!("Used bytes: {}", used_bytes);

    // Manual calculation
    let expected_percentage = (used_bytes as f64 / total_bytes as f64) * 100.0;
    println!("Expected percentage: {:.1}%", expected_percentage);

    // Test our calculation logic
    let calculated_percentage = if total_bytes > 0 {
        (used_bytes as f64 / total_bytes as f64 * 100.0) as f32
    } else {
        0.0
    };
    println!("Our calculation: {:.1}%", calculated_percentage);

    // Test progress bar with this value
    let progress_bar = display::create_progress_bar(calculated_percentage as f64, 25);
    println!(
        "Progress bar: {} {:.1}%",
        progress_bar, calculated_percentage
    );

    // Test CPU values that might be problematic
    println!("\nCPU test values:");
    let test_cpu_values = [90.0f32, 85.5f32, 9.0f32, 0.9f32];
    for (i, value) in test_cpu_values.iter().enumerate() {
        let as_f64 = *value as f64;
        let progress_bar = display::create_progress_bar(as_f64, 20);
        println!(
            "Test CPU {}: Raw f32: {}, As f64: {}, Display: {} {:.1}%",
            i, value, as_f64, progress_bar, as_f64
        );
    }
}

/// Run all debug tests
pub fn run_all_debug_tests() -> Result<(), SoulCollectorError> {
    println!("🔍 Starting percentage calculation debug tests...\n");

    test_known_problematic_values();
    test_cpu_percentage_bug()?;
    test_disk_percentage_bug()?;

    println!(
        "✅ Debug tests completed. Check output above for any mismatches or unexpected values."
    );

    Ok(())
}
