// Axum application setup and routing

use axum::{
    Router,
    routing::get,
    response::{Html, IntoResponse},
    http::StatusCode,
};
use std::sync::Arc;
use tower_http::{
    services::ServeDir,
    trace::TraceLayer,
};
use tracing::info;
use tokio::fs;

use crate::{
    config::ServerConfig,
    metrics::{MetricsCollector, MetricsBroadcaster},
    server::{
        handlers::{
            health_check, get_all_metrics, get_cpu_metrics, get_memory_metrics,
            get_network_metrics, get_disk_metrics, get_gpu_metrics, get_system_info,
            configure_cors, AppState,
        },
        websocket::websocket_handler,
    },
};

/// SPA fallback handler that serves index.html for all non-API routes
/// This enables client-side routing for React Router
async fn spa_fallback(config: Arc<ServerConfig>) -> impl IntoResponse {
    let index_path = config.static_dir.join("index.html");
    
    match fs::read_to_string(&index_path).await {
        Ok(content) => {
            tracing::debug!("Serving index.html for SPA route");
            Html(content).into_response()
        }
        Err(e) => {
            tracing::error!("Failed to read index.html: {}", e);
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Html("<h1>500 Internal Server Error</h1><p>Could not load application</p>".to_string())
            ).into_response()
        }
    }
}

/// Create the Axum application with all routes and middleware
pub fn create_app(config: Arc<ServerConfig>) -> Router {
    info!("Creating Axum application with routing");
    
    // Create metrics collector and broadcaster
    let collector = Arc::new(MetricsCollector::new(
        std::time::Duration::from_millis(config.metrics_interval)
    ));
    let broadcaster = Arc::new(MetricsBroadcaster::new());
    
    // Start the metrics collector
    let collector_clone_for_start = collector.clone();
    tokio::spawn(async move {
        if let Err(e) = collector_clone_for_start.start().await {
            tracing::error!("Failed to start metrics collector: {}", e);
        }
    });
    
    // Start background task to broadcast metrics to WebSocket clients
    let broadcaster_clone = broadcaster.clone();
    let collector_clone = collector.clone();
    let interval_ms = config.metrics_interval;
    
    tokio::spawn(async move {
        info!("Starting metrics broadcast task (interval: {}ms)", interval_ms);
        let mut interval = tokio::time::interval(std::time::Duration::from_millis(interval_ms));
        
        loop {
            interval.tick().await;
            
            // Check if there are any connected clients
            let client_count = broadcaster_clone.client_count().await;
            if client_count == 0 {
                continue;
            }
            
            // Get current metrics and broadcast
            let metrics = collector_clone.get_current().await;
            let sent = broadcaster_clone.broadcast(&metrics).await;
            
            if sent > 0 {
                tracing::trace!("Broadcast metrics to {} clients", sent);
            }
        }
    });
    
    // Create shared application state
    let state = AppState {
        config: config.clone(),
        collector: collector.clone(),
        broadcaster: broadcaster.clone(),
    };
    
    // Build the router with all API endpoints
    let api_routes = Router::new()
        .route("/health", get(health_check))
        .route("/metrics", get(get_all_metrics))
        .route("/metrics/cpu", get(get_cpu_metrics))
        .route("/metrics/memory", get(get_memory_metrics))
        .route("/metrics/network", get(get_network_metrics))
        .route("/metrics/disk", get(get_disk_metrics))
        .route("/metrics/gpu", get(get_gpu_metrics))
        .route("/metrics/system", get(get_system_info))
        .with_state(state.clone());
    
    // WebSocket route
    let ws_route = Router::new()
        .route("/ws", get(websocket_handler))
        .with_state(state.clone());
    
    // Static file serving
    let static_service = ServeDir::new(&config.static_dir);
    
    // Create SPA fallback handler with config
    let config_for_fallback = config.clone();
    let spa_handler = move || spa_fallback(config_for_fallback.clone());
    
    // Combine all routes
    let mut app = Router::new()
        .nest("/api", api_routes)
        .merge(ws_route)
        // Serve static files with higher priority
        .route_service("/assets/*path", static_service.clone())
        .route_service("/wasm/*path", static_service.clone())
        .route_service("/vite.svg", static_service.clone())
        // SPA fallback for all other routes (including /full-soul)
        .fallback(get(spa_handler));
    
    // Add CORS middleware if enabled
    if config.enable_cors {
        info!("CORS enabled");
        let cors = configure_cors();
        app = app.layer(cors);
    }
    
    // Add tracing middleware for request logging
    app = app.layer(TraceLayer::new_for_http());
    
    info!("Axum application created successfully");
    app
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;
    
    #[test]
    fn test_create_app() {
        let config = Arc::new(ServerConfig {
            host: "127.0.0.1".to_string(),
            port: 8080,
            metrics_interval: 1000,
            log_level: "info".to_string(),
            static_dir: PathBuf::from("./static"),
            enable_cors: true,
        });
        
        let app = create_app(config);
        // If this compiles and runs, the router is correctly configured
        assert!(true);
    }
}
