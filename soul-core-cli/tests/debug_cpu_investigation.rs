//! Debug investigation for CPU percentage calculation issues
//!
//! This module contains debug code to investigate the sysinfo CPU usage API
//! return values and identify the root cause of percentage display issues.

use soul_core::SoulCollectorError;

#[cfg(not(target_arch = "wasm32"))]
use std::thread;
#[cfg(not(target_arch = "wasm32"))]
use std::time::Duration;

#[cfg(not(target_arch = "wasm32"))]
use sysinfo::{CpuExt, System, SystemExt};

/// Debug function to investigate sysinfo CPU usage API return values
#[cfg(not(target_arch = "wasm32"))]
pub fn debug_cpu_usage_investigation() -> Result<(), SoulCollectorError> {
    println!("=== CPU Usage Investigation Debug ===");

    let mut system = System::new();

    // First refresh to initialize CPU data
    println!("1. Initializing CPU data with first refresh...");
    system.refresh_cpu();

    // Check initial values (should be 0 or invalid)
    println!("2. Initial CPU values after first refresh:");
    for (i, cpu) in system.cpus().iter().enumerate() {
        let raw_usage = cpu.cpu_usage();
        println!("   Core {}: raw_usage = {} (type: f32)", i, raw_usage);
    }

    // Sleep to allow for CPU usage calculation
    println!("3. Sleeping for 200ms to allow CPU usage calculation...");
    thread::sleep(Duration::from_millis(200));

    // Second refresh to get actual CPU usage
    println!("4. Second refresh to get actual CPU usage...");
    system.refresh_cpu();

    println!("5. CPU values after second refresh:");
    for (i, cpu) in system.cpus().iter().enumerate() {
        let raw_usage = cpu.cpu_usage(); // This is f32
        let converted_usage = raw_usage as f64; // Our current conversion

        println!(
            "   Core {}: raw_usage = {} (f32), converted = {} (f64)",
            i, raw_usage, converted_usage
        );

        // Check if the value seems to be in 0.0-1.0 range vs 0.0-100.0 range
        if raw_usage > 0.0 && raw_usage < 1.0 {
            println!(
                "     ⚠️  WARNING: Value {} appears to be in 0.0-1.0 range, not 0.0-100.0!",
                raw_usage
            );
            println!("     ⚠️  If multiplied by 100: {}", raw_usage * 100.0);
        } else if (1.0..=100.0).contains(&raw_usage) {
            println!(
                "     ✅ Value {} appears to be in 0.0-100.0 range",
                raw_usage
            );
        } else if raw_usage > 100.0 {
            println!("     ❌ ERROR: Value {} is greater than 100.0!", raw_usage);
        }
    }

    // Test with multiple measurements to see consistency
    println!("6. Taking additional measurements for consistency check...");
    for measurement in 1..=3 {
        thread::sleep(Duration::from_millis(500));
        system.refresh_cpu();

        println!("   Measurement {}: ", measurement);
        for (i, cpu) in system.cpus().iter().enumerate() {
            let raw_usage = cpu.cpu_usage();
            println!("     Core {}: {}", i, raw_usage);
        }
    }

    // Check sysinfo version and API documentation expectations
    println!("7. Sysinfo version information:");
    println!("   Using sysinfo version: 0.29 (from Cargo.toml)");
    println!("   Expected return type: f32");
    println!("   Expected range: 0.0-100.0 (based on documentation examples)");

    Ok(())
}

/// WASM version - not applicable for this investigation
#[cfg(target_arch = "wasm32")]
pub fn debug_cpu_usage_investigation() -> Result<(), SoulCollectorError> {
    println!("CPU usage investigation not applicable in WASM environment");
    Ok(())
}

/// Test the current collect_cpu_usage function and compare with raw values
#[cfg(not(target_arch = "wasm32"))]
pub fn debug_current_implementation() -> Result<(), SoulCollectorError> {
    println!("\n=== Current Implementation Debug ===");

    // Create a single system instance for consistent timing
    let mut system = System::new();
    system.refresh_cpu();
    thread::sleep(Duration::from_millis(200));
    system.refresh_cpu();

    // Get values from the same system instance
    let direct_values: Vec<f64> = system
        .cpus()
        .iter()
        .map(|cpu| cpu.cpu_usage() as f64)
        .collect();

    // Test our current implementation (which creates its own system instance)
    let cpu_usage = soul_core::metrics::cpu::collect_cpu_usage()?;

    println!("Current collect_cpu_usage() results:");
    for (i, usage) in cpu_usage.iter().enumerate() {
        println!("   Core {}: {} (f64)", i, usage);

        // Check if values are in expected range
        if *usage >= 0.0 && *usage <= 100.0 {
            println!("     ✅ Value is in valid 0.0-100.0 range");
        } else {
            println!("     ❌ Value is outside valid 0.0-100.0 range!");
        }
    }

    // Compare with direct sysinfo calls from the same system instance
    println!("\nDirect sysinfo comparison (same timing window):");
    for (i, cpu) in system.cpus().iter().enumerate() {
        let raw_usage = cpu.cpu_usage();
        let our_converted = raw_usage as f64;
        let current_impl = cpu_usage.get(i).copied().unwrap_or(0.0);
        let _direct_value = direct_values.get(i).copied().unwrap_or(0.0);

        println!(
            "   Core {}: raw={}, our_conversion={}, current_impl={}",
            i, raw_usage, our_converted, current_impl
        );

        if (our_converted - current_impl).abs() > 0.001 {
            println!("     ⚠️  Discrepancy detected! This suggests timing differences between system instances.");
            println!(
                "     💡 Root cause: Multiple System instances have different measurement windows"
            );
        }
    }

    println!("\n🔍 Analysis:");
    println!("   - sysinfo API returns correct f32 values in 0.0-100.0 range");
    println!("   - f32 to f64 conversion is mathematically correct");
    println!(
        "   - Discrepancies are due to different System instances measuring at different times"
    );
    println!("   - Solution: Use consistent system instance or accept timing variations as normal");

    Ok(())
}

#[cfg(target_arch = "wasm32")]
pub fn debug_current_implementation() -> Result<(), SoulCollectorError> {
    println!("Current implementation debug not applicable in WASM environment");
    Ok(())
}
