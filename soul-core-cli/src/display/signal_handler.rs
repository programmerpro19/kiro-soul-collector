//! Signal handling for graceful terminal cleanup
//!
//! Provides signal handling functionality for:
//! - SIGINT (Ctrl+C) handling
//! - SIGTERM handling
//! - Terminal state restoration on exit
//! - Cleanup functions for unexpected termination

use super::{
    error::{DisplayError, DisplayResult},
    terminal_controller::TerminalController,
};
#[cfg(not(windows))]
use signal_hook::{consts::SIGINT, consts::SIGTERM, iterator::Signals};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use std::thread;

/// Signal handler for managing graceful cleanup
pub struct SignalHandler {
    /// Flag to indicate if shutdown has been requested
    shutdown_requested: Arc<AtomicBool>,
    /// Thread handle for signal monitoring
    signal_thread: Option<thread::JoinHandle<()>>,
    /// Terminal controller for cleanup operations
    terminal_controller: Arc<Mutex<Option<TerminalController>>>,
}

impl SignalHandler {
    /// Create a new signal handler
    pub fn new() -> DisplayResult<Self> {
        let shutdown_requested = Arc::new(AtomicBool::new(false));
        let terminal_controller = Arc::new(Mutex::new(None));

        Ok(Self {
            shutdown_requested,
            signal_thread: None,
            terminal_controller,
        })
    }

    /// Start signal monitoring with terminal controller
    #[cfg(not(windows))]
    pub fn start_monitoring(
        &mut self,
        terminal_controller: TerminalController,
    ) -> DisplayResult<()> {
        // Store the terminal controller for cleanup
        {
            let mut controller_guard = self.terminal_controller.lock().map_err(|e| {
                DisplayError::SignalHandlingError(format!(
                    "Failed to lock terminal controller: {}",
                    e
                ))
            })?;
            *controller_guard = Some(terminal_controller);
        }

        // Set up signal handling
        let mut signals = Signals::new([SIGINT, SIGTERM]).map_err(|e| {
            DisplayError::SignalHandlingError(format!("Failed to register signal handlers: {}", e))
        })?;

        let shutdown_flag = Arc::clone(&self.shutdown_requested);
        let terminal_controller_ref = Arc::clone(&self.terminal_controller);

        // Spawn signal monitoring thread
        let signal_thread = thread::spawn(move || {
            for signal in signals.forever() {
                match signal {
                    SIGINT => {
                        eprintln!("\nReceived SIGINT (Ctrl+C), cleaning up...");
                        Self::perform_cleanup(&terminal_controller_ref);
                        shutdown_flag.store(true, Ordering::SeqCst);
                        break;
                    }
                    SIGTERM => {
                        eprintln!("\nReceived SIGTERM, cleaning up...");
                        Self::perform_cleanup(&terminal_controller_ref);
                        shutdown_flag.store(true, Ordering::SeqCst);
                        break;
                    }
                    _ => {
                        eprintln!("Received unexpected signal: {}", signal);
                    }
                }
            }
        });

        self.signal_thread = Some(signal_thread);
        Ok(())
    }

    /// Start signal monitoring with terminal controller (Windows fallback)
    #[cfg(windows)]
    pub fn start_monitoring(
        &mut self,
        terminal_controller: TerminalController,
    ) -> DisplayResult<()> {
        // On Windows, use SimpleSignalHandler approach with ctrlc
        let mut controller_guard = self.terminal_controller.lock().map_err(|e| {
            DisplayError::SignalHandlingError(format!(
                "Failed to lock terminal controller: {}",
                e
            ))
        })?;
        *controller_guard = Some(terminal_controller);

        let shutdown_flag = Arc::clone(&self.shutdown_requested);
        let terminal_controller_ref = Arc::clone(&self.terminal_controller);

        ctrlc::set_handler(move || {
            eprintln!("\nReceived Ctrl+C, cleaning up...");
            Self::perform_cleanup(&terminal_controller_ref);
            shutdown_flag.store(true, Ordering::SeqCst);
        })
        .map_err(|e| {
            DisplayError::SignalHandlingError(format!("Failed to set Ctrl+C handler: {}", e))
        })?;

        Ok(())
    }

    /// Check if shutdown has been requested
    pub fn should_shutdown(&self) -> bool {
        self.shutdown_requested.load(Ordering::SeqCst)
    }

    /// Perform cleanup operations
    fn perform_cleanup(terminal_controller: &Arc<Mutex<Option<TerminalController>>>) {
        if let Ok(mut controller_guard) = terminal_controller.lock() {
            if let Some(ref mut controller) = *controller_guard {
                if let Err(e) = controller.restore_terminal_state() {
                    eprintln!(
                        "Warning: Failed to restore terminal state during cleanup: {}",
                        e
                    );
                } else {
                    eprintln!("Terminal state restored successfully.");
                }
            }
        } else {
            eprintln!("Warning: Could not acquire lock on terminal controller for cleanup.");
        }
    }

    /// Stop signal monitoring and perform cleanup
    pub fn stop_monitoring(&mut self) -> DisplayResult<()> {
        // Set shutdown flag
        self.shutdown_requested.store(true, Ordering::SeqCst);

        // Perform cleanup
        Self::perform_cleanup(&self.terminal_controller);

        // Wait for signal thread to finish
        if let Some(handle) = self.signal_thread.take() {
            handle.join().map_err(|e| {
                DisplayError::SignalHandlingError(format!("Failed to join signal thread: {:?}", e))
            })?;
        }

        Ok(())
    }

    /// Force cleanup without waiting for signal thread
    pub fn force_cleanup(&self) {
        Self::perform_cleanup(&self.terminal_controller);
    }
}

impl Drop for SignalHandler {
    fn drop(&mut self) {
        // Ensure cleanup happens even if stop_monitoring wasn't called
        self.force_cleanup();

        // Try to stop monitoring gracefully, but don't panic if it fails
        let _ = self.stop_monitoring();
    }
}

/// Simple signal handler using ctrlc crate as fallback
pub struct SimpleSignalHandler {
    shutdown_requested: Arc<AtomicBool>,
    terminal_controller: Arc<Mutex<Option<TerminalController>>>,
}

impl Default for SimpleSignalHandler {
    fn default() -> Self {
        Self::new()
    }
}

impl SimpleSignalHandler {
    /// Create a new simple signal handler
    pub fn new() -> Self {
        Self {
            shutdown_requested: Arc::new(AtomicBool::new(false)),
            terminal_controller: Arc::new(Mutex::new(None)),
        }
    }

    /// Start monitoring with ctrlc
    pub fn start_monitoring(
        &mut self,
        terminal_controller: TerminalController,
    ) -> DisplayResult<()> {
        // Store the terminal controller
        {
            let mut controller_guard = self.terminal_controller.lock().map_err(|e| {
                DisplayError::SignalHandlingError(format!(
                    "Failed to lock terminal controller: {}",
                    e
                ))
            })?;
            *controller_guard = Some(terminal_controller);
        }

        let shutdown_flag = Arc::clone(&self.shutdown_requested);
        let terminal_controller_ref = Arc::clone(&self.terminal_controller);

        ctrlc::set_handler(move || {
            eprintln!("\nReceived Ctrl+C, cleaning up...");

            if let Ok(mut controller_guard) = terminal_controller_ref.lock() {
                if let Some(ref mut controller) = *controller_guard {
                    if let Err(e) = controller.restore_terminal_state() {
                        eprintln!("Warning: Failed to restore terminal state: {}", e);
                    } else {
                        eprintln!("Terminal state restored successfully.");
                    }
                }
            }

            shutdown_flag.store(true, Ordering::SeqCst);
            std::process::exit(0);
        })
        .map_err(|e| {
            DisplayError::SignalHandlingError(format!("Failed to set Ctrl+C handler: {}", e))
        })?;

        Ok(())
    }

    /// Check if shutdown has been requested
    pub fn should_shutdown(&self) -> bool {
        self.shutdown_requested.load(Ordering::SeqCst)
    }
}

/// Utility function to install panic hook for terminal cleanup
pub fn install_panic_hook() {
    let original_hook = std::panic::take_hook();

    std::panic::set_hook(Box::new(move |panic_info| {
        // Try to restore terminal state on panic
        let _ = crossterm::terminal::disable_raw_mode();
        let _ = crossterm::execute!(
            std::io::stdout(),
            crossterm::terminal::LeaveAlternateScreen,
            crossterm::cursor::Show
        );

        // Call the original panic hook
        original_hook(panic_info);
    }));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_signal_handler_creation() {
        let handler = SignalHandler::new();
        assert!(handler.is_ok());

        let handler = handler.unwrap();
        assert!(!handler.should_shutdown());
    }

    #[test]
    fn test_simple_signal_handler_creation() {
        let handler = SimpleSignalHandler::new();
        assert!(!handler.should_shutdown());
    }

    #[test]
    fn test_shutdown_flag() {
        let handler = SignalHandler::new().unwrap();
        assert!(!handler.should_shutdown());

        // Simulate shutdown request
        handler.shutdown_requested.store(true, Ordering::SeqCst);
        assert!(handler.should_shutdown());
    }
}
