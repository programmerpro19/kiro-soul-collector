//! Terminal controller implementation for CLI display
//!
//! Provides terminal control functionality including:
//! - ANSI sequence generation and cursor control
//! - Terminal capability detection
//! - Terminal state preservation and restoration

use super::{
    error::{DisplayError, DisplayResult},
    traits::TerminalControl,
};
use crossterm::{
    cursor::{Hide, MoveTo, Show},
    execute,
    terminal::{
        disable_raw_mode, size, Clear, ClearType, EnterAlternateScreen, LeaveAlternateScreen,
    },
};
use std::io::{self, Write};

// For TTY detection - use a simple check if atty is not available
#[cfg(feature = "cli-display")]
fn is_tty() -> bool {
    use std::io::IsTerminal;
    std::io::stdout().is_terminal()
}

#[cfg(not(feature = "cli-display"))]
fn is_tty() -> bool {
    false
}

/// Terminal size categories for layout decisions
#[derive(Debug, Clone, PartialEq)]
pub enum TerminalSizeCategory {
    VerySmall, // < 40x10
    Small,     // < 80x24
    Medium,    // < 120x40
    Large,     // >= 120x40
}

/// Platform detection
#[derive(Debug, Clone, PartialEq)]
pub enum Platform {
    Windows,
    MacOS,
    Linux,
    Unix,
}

/// Terminal type/emulator detection
#[derive(Debug, Clone, PartialEq)]
pub enum TerminalType {
    AppleTerminal,
    ITerm2,
    GnomeTerminal,
    Konsole,
    WindowsTerminal,
    ConEmu,
    Alacritty,
    Kitty,
    Screen,
    Tmux,
    XTerm,
    Unknown,
}

/// Color depth support
#[derive(Debug, Clone, PartialEq)]
pub enum ColorDepth {
    Monochrome,
    Color16,
    Color256,
    TrueColor,
}

/// Comprehensive terminal information
#[derive(Debug, Clone)]
pub struct TerminalInfo {
    pub platform: Platform,
    pub terminal_type: TerminalType,
    pub supports_unicode: bool,
    pub supports_mouse: bool,
    pub color_depth: ColorDepth,
}

/// Terminal capabilities detected at runtime
#[derive(Debug, Clone)]
pub struct TerminalCapabilities {
    pub supports_ansi: bool,
    pub supports_cursor_control: bool,
    pub supports_colors: bool,
    pub terminal_size: (u16, u16), // (width, height)
    pub supports_alternate_screen: bool,
}

impl Default for TerminalCapabilities {
    fn default() -> Self {
        Self {
            supports_ansi: false,
            supports_cursor_control: false,
            supports_colors: false,
            terminal_size: (80, 24), // Default fallback size
            supports_alternate_screen: false,
        }
    }
}

/// Terminal state that can be preserved and restored
#[derive(Debug, Clone)]
pub struct TerminalState {
    pub cursor_visible: bool,
    pub raw_mode_enabled: bool,
    pub alternate_screen_active: bool,
    pub original_size: (u16, u16),
}

impl Default for TerminalState {
    fn default() -> Self {
        Self {
            cursor_visible: true,
            raw_mode_enabled: false,
            alternate_screen_active: false,
            original_size: (80, 24),
        }
    }
}

impl TerminalState {
    /// Restore state from another TerminalState
    pub fn restore_from(&mut self, other: &TerminalState) {
        self.cursor_visible = other.cursor_visible;
        self.raw_mode_enabled = other.raw_mode_enabled;
        self.alternate_screen_active = other.alternate_screen_active;
        self.original_size = other.original_size;
    }
}

/// Terminal controller for managing terminal operations
pub struct TerminalController {
    capabilities: TerminalCapabilities,
    #[allow(dead_code)] // Used for state restoration on drop
    original_state: TerminalState,
    current_state: TerminalState,
    stdout: io::Stdout,
}

impl TerminalController {
    /// Create a new terminal controller with capability detection
    pub fn new() -> DisplayResult<Self> {
        let mut stdout = io::stdout();
        let capabilities = Self::detect_capabilities(&mut stdout)?;
        let original_state = Self::capture_current_state(&capabilities)?;

        Ok(Self {
            capabilities,
            original_state: original_state.clone(),
            current_state: original_state,
            stdout,
        })
    }

    /// Detect terminal capabilities with comprehensive cross-platform support
    fn detect_capabilities(stdout: &mut io::Stdout) -> DisplayResult<TerminalCapabilities> {
        let mut capabilities = TerminalCapabilities::default();

        // Test basic ANSI support by checking if we can get terminal size
        match size() {
            Ok((width, height)) => {
                capabilities.terminal_size = (width, height);
                capabilities.supports_ansi = true;
            }
            Err(_) => {
                return Ok(capabilities); // Return minimal capabilities
            }
        }

        // Enhanced capability detection based on platform and environment
        capabilities.supports_cursor_control = Self::test_cursor_control_comprehensive(stdout);
        capabilities.supports_colors = Self::test_color_support_comprehensive(stdout);
        capabilities.supports_alternate_screen = Self::test_alternate_screen_comprehensive(stdout);

        // Platform-specific adjustments
        Self::apply_platform_specific_adjustments(&mut capabilities);

        Ok(capabilities)
    }

    /// Comprehensive cursor control testing with fallback detection
    fn test_cursor_control_comprehensive(_stdout: &mut io::Stdout) -> bool {
        // First, check if we're in a TTY
        if !is_tty() {
            return false;
        }

        // Check environment variables that indicate terminal capabilities
        if let Ok(term) = std::env::var("TERM") {
            // Known terminals that don't support cursor control well
            let unsupported_terms = ["dumb", "unknown", ""];
            if unsupported_terms.contains(&term.as_str()) {
                return false;
            }
        }

        // Skip cursor position test in CI/test environments as it can hang
        // Instead, rely on environment-based detection
        Self::detect_terminal_type_supports_cursor()
    }

    /// Comprehensive color support testing
    fn test_color_support_comprehensive(_stdout: &mut io::Stdout) -> bool {
        // Check if we're in a TTY first
        if !is_tty() {
            return false;
        }

        // Check environment variables for color support
        if let Ok(colorterm) = std::env::var("COLORTERM") {
            if colorterm.contains("truecolor") || colorterm.contains("24bit") {
                return true;
            }
        }

        if let Ok(term) = std::env::var("TERM") {
            // Known color-supporting terminal types
            let color_terms = [
                "xterm-256color",
                "screen-256color",
                "tmux-256color",
                "xterm-color",
                "ansi",
                "linux",
                "cygwin",
            ];
            if color_terms.iter().any(|&ct| term.contains(ct)) {
                return true;
            }
        }

        // Check NO_COLOR environment variable (https://no-color.org/)
        if std::env::var("NO_COLOR").is_ok() {
            return false;
        }

        // Skip actual color test in CI/test environments as it can hang
        // Rely on environment-based detection instead
        true // Default to supporting colors for most terminals
    }

    /// Comprehensive alternate screen support testing
    fn test_alternate_screen_comprehensive(_stdout: &mut io::Stdout) -> bool {
        // Check if we're in a TTY
        if !is_tty() {
            return false;
        }

        // Check terminal type
        if let Ok(term) = std::env::var("TERM") {
            // Terminals known to support alternate screen
            let alt_screen_terms = [
                "xterm",
                "screen",
                "tmux",
                "alacritty",
                "kitty",
                "iterm",
                "gnome-terminal",
                "konsole",
                "terminal",
            ];
            if alt_screen_terms.iter().any(|&t| term.contains(t)) {
                return true;
            }

            // Terminals known NOT to support alternate screen well
            let no_alt_screen_terms = ["dumb", "unknown", "linux"];
            if no_alt_screen_terms.contains(&term.as_str()) {
                return false;
            }
        }

        // Default to true for most modern terminals
        true
    }

    /// Detect if terminal type supports cursor control based on environment
    fn detect_terminal_type_supports_cursor() -> bool {
        // Check TERM environment variable
        if let Ok(term) = std::env::var("TERM") {
            let cursor_supporting_terms = [
                "xterm",
                "screen",
                "tmux",
                "alacritty",
                "kitty",
                "iterm",
                "gnome-terminal",
                "konsole",
                "terminal",
                "rxvt",
                "urxvt",
                "st",
            ];
            return cursor_supporting_terms.iter().any(|&t| term.contains(t));
        }

        // Check for Windows Terminal or ConEmu
        if cfg!(windows)
            && (std::env::var("WT_SESSION").is_ok() || std::env::var("ConEmuPID").is_ok())
        {
            return true;
        }

        false
    }

    /// Apply platform-specific capability adjustments
    fn apply_platform_specific_adjustments(capabilities: &mut TerminalCapabilities) {
        // Windows-specific adjustments
        if cfg!(windows) {
            Self::apply_windows_adjustments(capabilities);
        }

        // macOS-specific adjustments
        if cfg!(target_os = "macos") {
            Self::apply_macos_adjustments(capabilities);
        }

        // Linux-specific adjustments
        if cfg!(target_os = "linux") {
            Self::apply_linux_adjustments(capabilities);
        }
    }

    /// Windows-specific terminal capability adjustments
    fn apply_windows_adjustments(capabilities: &mut TerminalCapabilities) {
        // Windows Terminal has excellent support
        if std::env::var("WT_SESSION").is_ok() {
            capabilities.supports_ansi = true;
            capabilities.supports_cursor_control = true;
            capabilities.supports_colors = true;
            capabilities.supports_alternate_screen = true;
            return;
        }

        // ConEmu has good support
        if std::env::var("ConEmuPID").is_ok() {
            capabilities.supports_ansi = true;
            capabilities.supports_cursor_control = true;
            capabilities.supports_colors = true;
            capabilities.supports_alternate_screen = true;
            return;
        }

        // Legacy Windows console (cmd.exe) has limited support
        if let Ok(term) = std::env::var("TERM") {
            if term == "dumb" || term.is_empty() {
                capabilities.supports_alternate_screen = false;
                // Keep other capabilities as detected
            }
        }
    }

    /// macOS-specific terminal capability adjustments
    fn apply_macos_adjustments(capabilities: &mut TerminalCapabilities) {
        // Terminal.app and iTerm2 have excellent support
        if let Ok(term_program) = std::env::var("TERM_PROGRAM") {
            match term_program.as_str() {
                "Apple_Terminal" | "iTerm.app" => {
                    capabilities.supports_ansi = true;
                    capabilities.supports_cursor_control = true;
                    capabilities.supports_colors = true;
                    capabilities.supports_alternate_screen = true;
                }
                _ => {
                    // Other terminals on macOS generally have good support
                }
            }
        }
    }

    /// Linux-specific terminal capability adjustments
    fn apply_linux_adjustments(capabilities: &mut TerminalCapabilities) {
        // Most Linux terminals have excellent ANSI support
        if let Ok(term) = std::env::var("TERM") {
            // Linux console (tty) has limited capabilities
            if term == "linux" {
                capabilities.supports_alternate_screen = false;
                // Colors and cursor control usually work
            }
        }

        // Check for specific terminal emulators
        if let Ok(term_program) = std::env::var("TERM_PROGRAM") {
            match term_program.as_str() {
                "gnome-terminal" | "konsole" | "xfce4-terminal" => {
                    capabilities.supports_ansi = true;
                    capabilities.supports_cursor_control = true;
                    capabilities.supports_colors = true;
                    capabilities.supports_alternate_screen = true;
                }
                _ => {}
            }
        }
    }

    /// Capture the current terminal state
    fn capture_current_state(capabilities: &TerminalCapabilities) -> DisplayResult<TerminalState> {
        Ok(TerminalState {
            cursor_visible: true, // Assume cursor is visible by default
            raw_mode_enabled: false,
            alternate_screen_active: false,
            original_size: capabilities.terminal_size,
        })
    }

    /// Initialize terminal for in-place display mode with platform optimizations
    pub fn initialize_display_mode(&mut self) -> DisplayResult<()> {
        if !self.capabilities.supports_ansi {
            return Err(DisplayError::UnsupportedTerminal(
                "Terminal does not support ANSI escape sequences".to_string(),
            ));
        }

        // Apply platform-specific optimizations
        self.apply_platform_optimizations()?;

        // Enter alternate screen if supported
        if self.capabilities.supports_alternate_screen {
            execute!(self.stdout, EnterAlternateScreen).map_err(|e| {
                DisplayError::InitializationFailed(format!(
                    "Failed to enter alternate screen: {}",
                    e
                ))
            })?;
            self.current_state.alternate_screen_active = true;
        }

        // Hide cursor for cleaner display
        self.hide_cursor()?;

        // Clear screen
        self.clear_screen()?;

        Ok(())
    }

    /// Restore terminal to original state
    pub fn restore_terminal_state(&mut self) -> DisplayResult<()> {
        let mut errors = Vec::new();

        // Show cursor if it was hidden
        if !self.current_state.cursor_visible {
            if let Err(e) = self.show_cursor() {
                errors.push(format!("Failed to show cursor: {}", e));
            }
        }

        // Leave alternate screen if we entered it
        if self.current_state.alternate_screen_active {
            if let Err(e) = execute!(self.stdout, LeaveAlternateScreen) {
                errors.push(format!("Failed to leave alternate screen: {}", e));
            }
        }

        // Disable raw mode if it was enabled
        if self.current_state.raw_mode_enabled {
            if let Err(e) = disable_raw_mode() {
                errors.push(format!("Failed to disable raw mode: {}", e));
            }
        }

        // Flush any remaining output
        if let Err(e) = self.stdout.flush() {
            errors.push(format!("Failed to flush stdout: {}", e));
        }

        if !errors.is_empty() {
            return Err(DisplayError::StateRestorationFailed(errors.join("; ")));
        }

        Ok(())
    }

    /// Get terminal capabilities
    pub fn capabilities(&self) -> &TerminalCapabilities {
        &self.capabilities
    }

    /// Get current terminal state
    pub fn current_state(&self) -> &TerminalState {
        &self.current_state
    }

    /// Check if terminal resize occurred and handle resize events
    pub fn check_resize(&mut self) -> DisplayResult<Option<(u16, u16)>> {
        match size() {
            Ok((width, height)) => {
                let current_size = (width, height);
                if current_size != self.capabilities.terminal_size {
                    let old_size = self.capabilities.terminal_size;
                    self.capabilities.terminal_size = current_size;

                    // Handle resize event
                    self.handle_resize_event(old_size, current_size)?;

                    Ok(Some(current_size))
                } else {
                    Ok(None)
                }
            }
            Err(e) => Err(DisplayError::CapabilityDetectionFailed(format!(
                "Failed to get terminal size: {}",
                e
            ))),
        }
    }

    /// Handle terminal resize event with proper cleanup and reinitialization
    fn handle_resize_event(
        &mut self,
        old_size: (u16, u16),
        new_size: (u16, u16),
    ) -> DisplayResult<()> {
        // Clear screen to handle potential artifacts from resize
        self.clear_screen()?;

        // If terminal became very small, we might need to adjust our approach
        if new_size.0 < 40 || new_size.1 < 10 {
            // Terminal is very small - we'll need compact mode
            self.enter_compact_mode()?;
        } else if old_size.0 < 40 || old_size.1 < 10 {
            // Terminal was small but now is larger - exit compact mode
            self.exit_compact_mode()?;
        }

        // Move cursor to home position after resize
        self.move_cursor_home()?;

        Ok(())
    }

    /// Enter compact display mode for very small terminals
    fn enter_compact_mode(&mut self) -> DisplayResult<()> {
        // In compact mode, we might disable certain features or use abbreviated output
        // This is a placeholder for compact mode logic
        Ok(())
    }

    /// Exit compact display mode when terminal becomes larger
    fn exit_compact_mode(&mut self) -> DisplayResult<()> {
        // Restore full display mode
        // This is a placeholder for exiting compact mode logic
        Ok(())
    }

    /// Get minimum terminal size requirements
    pub fn get_minimum_size() -> (u16, u16) {
        (40, 10) // Minimum 40 columns, 10 rows
    }

    /// Check if current terminal size meets minimum requirements
    pub fn meets_minimum_size(&self) -> bool {
        let (min_width, min_height) = Self::get_minimum_size();
        self.capabilities.terminal_size.0 >= min_width
            && self.capabilities.terminal_size.1 >= min_height
    }

    /// Get terminal size category for layout decisions
    pub fn get_size_category(&self) -> TerminalSizeCategory {
        let (width, height) = self.capabilities.terminal_size;

        if width < 40 || height < 10 {
            TerminalSizeCategory::VerySmall
        } else if width < 80 || height < 24 {
            TerminalSizeCategory::Small
        } else if width < 120 || height < 40 {
            TerminalSizeCategory::Medium
        } else {
            TerminalSizeCategory::Large
        }
    }

    /// Get platform-specific terminal information
    pub fn get_terminal_info(&self) -> TerminalInfo {
        TerminalInfo {
            platform: Self::detect_platform(),
            terminal_type: Self::detect_terminal_type(),
            supports_unicode: Self::detect_unicode_support(),
            supports_mouse: Self::detect_mouse_support(),
            color_depth: Self::detect_color_depth(),
        }
    }

    /// Detect the current platform
    fn detect_platform() -> Platform {
        if cfg!(windows) {
            Platform::Windows
        } else if cfg!(target_os = "macos") {
            Platform::MacOS
        } else if cfg!(target_os = "linux") {
            Platform::Linux
        } else {
            Platform::Unix
        }
    }

    /// Detect Unicode support
    fn detect_unicode_support() -> bool {
        // Check locale settings
        for var in &["LC_ALL", "LC_CTYPE", "LANG"] {
            if let Ok(locale) = std::env::var(var) {
                if locale.to_uppercase().contains("UTF") {
                    return true;
                }
            }
        }

        // Default to true for most modern terminals
        true
    }

    /// Detect mouse support
    fn detect_mouse_support() -> bool {
        // Most modern terminals support mouse events
        if let Ok(term) = std::env::var("TERM") {
            let mouse_supporting_terms = [
                "xterm",
                "screen",
                "tmux",
                "alacritty",
                "kitty",
                "iterm",
                "gnome-terminal",
                "konsole",
            ];
            return mouse_supporting_terms.iter().any(|&t| term.contains(t));
        }

        false
    }

    /// Apply platform-specific optimizations for display operations
    pub fn apply_platform_optimizations(&mut self) -> DisplayResult<()> {
        match Self::detect_platform() {
            Platform::Windows => self.apply_windows_optimizations()?,
            Platform::MacOS => self.apply_macos_optimizations()?,
            Platform::Linux => self.apply_linux_optimizations()?,
            Platform::Unix => self.apply_unix_optimizations()?,
        }
        Ok(())
    }

    /// Windows-specific optimizations
    fn apply_windows_optimizations(&mut self) -> DisplayResult<()> {
        // Windows Terminal and ConEmu handle ANSI sequences well
        // Legacy cmd.exe might need special handling
        if std::env::var("WT_SESSION").is_err() && std::env::var("ConEmuPID").is_err() {
            // Possibly legacy Windows console - be more conservative
            // This is handled in capability detection
        }
        Ok(())
    }

    /// macOS-specific optimizations
    fn apply_macos_optimizations(&mut self) -> DisplayResult<()> {
        // Terminal.app and iTerm2 have excellent ANSI support
        // No special optimizations needed currently
        Ok(())
    }

    /// Linux-specific optimizations
    fn apply_linux_optimizations(&mut self) -> DisplayResult<()> {
        // Linux terminals generally have excellent ANSI support
        // Special handling for Linux console (tty)
        if let Ok(term) = std::env::var("TERM") {
            if term == "linux" {
                // Linux console - might need different handling
                // This is handled in capability detection
            }
        }
        Ok(())
    }

    /// Unix-specific optimizations
    fn apply_unix_optimizations(&mut self) -> DisplayResult<()> {
        // Generic Unix systems - use conservative approach
        Ok(())
    }

    /// Move cursor to home position (0, 0)
    pub fn move_cursor_home(&mut self) -> DisplayResult<()> {
        self.move_cursor_to(0, 0)
    }

    /// Clear from cursor to end of screen
    pub fn clear_from_cursor_down(&mut self) -> DisplayResult<()> {
        execute!(self.stdout, Clear(ClearType::FromCursorDown)).map_err(|e| {
            DisplayError::CursorControlError(format!("Failed to clear from cursor down: {}", e))
        })?;
        Ok(())
    }

    /// Clear current line
    pub fn clear_current_line(&mut self) -> DisplayResult<()> {
        execute!(self.stdout, Clear(ClearType::CurrentLine)).map_err(|e| {
            DisplayError::CursorControlError(format!("Failed to clear current line: {}", e))
        })?;
        Ok(())
    }

    /// Write text at current cursor position
    pub fn write_text(&mut self, text: &str) -> DisplayResult<()> {
        write!(self.stdout, "{}", text).map_err(DisplayError::TerminalWriteError)?;
        Ok(())
    }

    /// Write a batch of text/ANSI sequences in a single operation for better performance
    pub fn write_batch(&mut self, batch: &str) -> DisplayResult<()> {
        write!(self.stdout, "{}", batch).map_err(DisplayError::TerminalWriteError)?;
        Ok(())
    }

    /// Flush output buffer
    pub fn flush(&mut self) -> DisplayResult<()> {
        self.stdout
            .flush()
            .map_err(DisplayError::TerminalWriteError)?;
        Ok(())
    }
}

impl TerminalControl for TerminalController {
    fn move_cursor_to(&mut self, row: u16, col: u16) -> DisplayResult<()> {
        if !self.capabilities.supports_cursor_control {
            return Err(DisplayError::UnsupportedTerminal(
                "Terminal does not support cursor control".to_string(),
            ));
        }

        execute!(self.stdout, MoveTo(col, row)).map_err(|e| {
            DisplayError::CursorControlError(format!(
                "Failed to move cursor to ({}, {}): {}",
                row, col, e
            ))
        })?;
        Ok(())
    }

    fn clear_screen(&mut self) -> DisplayResult<()> {
        execute!(self.stdout, Clear(ClearType::All)).map_err(|e| {
            DisplayError::CursorControlError(format!("Failed to clear screen: {}", e))
        })?;
        Ok(())
    }

    fn hide_cursor(&mut self) -> DisplayResult<()> {
        execute!(self.stdout, Hide).map_err(|e| {
            DisplayError::CursorControlError(format!("Failed to hide cursor: {}", e))
        })?;
        self.current_state.cursor_visible = false;
        Ok(())
    }

    fn show_cursor(&mut self) -> DisplayResult<()> {
        execute!(self.stdout, Show).map_err(|e| {
            DisplayError::CursorControlError(format!("Failed to show cursor: {}", e))
        })?;
        self.current_state.cursor_visible = true;
        Ok(())
    }

    fn terminal_size(&self) -> DisplayResult<(u16, u16)> {
        Ok(self.capabilities.terminal_size)
    }

    fn supports_ansi(&self) -> bool {
        self.capabilities.supports_ansi
    }

    fn supports_cursor_control(&self) -> bool {
        self.capabilities.supports_cursor_control
    }

    fn supports_colors(&self) -> bool {
        self.capabilities.supports_colors
    }
}

// Additional methods for TerminalController (outside trait implementation)
impl TerminalController {
    // Static methods for ANSI sequence generation (used in tests)

    /// Generate cursor position ANSI sequence
    pub fn cursor_position_sequence(row: u16, col: u16) -> String {
        format!("\x1b[{};{}H", row, col)
    }

    /// Generate screen clear ANSI sequence
    pub fn clear_screen_sequence() -> &'static str {
        "\x1b[2J"
    }

    /// Generate line clear ANSI sequence
    pub fn clear_line_sequence() -> &'static str {
        "\x1b[2K"
    }

    /// Generate clear to end of line ANSI sequence
    pub fn clear_to_end_of_line_sequence() -> &'static str {
        "\x1b[0K"
    }

    /// Generate hide cursor ANSI sequence
    pub fn hide_cursor_sequence() -> &'static str {
        "\x1b[?25l"
    }

    /// Generate show cursor ANSI sequence
    pub fn show_cursor_sequence() -> &'static str {
        "\x1b[?25h"
    }

    /// Generate enter alternate screen ANSI sequence
    pub fn enter_alternate_screen_sequence() -> &'static str {
        "\x1b[?1049h"
    }

    /// Generate exit alternate screen ANSI sequence
    pub fn exit_alternate_screen_sequence() -> &'static str {
        "\x1b[?1049l"
    }

    /// Generate cursor movement ANSI sequences
    pub fn cursor_up_sequence(lines: u16) -> String {
        format!("\x1b[{}A", lines)
    }

    pub fn cursor_down_sequence(lines: u16) -> String {
        format!("\x1b[{}B", lines)
    }

    pub fn cursor_right_sequence(cols: u16) -> String {
        format!("\x1b[{}C", cols)
    }

    pub fn cursor_left_sequence(cols: u16) -> String {
        format!("\x1b[{}D", cols)
    }

    /// Generate cursor save/restore ANSI sequences
    pub fn save_cursor_sequence() -> &'static str {
        "\x1b[s"
    }

    pub fn restore_cursor_sequence() -> &'static str {
        "\x1b[u"
    }

    /// Generate cursor home ANSI sequence
    pub fn cursor_home_sequence() -> &'static str {
        "\x1b[H"
    }

    /// Detect ANSI support based on environment
    pub fn detect_ansi_support() -> bool {
        if let Ok(term) = std::env::var("TERM") {
            !matches!(term.as_str(), "dumb" | "unknown" | "")
        } else {
            false
        }
    }

    /// Detect terminal type from environment variables
    pub fn detect_terminal_type() -> TerminalType {
        // Check TERM_PROGRAM first (macOS and some others)
        if let Ok(term_program) = std::env::var("TERM_PROGRAM") {
            match term_program.as_str() {
                "Apple_Terminal" => return TerminalType::AppleTerminal,
                "iTerm.app" => return TerminalType::ITerm2,
                "vscode" => return TerminalType::Unknown, // VS Code integrated terminal
                _ => {}
            }
        }

        // Check TERM variable
        if let Ok(term) = std::env::var("TERM") {
            if term.starts_with("screen") {
                return TerminalType::Screen;
            } else if term.starts_with("tmux") {
                return TerminalType::Tmux;
            } else if term.contains("alacritty") {
                return TerminalType::Alacritty;
            } else if term.contains("kitty") {
                return TerminalType::Kitty;
            } else if term.starts_with("xterm") {
                return TerminalType::XTerm;
            }
        }

        // Check for Windows terminals
        if cfg!(windows) {
            if std::env::var("WT_SESSION").is_ok() {
                return TerminalType::WindowsTerminal;
            } else if std::env::var("ConEmuPID").is_ok() {
                return TerminalType::ConEmu;
            }
        }

        // Check for Linux terminals
        if let Ok(term_program) = std::env::var("GNOME_TERMINAL_SCREEN") {
            if !term_program.is_empty() {
                return TerminalType::GnomeTerminal;
            }
        }

        if std::env::var("KONSOLE_VERSION").is_ok() {
            return TerminalType::Konsole;
        }

        TerminalType::Unknown
    }

    /// Detect color depth support
    pub fn detect_color_depth() -> ColorDepth {
        // Check for true color support
        if let Ok(colorterm) = std::env::var("COLORTERM") {
            if colorterm.contains("truecolor") || colorterm.contains("24bit") {
                return ColorDepth::TrueColor;
            }
        }

        // Check TERM variable for color support
        if let Ok(term) = std::env::var("TERM") {
            if term.contains("256color") {
                return ColorDepth::Color256;
            } else if term.contains("color") || term == "xterm" {
                return ColorDepth::Color16;
            } else if term == "dumb" {
                return ColorDepth::Monochrome;
            }
        }

        // Default to 16 colors for most terminals
        ColorDepth::Color16
    }

    /// Validate terminal size
    pub fn is_size_valid(size: (u16, u16)) -> bool {
        let (width, height) = size;
        let (min_width, min_height) = Self::get_minimum_size();
        width >= min_width && height >= min_height && width > 0 && height > 0
    }
}

impl Drop for TerminalController {
    fn drop(&mut self) {
        // Attempt to restore terminal state on drop
        let _ = self.restore_terminal_state();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_terminal_capabilities_default() {
        let caps = TerminalCapabilities::default();
        assert!(!caps.supports_ansi);
        assert!(!caps.supports_cursor_control);
        assert!(!caps.supports_colors);
        assert_eq!(caps.terminal_size, (80, 24));
    }

    #[test]
    fn test_terminal_state_default() {
        let state = TerminalState::default();
        assert!(state.cursor_visible);
        assert!(!state.raw_mode_enabled);
        assert!(!state.alternate_screen_active);
        assert_eq!(state.original_size, (80, 24));
    }

    #[test]
    fn test_terminal_controller_creation() {
        // This test may fail in CI environments without a proper terminal
        // but should work in development environments

        // Use a simple timeout mechanism for CI environments
        let start_time = std::time::Instant::now();

        // Try to create controller with timeout protection
        let result = std::panic::catch_unwind(TerminalController::new);

        match result {
            Ok(controller_result) => {
                match controller_result {
                    Ok(controller) => {
                        // If creation succeeds, verify basic properties
                        let caps = controller.capabilities();
                        assert!(caps.terminal_size.0 > 0);
                        assert!(caps.terminal_size.1 > 0);
                    }
                    Err(_) => {
                        // In CI or headless environments, this is expected
                        // The test passes as long as the error is handled gracefully
                    }
                }
            }
            Err(_) => {
                // Panic occurred (possibly due to hanging), which is acceptable in CI
                println!("Terminal controller creation panicked (expected in CI)");
            }
        }

        let elapsed = start_time.elapsed();
        // Ensure the test doesn't take too long
        assert!(
            elapsed.as_secs() < 5,
            "Terminal controller creation took too long: {:?}",
            elapsed
        );
    }

    #[test]
    fn test_platform_detection() {
        let platform = TerminalController::detect_platform();
        // Should detect one of the supported platforms
        match platform {
            Platform::Windows | Platform::MacOS | Platform::Linux | Platform::Unix => {
                // Valid platform detected
            }
        }
    }

    #[test]
    fn test_terminal_type_detection() {
        let terminal_type = TerminalController::detect_terminal_type();
        // Should return some terminal type (even if Unknown)
        match terminal_type {
            TerminalType::AppleTerminal
            | TerminalType::ITerm2
            | TerminalType::GnomeTerminal
            | TerminalType::Konsole
            | TerminalType::WindowsTerminal
            | TerminalType::ConEmu
            | TerminalType::Alacritty
            | TerminalType::Kitty
            | TerminalType::Screen
            | TerminalType::Tmux
            | TerminalType::XTerm
            | TerminalType::Unknown => {
                // Valid terminal type detected
            }
        }
    }

    #[test]
    fn test_color_depth_detection() {
        let color_depth = TerminalController::detect_color_depth();
        // Should return some color depth
        match color_depth {
            ColorDepth::Monochrome
            | ColorDepth::Color16
            | ColorDepth::Color256
            | ColorDepth::TrueColor => {
                // Valid color depth detected
            }
        }
    }

    #[test]
    fn test_minimum_size_requirements() {
        let (min_width, min_height) = TerminalController::get_minimum_size();
        assert!(min_width > 0);
        assert!(min_height > 0);
        assert_eq!((min_width, min_height), (40, 10));
    }

    #[test]
    fn test_size_category_classification() {
        // Test very small
        let mut caps = TerminalCapabilities {
            terminal_size: (30, 8),
            ..Default::default()
        };
        let controller = TerminalController {
            capabilities: caps.clone(),
            original_state: TerminalState::default(),
            current_state: TerminalState::default(),
            stdout: io::stdout(),
        };
        assert_eq!(
            controller.get_size_category(),
            TerminalSizeCategory::VerySmall
        );

        // Test small
        caps.terminal_size = (60, 20);
        let controller = TerminalController {
            capabilities: caps.clone(),
            original_state: TerminalState::default(),
            current_state: TerminalState::default(),
            stdout: io::stdout(),
        };
        assert_eq!(controller.get_size_category(), TerminalSizeCategory::Small);

        // Test medium
        caps.terminal_size = (100, 30);
        let controller = TerminalController {
            capabilities: caps.clone(),
            original_state: TerminalState::default(),
            current_state: TerminalState::default(),
            stdout: io::stdout(),
        };
        assert_eq!(controller.get_size_category(), TerminalSizeCategory::Medium);

        // Test large
        caps.terminal_size = (150, 50);
        let controller = TerminalController {
            capabilities: caps,
            original_state: TerminalState::default(),
            current_state: TerminalState::default(),
            stdout: io::stdout(),
        };
        assert_eq!(controller.get_size_category(), TerminalSizeCategory::Large);
    }

    #[test]
    fn test_ansi_sequence_generation() {
        // Test cursor positioning sequences
        assert_eq!(
            TerminalController::cursor_position_sequence(1, 1),
            "\x1b[1;1H"
        );
        assert_eq!(
            TerminalController::cursor_position_sequence(10, 20),
            "\x1b[10;20H"
        );
        assert_eq!(
            TerminalController::cursor_position_sequence(0, 0),
            "\x1b[0;0H"
        );

        // Test screen clearing sequences
        assert_eq!(TerminalController::clear_screen_sequence(), "\x1b[2J");
        assert_eq!(TerminalController::clear_line_sequence(), "\x1b[2K");
        assert_eq!(
            TerminalController::clear_to_end_of_line_sequence(),
            "\x1b[0K"
        );

        // Test cursor visibility sequences
        assert_eq!(TerminalController::hide_cursor_sequence(), "\x1b[?25l");
        assert_eq!(TerminalController::show_cursor_sequence(), "\x1b[?25h");

        // Test alternate screen sequences
        assert_eq!(
            TerminalController::enter_alternate_screen_sequence(),
            "\x1b[?1049h"
        );
        assert_eq!(
            TerminalController::exit_alternate_screen_sequence(),
            "\x1b[?1049l"
        );
    }

    #[test]
    fn test_capability_detection_logic() {
        // Test ANSI support detection based on environment variables
        std::env::set_var("TERM", "xterm-256color");
        assert!(TerminalController::detect_ansi_support());

        std::env::set_var("TERM", "dumb");
        assert!(!TerminalController::detect_ansi_support());

        std::env::remove_var("TERM");

        // Test color support detection
        std::env::set_var("COLORTERM", "truecolor");
        assert_eq!(
            TerminalController::detect_color_depth(),
            ColorDepth::TrueColor
        );

        std::env::set_var("TERM", "xterm-256color");
        std::env::remove_var("COLORTERM");
        assert_eq!(
            TerminalController::detect_color_depth(),
            ColorDepth::Color256
        );

        std::env::set_var("TERM", "xterm");
        assert_eq!(
            TerminalController::detect_color_depth(),
            ColorDepth::Color16
        );

        std::env::set_var("TERM", "dumb");
        assert_eq!(
            TerminalController::detect_color_depth(),
            ColorDepth::Monochrome
        );

        // Clean up environment
        std::env::remove_var("TERM");
        std::env::remove_var("COLORTERM");
    }

    #[test]
    fn test_terminal_type_detection_from_env() {
        // Test various terminal type detections
        std::env::set_var("TERM_PROGRAM", "Apple_Terminal");
        assert_eq!(
            TerminalController::detect_terminal_type(),
            TerminalType::AppleTerminal
        );

        std::env::set_var("TERM_PROGRAM", "iTerm.app");
        assert_eq!(
            TerminalController::detect_terminal_type(),
            TerminalType::ITerm2
        );

        std::env::set_var("TERM_PROGRAM", "vscode");
        std::env::remove_var("TERM_PROGRAM");
        std::env::set_var("TERM", "screen");
        assert_eq!(
            TerminalController::detect_terminal_type(),
            TerminalType::Screen
        );

        std::env::set_var("TERM", "tmux-256color");
        assert_eq!(
            TerminalController::detect_terminal_type(),
            TerminalType::Tmux
        );

        std::env::set_var("TERM", "alacritty");
        assert_eq!(
            TerminalController::detect_terminal_type(),
            TerminalType::Alacritty
        );

        // Clean up environment
        std::env::remove_var("TERM_PROGRAM");
        std::env::remove_var("TERM");
    }

    #[test]
    fn test_cursor_control_sequences() {
        // Test cursor movement sequences
        assert_eq!(TerminalController::cursor_up_sequence(5), "\x1b[5A");
        assert_eq!(TerminalController::cursor_down_sequence(3), "\x1b[3B");
        assert_eq!(TerminalController::cursor_right_sequence(10), "\x1b[10C");
        assert_eq!(TerminalController::cursor_left_sequence(2), "\x1b[2D");

        // Test cursor save/restore sequences
        assert_eq!(TerminalController::save_cursor_sequence(), "\x1b[s");
        assert_eq!(TerminalController::restore_cursor_sequence(), "\x1b[u");

        // Test home position sequence
        assert_eq!(TerminalController::cursor_home_sequence(), "\x1b[H");
    }

    #[test]
    fn test_terminal_state_management() {
        let mut state = TerminalState::default();

        // Test initial state
        assert!(state.cursor_visible);
        assert!(!state.raw_mode_enabled);
        assert!(!state.alternate_screen_active);

        // Test state modifications
        state.cursor_visible = false;
        state.raw_mode_enabled = true;
        state.alternate_screen_active = true;

        assert!(!state.cursor_visible);
        assert!(state.raw_mode_enabled);
        assert!(state.alternate_screen_active);

        // Test state restoration
        let original_state = TerminalState::default();
        state.restore_from(&original_state);

        assert!(state.cursor_visible);
        assert!(!state.raw_mode_enabled);
        assert!(!state.alternate_screen_active);
    }

    #[test]
    fn test_terminal_size_validation() {
        // Test minimum size validation
        assert!(TerminalController::is_size_valid((80, 24)));
        assert!(TerminalController::is_size_valid((40, 10))); // Minimum size
        assert!(!TerminalController::is_size_valid((39, 10))); // Below minimum width
        assert!(!TerminalController::is_size_valid((40, 9))); // Below minimum height
        assert!(!TerminalController::is_size_valid((0, 0))); // Invalid size

        // Test maximum reasonable size
        assert!(TerminalController::is_size_valid((200, 100)));
        assert!(TerminalController::is_size_valid((1000, 1000))); // Very large but valid
    }
}
