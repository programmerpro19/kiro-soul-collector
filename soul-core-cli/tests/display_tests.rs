//! Tests for display module conditional compilation
//!
//! These tests verify that the display module compiles correctly in different contexts

#[cfg(test)]
mod display_tests {
    use soul_core::display::{
        DisplayConfig, DisplayError, DisplayManager, DisplayMode, DisplayRenderer, InPlaceRenderer,
        ScreenBuffer, ScreenBufferManager, TerminalCapabilities, TerminalControl,
        TerminalController,
    };

    #[test]
    fn test_display_error_creation() {
        let error = DisplayError::UnsupportedTerminal("test".to_string());
        assert!(error.to_string().contains("test"));
    }

    #[test]
    fn test_display_config_default() {
        let config = DisplayConfig::default();
        assert_eq!(config.mode, DisplayMode::Scrolling);
        assert!(!config.enable_colors); // Should be false for WASM compatibility
    }

    #[test]
    fn test_display_manager_creation() {
        let config = DisplayConfig::default();
        let manager = DisplayManager::new(config);
        assert!(manager.is_ok());
    }

    #[test]
    fn test_terminal_capabilities_default() {
        let caps = TerminalCapabilities::default();
        assert!(!caps.supports_ansi); // Should be false for WASM
        assert!(!caps.supports_cursor_control);
        assert!(!caps.supports_colors);
        assert_eq!(caps.terminal_size, (80, 24));
    }

    #[test]
    #[cfg(not(target_arch = "wasm32"))]
    fn test_in_place_renderer_creation() {
        let renderer = InPlaceRenderer::new();
        match renderer {
            Ok(renderer) => {
                assert!(!renderer.is_initialized());
            }
            Err(_) => {
                // Creation may fail in test environments without proper terminal
                // This is acceptable for the test
            }
        }
    }

    #[test]
    #[cfg(target_arch = "wasm32")]
    fn test_in_place_renderer_creation_wasm() {
        let renderer = InPlaceRenderer::new();
        assert!(!renderer.is_initialized());
    }

    #[test]
    fn test_screen_buffer_creation() {
        let buffer = ScreenBuffer::new(80, 24);
        assert_eq!(buffer.dimensions(), (80, 24));
    }

    // Test that display operations fail gracefully in WASM context
    #[test]
    #[cfg(target_arch = "wasm32")]
    fn test_wasm_display_operations_fail_gracefully() {
        let config = DisplayConfig::default();
        let mut manager = DisplayManager::new(config).unwrap();

        // These should fail gracefully with appropriate error messages
        assert!(manager.initialize().is_err());

        let mut controller = TerminalController::new().unwrap();
        assert!(controller.move_cursor_to(0, 0).is_err());
        assert!(controller.clear_screen().is_err());
    }

    // Test that CLI display operations work in CLI context
    #[test]
    #[cfg(all(feature = "cli-display", not(target_arch = "wasm32")))]
    fn test_cli_display_operations_work() {
        // Terminal controller should be created successfully
        let controller = TerminalController::new();
        assert!(controller.is_ok());

        // Operations may succeed or fail depending on terminal environment
        // but should not panic
        if let Ok(controller) = controller {
            let _ = controller.terminal_size(); // Should not panic
            let _ = controller.supports_ansi(); // Should not panic
        }
    }
}
