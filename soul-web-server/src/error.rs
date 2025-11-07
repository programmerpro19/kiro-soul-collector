// Error types for Soul Collector Web Server

/// Result type alias for server operations
pub type Result<T> = std::result::Result<T, ServerError>;

/// Server error types
#[derive(Debug, thiserror::Error)]
pub enum ServerError {
    /// Failed to bind to the specified address
    #[error("Failed to bind to {0}:{1}: {2}")]
    BindError(String, u16, #[source] std::io::Error),

    /// Metrics collection failed
    #[error("Metrics collection failed: {0}")]
    MetricsError(String),

    /// WebSocket error
    #[error("WebSocket error: {0}")]
    WebSocketError(String),

    /// Configuration error
    #[error("Configuration error: {0}")]
    ConfigError(String),

    /// IO error
    #[error("IO error: {0}")]
    IoError(#[from] std::io::Error),

    /// Serialization error
    #[error("Serialization error: {0}")]
    SerializationError(#[from] serde_json::Error),

    /// Generic error
    #[error("{0}")]
    Other(String),
}

impl ServerError {
    /// Create a new metrics error
    pub fn metrics<S: Into<String>>(msg: S) -> Self {
        ServerError::MetricsError(msg.into())
    }

    /// Create a new WebSocket error
    pub fn websocket<S: Into<String>>(msg: S) -> Self {
        ServerError::WebSocketError(msg.into())
    }

    /// Create a new configuration error
    pub fn config<S: Into<String>>(msg: S) -> Self {
        ServerError::ConfigError(msg.into())
    }
}

// Convert from soul-core-cli errors
impl From<soul_core::error::SoulCollectorError> for ServerError {
    fn from(error: soul_core::error::SoulCollectorError) -> Self {
        match error {
            soul_core::error::SoulCollectorError::SystemMetricsError(msg) => {
                ServerError::MetricsError(format!("System metrics error: {}", msg))
            }
            soul_core::error::SoulCollectorError::SerializationError(msg) => {
                ServerError::MetricsError(format!("Serialization error: {}", msg))
            }
            soul_core::error::SoulCollectorError::ProcessingError(msg) => {
                ServerError::MetricsError(format!("Processing error: {}", msg))
            }
            soul_core::error::SoulCollectorError::ThresholdExceededError(msg) => {
                ServerError::MetricsError(format!("Threshold exceeded: {}", msg))
            }
            soul_core::error::SoulCollectorError::IoError(msg) => {
                ServerError::MetricsError(format!("IO error: {}", msg))
            }
            soul_core::error::SoulCollectorError::JsonError(msg) => {
                ServerError::SerializationError(serde_json::Error::io(std::io::Error::new(
                    std::io::ErrorKind::InvalidData,
                    msg,
                )))
            }
            soul_core::error::SoulCollectorError::SystemTimeError(msg) => {
                ServerError::MetricsError(format!("System time error: {}", msg))
            }
            soul_core::error::SoulCollectorError::InvalidConfiguration(msg) => {
                ServerError::ConfigError(msg)
            }
        }
    }
}

// Convert to Axum response
impl axum::response::IntoResponse for ServerError {
    fn into_response(self) -> axum::response::Response {
        let status = match &self {
            ServerError::BindError(_, _, _) => axum::http::StatusCode::INTERNAL_SERVER_ERROR,
            ServerError::MetricsError(_) => axum::http::StatusCode::INTERNAL_SERVER_ERROR,
            ServerError::WebSocketError(_) => axum::http::StatusCode::BAD_REQUEST,
            ServerError::ConfigError(_) => axum::http::StatusCode::INTERNAL_SERVER_ERROR,
            ServerError::IoError(_) => axum::http::StatusCode::INTERNAL_SERVER_ERROR,
            ServerError::SerializationError(_) => axum::http::StatusCode::INTERNAL_SERVER_ERROR,
            ServerError::Other(_) => axum::http::StatusCode::INTERNAL_SERVER_ERROR,
        };

        let body = serde_json::json!({
            "error": self.to_string(),
        });

        (status, axum::Json(body)).into_response()
    }
}
