use thiserror::Error;

/// Main error type for Soul Collector operations
#[derive(Error, Debug, Clone)]
pub enum SoulCollectorError {
    #[error("System metrics collection error: {0}")]
    SystemMetricsError(String),

    #[error("Serialization error: {0}")]
    SerializationError(String),

    #[error("Processing error: {0}")]
    ProcessingError(String),

    #[error("Threshold exceeded error: {0}")]
    ThresholdExceededError(String),

    #[error("IO error: {0}")]
    IoError(String),

    #[error("JSON error: {0}")]
    JsonError(String),

    #[error("System time error: {0}")]
    SystemTimeError(String),

    #[error("Invalid configuration: {0}")]
    InvalidConfiguration(String),
}

// Manual From implementations for non-Clone types
impl From<std::io::Error> for SoulCollectorError {
    fn from(error: std::io::Error) -> Self {
        SoulCollectorError::IoError(error.to_string())
    }
}

impl From<serde_json::Error> for SoulCollectorError {
    fn from(error: serde_json::Error) -> Self {
        SoulCollectorError::JsonError(error.to_string())
    }
}

impl From<std::time::SystemTimeError> for SoulCollectorError {
    fn from(error: std::time::SystemTimeError) -> Self {
        SoulCollectorError::SystemTimeError(error.to_string())
    }
}

// For WASM compatibility, we need to convert to JsValue
#[cfg(target_arch = "wasm32")]
impl From<SoulCollectorError> for wasm_bindgen::JsValue {
    fn from(error: SoulCollectorError) -> Self {
        use js_sys::Object;

        let error_obj = Object::new();

        let (error_type, message) = match error {
            SoulCollectorError::SystemMetricsError(msg) => ("SystemMetricsError", msg),
            SoulCollectorError::SerializationError(msg) => ("SerializationError", msg),
            SoulCollectorError::ProcessingError(msg) => ("ProcessingError", msg),
            SoulCollectorError::ThresholdExceededError(msg) => ("ThresholdExceededError", msg),
            SoulCollectorError::IoError(e) => ("SystemMetricsError", e.to_string()),
            SoulCollectorError::JsonError(e) => ("SerializationError", e.to_string()),
            SoulCollectorError::SystemTimeError(e) => ("SystemMetricsError", e.to_string()),
            SoulCollectorError::InvalidConfiguration(msg) => ("InvalidConfiguration", msg),
        };

        js_sys::Reflect::set(&error_obj, &"type".into(), &error_type.into()).unwrap();
        js_sys::Reflect::set(&error_obj, &"message".into(), &message.into()).unwrap();

        error_obj.into()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_error_creation() {
        let error = SoulCollectorError::SystemMetricsError("Test error".to_string());
        assert_eq!(
            error.to_string(),
            "System metrics collection error: Test error"
        );
    }

    #[test]
    fn test_error_from_io() {
        let io_error = std::io::Error::new(std::io::ErrorKind::NotFound, "File not found");
        let soul_error = SoulCollectorError::from(io_error);
        assert!(matches!(soul_error, SoulCollectorError::IoError(_)));
    }

    #[test]
    fn test_error_from_json() {
        let json_error = serde_json::from_str::<serde_json::Value>("invalid json").unwrap_err();
        let soul_error = SoulCollectorError::from(json_error);
        assert!(matches!(soul_error, SoulCollectorError::JsonError(_)));
    }

    #[test]
    fn test_error_display() {
        let errors = vec![
            SoulCollectorError::SystemMetricsError("system error".to_string()),
            SoulCollectorError::SerializationError("serialization error".to_string()),
            SoulCollectorError::ProcessingError("processing error".to_string()),
            SoulCollectorError::ThresholdExceededError("threshold error".to_string()),
        ];

        for error in errors {
            let error_string = error.to_string();
            assert!(!error_string.is_empty(), "Error string should not be empty");
            assert!(
                error_string.contains("error"),
                "Error string should contain 'error'"
            );
        }
    }
}
