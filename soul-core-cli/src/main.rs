//! Soul Collector CLI - System Monitoring Tool
//!
//! A high-performance system monitoring CLI tool that collects comprehensive
//! system metrics including CPU, memory, disk, network, and process information.

// Only compile the CLI binary for non-WASM targets
#![cfg(not(target_arch = "wasm32"))]

use clap::{Parser, Subcommand};
use soul_core::cli::runner;
use soul_core::process::ResourceThreshold;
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
    };

    if let Err(e) = result {
        eprintln!("Error: {}", e);
        process::exit(1);
    }
}
