//! Debug binary for CPU percentage investigation
//!
//! This binary runs debug functions to investigate the sysinfo CPU usage API
//! and identify the root cause of percentage display issues.

use soul_core::debug_cpu_investigation::{debug_cpu_usage_investigation, debug_current_implementation};

fn main() {
    println!("Soul Collector - CPU Percentage Debug Investigation");
    println!("==================================================");
    
    // Run the debug investigation
    if let Err(e) = debug_cpu_usage_investigation() {
        eprintln!("Error during CPU usage investigation: {}", e);
        std::process::exit(1);
    }
    
    // Run current implementation debug
    if let Err(e) = debug_current_implementation() {
        eprintln!("Error during current implementation debug: {}", e);
        std::process::exit(1);
    }
    
    println!("\n=== Investigation Complete ===");
    println!("Check the output above to identify the root cause of CPU percentage issues.");
}