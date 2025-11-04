//! Soul Collector CLI - System Monitoring Tool
//!
//! A high-performance system monitoring CLI tool that collects comprehensive
//! system metrics including CPU, memory, disk, network, and process information.

// Only compile the CLI binary for non-WASM targets
#![cfg(not(target_arch = "wasm32"))]

use clap::{Parser, Subcommand};
use soul_core::cli::runner;
use soul_core::process::ResourceThreshold;
use soul_core::performance_benchmark::{
    run_performance_assessment, save_performance_assessment, 
    load_performance_assessment, compare_performance_assessments
};
use soul_core::performance_optimization::{
    analyze_performance_optimization, print_optimization_analysis
};
use std::process;

#[derive(Parser)]
#[command(name = "soul-collector")]
#[command(about = "A haunting system monitoring tool")]
#[command(version = env!("CARGO_PKG_VERSION"))]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Monitor system metrics in real-time
    Monitor {
        /// Monitoring interval in milliseconds
        #[arg(short, long, default_value = "1000")]
        interval: u64,

        /// Output format (table, json)
        #[arg(short, long, default_value = "table")]
        format: String,

        /// Output file for logging (optional)
        #[arg(short, long)]
        output: Option<String>,

        /// Enable process monitoring
        #[arg(short, long)]
        processes: bool,

        /// CPU usage threshold for alerts (percentage)
        #[arg(long, default_value = "80")]
        cpu_threshold: f32,

        /// Memory usage threshold for alerts (percentage)
        #[arg(long, default_value = "90")]
        memory_threshold: f32,
    },

    /// Take a one-time snapshot of system metrics
    Snapshot {
        /// Output format (table, json)
        #[arg(short, long, default_value = "table")]
        format: String,

        /// Include process information
        #[arg(short, long)]
        processes: bool,
    },

    /// Run debug tests for percentage calculations
    Debug,

    /// Run performance benchmarks
    Benchmark {
        /// Number of iterations for each benchmark
        #[arg(short, long, default_value = "100")]
        iterations: usize,

        /// Save results to file
        #[arg(short, long)]
        save: Option<String>,

        /// Compare with previous benchmark results
        #[arg(short, long)]
        compare: Option<String>,

        /// Show optimization analysis and recommendations
        #[arg(short = 'a', long)]
        analyze: bool,
    },
}

/// Run benchmark command with optional comparison and saving
async fn run_benchmark_command(
    iterations: usize,
    save_file: Option<String>,
    compare_file: Option<String>,
    analyze: bool,
) -> Result<(), soul_core::SoulCollectorError> {
    println!("🚀 Starting performance benchmark assessment...");
    
    // Run the performance assessment
    let assessment = run_performance_assessment(iterations)?;
    
    // Save results if requested
    if let Some(filename) = save_file {
        save_performance_assessment(&assessment, &filename)?;
    }
    
    // Compare with previous results if requested
    if let Some(compare_filename) = compare_file {
        println!("\n📊 Comparing with previous benchmark results...");
        match load_performance_assessment(&compare_filename) {
            Ok(previous_assessment) => {
                let comparison = compare_performance_assessments(&previous_assessment, &assessment);
                
                println!("\n🔍 PERFORMANCE COMPARISON RESULTS:");
                println!("═══════════════════════════════════════");
                println!("📅 Before: {}", previous_assessment.timestamp);
                println!("📅 After:  {}", assessment.timestamp);
                println!("📈 Overall Impact: {:.1}%", comparison.overall_performance_impact);
                println!("🚨 Regression Detected: {}", if comparison.regression_detected { "YES" } else { "NO" });
                println!("📝 Summary: {}", comparison.summary);
                
                println!("\n📊 DETAILED COMPARISONS:");
                println!("─────────────────────────");
                for comp in &comparison.comparisons {
                    let impact_symbol = match comp.performance_impact {
                        soul_core::performance_benchmark::PerformanceImpact::SignificantImprovement => "🚀",
                        soul_core::performance_benchmark::PerformanceImpact::Improvement => "⬆️",
                        soul_core::performance_benchmark::PerformanceImpact::Neutral => "➡️",
                        soul_core::performance_benchmark::PerformanceImpact::Regression => "⬇️",
                        soul_core::performance_benchmark::PerformanceImpact::SignificantRegression => "🐌",
                    };
                    
                    println!("{} {}: {:.2}ms → {:.2}ms ({:+.1}%)", 
                        impact_symbol,
                        comp.test_name,
                        comp.before_avg_ms,
                        comp.after_avg_ms,
                        comp.percent_change
                    );
                }
                
                if comparison.regression_detected {
                    println!("\n⚠️  WARNING: Performance regression detected!");
                    println!("   Consider optimizing the affected components.");
                    std::process::exit(1);
                } else {
                    println!("\n✅ Performance is within acceptable limits.");
                }
            }
            Err(e) => {
                eprintln!("⚠️  Could not load comparison file '{}': {}", compare_filename, e);
                eprintln!("   Continuing with benchmark results only...");
            }
        }
    }
    
    // Perform optimization analysis if requested
    if analyze {
        println!("\n🔍 Analyzing performance for optimization opportunities...");
        match analyze_performance_optimization(&assessment) {
            Ok(analysis) => {
                print_optimization_analysis(&analysis);
            }
            Err(e) => {
                eprintln!("⚠️  Could not perform optimization analysis: {}", e);
            }
        }
    }
    
    println!("\n🎉 Benchmark assessment completed successfully!");
    Ok(())
}

#[tokio::main]
async fn main() {
    let cli = Cli::parse();

    let result = match cli.command {
        Commands::Monitor {
            interval,
            format,
            output,
            processes,
            cpu_threshold,
            memory_threshold,
        } => {
            let thresholds = ResourceThreshold {
                cpu_threshold,
                memory_threshold,
                disk_threshold: 95.0, // Default disk threshold
                monitor_cpu: true,
                monitor_memory: true,
                monitor_disk: true,
                alert_cooldown_seconds: 60,
                max_alerts_history: 100,
            };
            
            runner::run_monitoring_loop(
                interval,
                &format,
                output.as_deref(),
                processes,
                &thresholds,
            )
            .await
        }

        Commands::Snapshot { format, processes } => {
            runner::take_snapshot(&format, processes).await
        }

        Commands::Debug => {
            match soul_core::debug_test::run_all_debug_tests() {
                Ok(()) => Ok(()),
                Err(e) => {
                    eprintln!("Debug test error: {}", e);
                    Err(e)
                }
            }
        }

        Commands::Benchmark { iterations, save, compare, analyze } => {
            match run_benchmark_command(iterations, save, compare, analyze).await {
                Ok(()) => Ok(()),
                Err(e) => {
                    eprintln!("Benchmark error: {}", e);
                    Err(e)
                }
            }
        }
    };

    if let Err(e) = result {
        eprintln!("Error: {}", e);
        process::exit(1);
    }
}
