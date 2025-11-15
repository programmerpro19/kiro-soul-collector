//! Soul Collector CLI - System Monitoring Tool
//!
//! A high-performance system monitoring CLI tool that collects comprehensive
//! system metrics including CPU, memory, disk, network, and process information.

// Only compile the CLI binary for non-WASM targets
#![cfg(not(target_arch = "wasm32"))]

use clap::{Parser, Subcommand};
use soul_core::cli::runner;
use soul_core::performance_benchmark::{
    compare_performance_assessments, load_performance_assessment, run_performance_assessment,
    save_performance_assessment,
};
use soul_core::performance_optimization::{
    analyze_performance_optimization, print_optimization_analysis,
};
use soul_core::process::ResourceThreshold;
use std::process;

#[derive(Parser)]
#[command(name = "soul-collector")]
#[command(about = "A haunting system monitoring tool with in-place display capabilities")]
#[command(version = env!("CARGO_PKG_VERSION"))]
#[command(long_about = r#"
Soul Collector - Advanced System Monitoring Tool

A high-performance system monitoring CLI tool that provides real-time metrics
with both scrolling and in-place display modes. Features comprehensive system
monitoring including CPU, memory, disk, network, and process information.

DISPLAY MODES:
  in-place   - Updates metrics in the same terminal position (like top/htop)
  scrolling  - Traditional scrolling output with timestamps
  auto       - Automatically detect best mode based on terminal capabilities

ENVIRONMENT VARIABLES:
  SOUL_COLLECTOR_DISPLAY_MODE    - Default display mode (in-place, scrolling, auto)
  SOUL_COLLECTOR_NO_ANSI         - Disable ANSI sequences (same as --disable-colors)
  SOUL_COLLECTOR_FORCE_COLORS    - Force color output even in non-TTY environments
  SOUL_COLLECTOR_COMPACT_MODE    - Use compact display for small terminals
  NO_COLOR                       - Standard environment variable to disable colors

EXAMPLES:
  soul-collector monitor                           # Basic monitoring with auto-detection
  soul-collector monitor --display-mode in-place  # Force in-place display
  soul-collector monitor --processes --interval 500  # Monitor with processes every 500ms
  soul-collector monitor --compact-mode --show-timing # Compact mode with performance info
  soul-collector snapshot --format json           # One-time JSON snapshot
"#)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Monitor system metrics in real-time with configurable display modes
    #[command(long_about = r#"
Monitor system metrics in real-time with advanced display options.

The monitor command provides continuous system monitoring with support for
both traditional scrolling output and modern in-place updates similar to
top or htop. The display mode is automatically detected based on terminal
capabilities, but can be overridden with command-line flags.

DISPLAY MODES:
  auto       - Automatically detect best mode (default)
  in-place   - Update metrics in same position (requires ANSI support)
  scrolling  - Traditional scrolling output with timestamps

PERFORMANCE TUNING:
  The tool automatically adjusts refresh rates based on terminal performance
  to maintain smooth updates while staying within the 50ms target update time.
  Use --min-update-interval to override automatic adjustment.

EXAMPLES:
  soul-collector monitor
  soul-collector monitor --display-mode in-place --processes
  soul-collector monitor --interval 2000 --output metrics.log
  soul-collector monitor --compact-mode --show-timing
"#)]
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

        /// Display mode: 'in-place' for top-like updates, 'scrolling' for traditional output, 'auto' for detection
        #[arg(long, default_value = "auto", value_name = "MODE")]
        #[arg(help = "Display mode (in-place, scrolling, auto)")]
        display_mode: String,

        /// Force scrolling mode, disabling in-place display even if terminal supports it
        #[arg(long)]
        #[arg(help = "Force scrolling mode (disable in-place display)")]
        no_in_place: bool,

        /// Force in-place mode, ignoring terminal capability detection (may cause display issues)
        #[arg(long)]
        #[arg(help = "Force in-place mode (ignore capability detection)")]
        force_in_place: bool,

        /// Keep cursor visible during updates (useful for debugging display issues)
        #[arg(long)]
        #[arg(help = "Keep cursor visible during updates")]
        no_cursor_hide: bool,

        /// Disable color output for compatibility with terminals that don't support ANSI colors
        #[arg(long)]
        #[arg(help = "Disable color output for compatibility")]
        disable_colors: bool,

        /// Use compact display mode optimized for small terminals (< 80x24)
        #[arg(long)]
        #[arg(help = "Use compact mode for small terminals")]
        compact_mode: bool,

        /// Show performance timing information including render times and update statistics
        #[arg(long)]
        #[arg(help = "Show performance timing information")]
        show_timing: bool,

        /// Override automatic refresh rate adjustment with fixed minimum interval (ms)
        #[arg(long, value_name = "MS")]
        #[arg(help = "Minimum update interval in milliseconds (overrides auto-adjustment)")]
        min_update_interval: Option<u64>,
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

    /// Show detailed usage examples and configuration guide
    #[command(long_about = r#"
Display comprehensive usage examples and configuration guidance.

This command provides detailed examples for different use cases, explains
environment variable configuration, and offers troubleshooting tips for
common display issues.
"#)]
    Guide,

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
                println!(
                    "📈 Overall Impact: {:.1}%",
                    comparison.overall_performance_impact
                );
                println!(
                    "🚨 Regression Detected: {}",
                    if comparison.regression_detected {
                        "YES"
                    } else {
                        "NO"
                    }
                );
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

                    println!(
                        "{} {}: {:.2}ms → {:.2}ms ({:+.1}%)",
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
                eprintln!(
                    "⚠️  Could not load comparison file '{}': {}",
                    compare_filename, e
                );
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
            display_mode,
            no_in_place,
            force_in_place,
            no_cursor_hide,
            disable_colors,
            compact_mode,
            show_timing,
            min_update_interval,
        } => {
            // Apply environment variable overrides
            let effective_display_mode =
                std::env::var("SOUL_COLLECTOR_DISPLAY_MODE").unwrap_or(display_mode);
            let effective_disable_colors = disable_colors
                || std::env::var("SOUL_COLLECTOR_NO_ANSI").is_ok()
                || std::env::var("NO_COLOR").is_ok();
            let effective_force_colors = std::env::var("SOUL_COLLECTOR_FORCE_COLORS").is_ok();
            let effective_compact_mode =
                compact_mode || std::env::var("SOUL_COLLECTOR_COMPACT_MODE").is_ok();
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
                &effective_display_mode,
                no_in_place,
                force_in_place,
                no_cursor_hide,
                effective_disable_colors || !effective_force_colors,
                effective_compact_mode,
                show_timing,
                min_update_interval,
            )
            .await
        }

        Commands::Snapshot { format, processes } => runner::take_snapshot(&format, processes).await,

        Commands::Guide => {
            show_detailed_help();
            Ok(())
        }

        Commands::Debug => match soul_core::debug_test::run_all_debug_tests() {
            Ok(()) => Ok(()),
            Err(e) => {
                eprintln!("Debug test error: {}", e);
                Err(e)
            }
        },

        Commands::Benchmark {
            iterations,
            save,
            compare,
            analyze,
        } => match run_benchmark_command(iterations, save, compare, analyze).await {
            Ok(()) => Ok(()),
            Err(e) => {
                eprintln!("Benchmark error: {}", e);
                Err(e)
            }
        },
    };

    if let Err(e) = result {
        eprintln!("Error: {}", e);
        process::exit(1);
    }
}

/// Show detailed usage examples and configuration guidance
fn show_detailed_help() {
    println!(
        r#"
🔮 SOUL COLLECTOR - DETAILED USAGE GUIDE
═══════════════════════════════════════════

BASIC USAGE:
  soul-collector monitor                    # Start monitoring with auto-detection
  soul-collector snapshot                   # Take a one-time snapshot
  soul-collector guide                      # Show this detailed guide

DISPLAY MODES:
  --display-mode auto        # Auto-detect best mode (default)
  --display-mode in-place    # Top-like updates in same position
  --display-mode scrolling   # Traditional scrolling output
  --no-in-place             # Force scrolling mode
  --force-in-place          # Force in-place mode (may cause issues)

MONITORING OPTIONS:
  --interval 500            # Update every 500ms (default: 1000ms)
  --processes              # Include process monitoring
  --output metrics.log     # Log to file
  --format json            # Output in JSON format
  --cpu-threshold 85       # CPU alert threshold (default: 80%)
  --memory-threshold 95    # Memory alert threshold (default: 90%)

DISPLAY CUSTOMIZATION:
  --compact-mode           # Optimized for small terminals
  --show-timing           # Show performance information
  --disable-colors        # Disable color output
  --no-cursor-hide        # Keep cursor visible (debugging)
  --min-update-interval 100  # Override auto refresh rate

ENVIRONMENT VARIABLES:
  SOUL_COLLECTOR_DISPLAY_MODE=scrolling    # Default display mode
  SOUL_COLLECTOR_NO_ANSI=1                # Disable ANSI sequences
  SOUL_COLLECTOR_FORCE_COLORS=1           # Force colors in non-TTY
  SOUL_COLLECTOR_COMPACT_MODE=1           # Enable compact mode
  NO_COLOR=1                              # Standard no-color variable

COMMON USE CASES:

  📊 Basic System Monitoring:
    soul-collector monitor

  🔍 Detailed Process Monitoring:
    soul-collector monitor --processes --interval 500

  📝 Logging to File:
    soul-collector monitor --output system-metrics.log --format json

  💻 Small Terminal/SSH:
    soul-collector monitor --compact-mode --no-in-place

  🚀 Performance Monitoring:
    soul-collector monitor --show-timing --min-update-interval 100

  📱 Mobile/Narrow Terminal:
    SOUL_COLLECTOR_COMPACT_MODE=1 soul-collector monitor

  🎨 No Colors (for scripts):
    soul-collector monitor --disable-colors --format json

TROUBLESHOOTING:

  ❌ Display Issues:
    • Use --no-in-place if display is corrupted
    • Try --compact-mode for small terminals
    • Set SOUL_COLLECTOR_NO_ANSI=1 for basic terminals

  ❌ Performance Issues:
    • Increase --interval for slower systems
    • Use --min-update-interval to limit refresh rate
    • Try --compact-mode to reduce output complexity

  ❌ Terminal Compatibility:
    • Modern terminals: iTerm2, Alacritty, Windows Terminal
    • Legacy terminals: Use --no-in-place --disable-colors
    • SSH/Remote: Set SOUL_COLLECTOR_DISPLAY_MODE=scrolling

  ❌ Output Redirection:
    • Pipes/files: Use --format json --no-in-place
    • Scripts: Set NO_COLOR=1 for clean output

PERFORMANCE NOTES:
  • Target update time: 50ms per refresh
  • Auto-adjusts refresh rate based on terminal performance
  • Use --show-timing to monitor render performance
  • Compact mode reduces CPU usage on slower systems

For more information, visit: https://github.com/your-repo/soul-collector
"#
    );
}
