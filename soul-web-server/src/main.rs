// Main entry point for Soul Collector Web Server

use soul_web_server::{
    config::ServerConfig,
    server::create_app,
    Result,
};
use std::sync::Arc;
use tokio::signal;
use tracing::{info, error};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> Result<()> {
    // Load configuration from all sources
    let config = match ServerConfig::load() {
        Ok(config) => config,
        Err(e) => {
            eprintln!("Failed to load configuration: {}", e);
            std::process::exit(1);
        }
    };
    
    // Initialize logging based on config
    init_logging(&config.log_level);
    
    // Log startup information
    info!("╔═══════════════════════════════════════════════════════════╗");
    info!("║        Soul Collector Web Server - Starting Up           ║");
    info!("╚═══════════════════════════════════════════════════════════╝");
    info!("");
    info!("Configuration:");
    info!("  Host: {}", config.host);
    info!("  Port: {}", config.port);
    info!("  Metrics Interval: {}ms", config.metrics_interval);
    info!("  Log Level: {}", config.log_level);
    info!("  Static Dir: {}", config.static_dir.display());
    info!("  CORS Enabled: {}", config.enable_cors);
    info!("");
    
    // Create the Axum application
    let config = Arc::new(config);
    let app = create_app(config.clone());
    
    // Bind to the configured address
    let addr = format!("{}:{}", config.host, config.port);
    let listener = match tokio::net::TcpListener::bind(&addr).await {
        Ok(listener) => listener,
        Err(e) => {
            error!("Failed to bind to {}: {}", addr, e);
            return Err(soul_web_server::ServerError::BindError(
                config.host.clone(),
                config.port,
                e,
            ));
        }
    };
    
    // Log accessible URLs
    log_accessible_urls(&config.host, config.port);
    
    info!("");
    info!("Server is ready to accept connections!");
    info!("Press Ctrl+C to shutdown gracefully");
    info!("");
    
    // Start the server with graceful shutdown
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    
    info!("Server shutdown complete");
    Ok(())
}

/// Initialize logging with the specified log level
/// 
/// Supports multiple log levels:
/// - error: Only errors
/// - warn: Warnings and errors
/// - info: Informational messages, warnings, and errors (default)
/// - debug: Debug messages and above
/// - trace: All messages including trace (verbose mode)
/// 
/// The log level can be overridden by setting the RUST_LOG environment variable.
fn init_logging(log_level: &str) {
    // Try to get log level from environment first, fall back to config
    let filter = tracing_subscriber::EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| {
            // Set log level for our crate and dependencies
            let filter_str = match log_level {
                "trace" => {
                    // Verbose mode: trace for our crate, debug for dependencies
                    "soul_web_server=trace,soul_core=debug,tower_http=debug,axum=debug"
                }
                "debug" => {
                    // Debug mode: debug for our crate, info for dependencies
                    "soul_web_server=debug,soul_core=info,tower_http=info,axum=info"
                }
                "info" => {
                    // Info mode: info for our crate and dependencies
                    "soul_web_server=info,soul_core=info,tower_http=info,axum=info"
                }
                "warn" => {
                    // Warn mode: warnings only
                    "soul_web_server=warn,soul_core=warn,tower_http=warn,axum=warn"
                }
                "error" => {
                    // Error mode: errors only
                    "soul_web_server=error,soul_core=error,tower_http=error,axum=error"
                }
                _ => {
                    // Default to info if invalid level specified
                    eprintln!("Invalid log level '{}', defaulting to 'info'", log_level);
                    "soul_web_server=info,soul_core=info,tower_http=info,axum=info"
                }
            };
            tracing_subscriber::EnvFilter::new(filter_str)
        });
    
    // Configure the logging format
    let fmt_layer = tracing_subscriber::fmt::layer()
        .with_target(true)
        .with_thread_ids(false)
        .with_thread_names(false)
        .with_line_number(true)
        .with_file(false);
    
    tracing_subscriber::registry()
        .with(filter)
        .with(fmt_layer)
        .init();
    
    // Log the active log level
    match log_level {
        "trace" => tracing::info!("Verbose logging enabled (trace level)"),
        "debug" => tracing::info!("Debug logging enabled"),
        _ => {}
    }
}

/// Log all accessible URLs for the server
fn log_accessible_urls(host: &str, port: u16) {
    info!("Accessible URLs:");
    
    // Local access
    info!("  Local:   http://localhost:{}", port);
    info!("           http://127.0.0.1:{}", port);
    
    // Network access
    if host == "0.0.0.0" {
        info!("");
        info!("  Network: Server is accessible from any network interface");
        
        // Try to get local IP addresses
        if let Ok(hostname) = hostname::get() {
            if let Some(hostname_str) = hostname.to_str() {
                info!("  Hostname: http://{}:{}", hostname_str, port);
            }
        }
        
        // List network interfaces
        match local_ip_address::list_afinet_netifas() {
            Ok(network_interfaces) => {
                for (name, ip) in network_interfaces.iter() {
                    if !ip.is_loopback() {
                        info!("  {} http://{}:{}", name, ip, port);
                    }
                }
            }
            Err(_) => {
                info!("  (Use your machine's IP address to access from other devices)");
            }
        }
    } else {
        info!("  Network: http://{}:{}", host, port);
    }
    
    info!("");
    info!("API Endpoints:");
    info!("  Health:  http://localhost:{}/api/health", port);
    info!("  Metrics: http://localhost:{}/api/metrics", port);
    info!("  WebSocket: ws://localhost:{}/ws", port);
}

/// Wait for shutdown signal (Ctrl+C or SIGTERM)
async fn shutdown_signal() {
    let ctrl_c = async {
        signal::ctrl_c()
            .await
            .expect("Failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        signal::unix::signal(signal::unix::SignalKind::terminate())
            .expect("Failed to install SIGTERM handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {
            info!("");
            info!("Received Ctrl+C, initiating graceful shutdown...");
        },
        _ = terminate => {
            info!("");
            info!("Received SIGTERM, initiating graceful shutdown...");
        },
    }
    
    info!("Cleaning up resources...");
}
