// HTTP request handlers

use axum::{extract::State, Json, response::IntoResponse};
use serde_json::json;
use std::sync::Arc;

use crate::error::Result;
use crate::metrics::{MetricsCollector, MetricsBroadcaster};
use crate::config::ServerConfig;

/// Shared application state
#[derive(Clone)]
pub struct AppState {
    pub config: Arc<ServerConfig>,
    pub collector: Arc<MetricsCollector>,
    pub broadcaster: Arc<MetricsBroadcaster>,
}

// Keep backward compatibility with old field name
impl AppState {
    pub fn metrics_collector(&self) -> &Arc<MetricsCollector> {
        &self.collector
    }
}

/// Health check endpoint handler
/// 
/// Returns server health status and basic information.
/// 
/// # Endpoint
/// `GET /api/health`
/// 
/// # Response
/// ```json
/// {
///   "status": "ok",
///   "service": "soul-collector-web-server",
///   "version": "0.1.0"
/// }
/// ```
pub async fn health_check() -> impl IntoResponse {
    Json(json!({
        "status": "ok",
        "service": "soul-collector-web-server",
        "version": env!("CARGO_PKG_VERSION")
    }))
}

/// Get all metrics endpoint handler
/// 
/// Returns all system metrics including CPU, memory, disk, network, GPU, and system info.
/// 
/// # Endpoint
/// `GET /api/metrics`
/// 
/// # Response
/// Returns the complete `SystemMetrics` structure as JSON with connection metadata.
/// 
/// # Errors
/// Returns an error if metrics collection has failed or if serialization fails.
pub async fn get_all_metrics(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    tracing::debug!("GET /api/metrics - Fetching all system metrics");
    let mut metrics = state.collector.get_current().await;
    
    // Add connection metadata for HTTP API
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    
    // Calculate data freshness (time since metrics were collected)
    let data_age = now.saturating_sub(metrics.timestamp);
    metrics.metadata.data_freshness_ms = Some(data_age);
    metrics.metadata.server_version = Some(env!("CARGO_PKG_VERSION").to_string());
    
    tracing::trace!(
        "Metrics retrieved: {} CPU cores, {} network interfaces, {} disks (data age: {}ms)",
        metrics.cpu_usage.len(),
        metrics.network.len(),
        metrics.disk.len(),
        data_age
    );
    
    // Return metrics with additional connection metadata
    Ok(Json(json!({
        "data": metrics,
        "timestamp": now,
        "connection_metadata": {
            "server_version": env!("CARGO_PKG_VERSION"),
            "data_freshness_ms": data_age,
            "collection_time_ms": metrics.metadata.collection_time_ms
        }
    })))
}

/// Get CPU metrics endpoint handler
/// 
/// Returns only CPU usage metrics.
/// 
/// # Endpoint
/// `GET /api/metrics/cpu`
/// 
/// # Response
/// ```json
/// [25.5, 30.2, 28.1, ...]
/// ```
pub async fn get_cpu_metrics(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    tracing::debug!("GET /api/metrics/cpu - Fetching CPU metrics");
    let metrics = state.collector.get_current().await;
    Ok(Json(metrics.cpu_usage))
}

/// Get memory metrics endpoint handler
/// 
/// Returns only memory usage metrics.
/// 
/// # Endpoint
/// `GET /api/metrics/memory`
/// 
/// # Response
/// ```json
/// {
///   "total": 17179869184,
///   "used": 12884901888,
///   "available": 4294967296,
///   "usage_percentage": 75.0,
///   ...
/// }
/// ```
pub async fn get_memory_metrics(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    tracing::debug!("GET /api/metrics/memory - Fetching memory metrics");
    let metrics = state.collector.get_current().await;
    Ok(Json(metrics.memory))
}

/// Get network metrics endpoint handler
/// 
/// Returns network interface metrics with intelligent interface selection.
/// 
/// # Endpoint
/// `GET /api/metrics/network`
/// 
/// # Response
/// ```json
/// [
///   {
///     "interface_name": "en0",
///     "bytes_received": 1048576000,
///     "bytes_transmitted": 524288000,
///     ...
///   }
/// ]
/// ```
pub async fn get_network_metrics(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    tracing::debug!("GET /api/metrics/network - Fetching network metrics");
    let metrics = state.collector.get_current().await;
    
    // Apply network interface selection logic
    use crate::metrics::network_selection::select_network_interfaces;
    let selected_interfaces = select_network_interfaces(&metrics.network);
    
    tracing::trace!(
        "Selected {} network interfaces from {} total",
        selected_interfaces.len(),
        metrics.network.len()
    );
    
    Ok(Json(selected_interfaces))
}

/// Get disk metrics endpoint handler
/// 
/// Returns disk usage metrics for all mounted volumes.
/// 
/// # Endpoint
/// `GET /api/metrics/disk`
/// 
/// # Response
/// ```json
/// [
///   {
///     "mount_point": "/",
///     "total": 500000000000,
///     "used": 250000000000,
///     ...
///   }
/// ]
/// ```
pub async fn get_disk_metrics(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    tracing::debug!("GET /api/metrics/disk - Fetching disk metrics");
    let metrics = state.collector.get_current().await;
    Ok(Json(metrics.disk))
}

/// Get GPU metrics endpoint handler
/// 
/// Returns GPU utilization and memory usage if GPU hardware is present.
/// 
/// # Endpoint
/// `GET /api/metrics/gpu`
/// 
/// # Response
/// ```json
/// {
///   "utilization": 45.5,
///   "memory_used": 2048,
///   ...
/// }
/// ```
/// 
/// Returns `null` if no GPU is detected.
pub async fn get_gpu_metrics(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    tracing::debug!("GET /api/metrics/gpu - Fetching GPU metrics");
    let metrics = state.collector.get_current().await;
    Ok(Json(metrics.gpu))
}

/// Get system info endpoint handler
/// 
/// Returns system information including OS, kernel, hostname, and uptime.
/// 
/// # Endpoint
/// `GET /api/metrics/system`
/// 
/// # Response
/// ```json
/// {
///   "os_name": "Linux",
///   "os_version": "5.15.0",
///   "kernel_version": "5.15.0-91-generic",
///   "hostname": "server-01",
///   "uptime": 86400,
///   ...
/// }
/// ```
pub async fn get_system_info(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    tracing::debug!("GET /api/metrics/system - Fetching system info");
    let metrics = state.collector.get_current().await;
    Ok(Json(metrics.system_info))
}

/// Configure CORS middleware for cross-origin requests
/// 
/// This function creates a CORS layer that can be added to the Axum router.
/// By default, it allows all origins, but this can be configured based on
/// the server configuration.
/// 
/// # Returns
/// A configured CORS layer for use with Tower middleware
/// 
/// # Example
/// ```no_run
/// use soul_web_server::server::configure_cors;
/// use axum::Router;
/// 
/// let cors_layer = configure_cors();
/// let app: Router = Router::new().layer(cors_layer);
/// ```
pub fn configure_cors() -> tower_http::cors::CorsLayer {
    use tower_http::cors::{Any, CorsLayer};
    
    tracing::info!("CORS enabled: allowing all origins");
    
    CorsLayer::new()
        // Allow all origins
        .allow_origin(Any)
        // Allow common HTTP methods
        .allow_methods([
            axum::http::Method::GET,
            axum::http::Method::POST,
            axum::http::Method::OPTIONS,
        ])
        // Allow common headers
        .allow_headers([
            axum::http::header::CONTENT_TYPE,
            axum::http::header::AUTHORIZATION,
            axum::http::header::ACCEPT,
        ])
        // Allow credentials
        .allow_credentials(false)
        // Cache preflight requests for 1 hour
        .max_age(std::time::Duration::from_secs(3600))
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{
        body::Body,
        http::{Request, StatusCode},
        Router,
    };
    use tower::ServiceExt;
    
    #[tokio::test]
    async fn test_health_check() {
        let response = health_check().await.into_response();
        assert_eq!(response.status(), StatusCode::OK);
    }
    
    #[tokio::test]
    async fn test_cors_configuration() {
        let cors_layer = configure_cors();
        
        // Create a simple router with CORS
        let app = Router::new()
            .route("/test", axum::routing::get(|| async { "test" }))
            .layer(cors_layer);
        
        // Test OPTIONS request (preflight)
        let request = Request::builder()
            .method("OPTIONS")
            .uri("/test")
            .header("Origin", "http://example.com")
            .header("Access-Control-Request-Method", "GET")
            .body(Body::empty())
            .unwrap();
        
        let response = app.oneshot(request).await.unwrap();
        
        // Should have CORS headers
        assert!(response.headers().contains_key("access-control-allow-origin"));
    }
}
