# Design Document

## Overview

The in-place display feature transforms the Soul Collector CLI from a scrolling log-style output to a dynamic dashboard that updates metrics in the same terminal position. This design leverages ANSI escape sequences for cursor control and implements efficient screen management to provide a smooth, flicker-free monitoring experience similar to established system tools like `top` and `htop`.

## Architecture

### Display Mode Architecture

The system will implement a pluggable display architecture where different rendering strategies can be selected at runtime:

```
CLI Application
├── Display Manager
│   ├── In-Place Renderer
│   │   ├── Terminal Capability Detection
│   │   ├── ANSI Cursor Control
│   │   └── Screen Buffer Management
│   ├── Scrolling Renderer (existing)
│   └── Display Mode Selection
├── Metrics Collection (existing)
└── Terminal State Management
```

### Terminal Control Layer

A new terminal control abstraction will handle low-level terminal operations:

- **Cursor Management**: Position control and visibility
- **Screen Clearing**: Selective and full screen clearing
- **Terminal Detection**: Capability detection and fallback handling
- **Signal Handling**: Cleanup on interruption

## Components and Interfaces

### 1. Display Manager

**Purpose**: Coordinates between metrics collection and display rendering

```rust
pub struct DisplayManager {
    renderer: Box<dyn DisplayRenderer>,
    terminal_controller: TerminalController,
    display_config: DisplayConfig,
}

pub trait DisplayRenderer {
    fn render(&mut self, metrics: &SystemMetrics) -> Result<(), DisplayError>;
    fn initialize(&mut self) -> Result<(), DisplayError>;
    fn cleanup(&mut self) -> Result<(), DisplayError>;
}
```

### 2. In-Place Renderer

**Purpose**: Implements the core in-place display logic

```rust
pub struct InPlaceRenderer {
    screen_buffer: ScreenBuffer,
    last_content: Option<String>,
    terminal: TerminalController,
}

impl InPlaceRenderer {
    fn update_display(&mut self, content: &str) -> Result<(), DisplayError>;
    fn clear_and_position(&mut self) -> Result<(), DisplayError>;
    fn calculate_diff(&self, new_content: &str) -> Vec<DisplayDiff>;
}
```

### 3. Terminal Controller

**Purpose**: Abstracts terminal-specific operations

```rust
pub struct TerminalController {
    capabilities: TerminalCapabilities,
    original_state: TerminalState,
}

impl TerminalController {
    fn move_cursor_to(&mut self, row: u16, col: u16) -> Result<(), TerminalError>;
    fn clear_screen(&mut self) -> Result<(), TerminalError>;
    fn hide_cursor(&mut self) -> Result<(), TerminalError>;
    fn show_cursor(&mut self) -> Result<(), TerminalError>;
    fn detect_capabilities() -> TerminalCapabilities;
}
```

### 4. Screen Buffer Management

**Purpose**: Manages display content and optimizes updates

```rust
pub struct ScreenBuffer {
    lines: Vec<String>,
    width: u16,
    height: u16,
}

impl ScreenBuffer {
    fn update_line(&mut self, line_num: usize, content: &str);
    fn get_changed_lines(&self, other: &ScreenBuffer) -> Vec<(usize, &str)>;
    fn resize(&mut self, width: u16, height: u16);
}
```

## Data Models

### Display Configuration

```rust
#[derive(Debug, Clone)]
pub struct DisplayConfig {
    pub mode: DisplayMode,
    pub refresh_rate: Duration,
    pub enable_colors: bool,
    pub fallback_on_error: bool,
}

#[derive(Debug, Clone, PartialEq)]
pub enum DisplayMode {
    InPlace,
    Scrolling,
    Auto, // Detect best mode based on terminal capabilities
}
```

### Terminal Capabilities

```rust
#[derive(Debug, Clone)]
pub struct TerminalCapabilities {
    pub supports_ansi: bool,
    pub supports_cursor_control: bool,
    pub supports_colors: bool,
    pub terminal_size: (u16, u16), // (width, height)
}
```

### Display State

```rust
#[derive(Debug)]
pub struct DisplayState {
    pub current_mode: DisplayMode,
    pub is_initialized: bool,
    pub last_update: Instant,
    pub update_count: u64,
}
```

## Error Handling

### Error Types

```rust
#[derive(Debug, thiserror::Error)]
pub enum DisplayError {
    #[error("Terminal does not support required capabilities: {0}")]
    UnsupportedTerminal(String),

    #[error("Failed to write to terminal: {0}")]
    TerminalWriteError(#[from] std::io::Error),

    #[error("Display buffer overflow: content too large for terminal")]
    BufferOverflow,

    #[error("Terminal resize detected, reinitializing display")]
    TerminalResized,
}
```

### Fallback Strategy

1. **Capability Detection Failure**: Fall back to scrolling mode with warning
2. **ANSI Sequence Failure**: Disable cursor control, use basic clearing
3. **Terminal Too Small**: Truncate content or switch to compact mode
4. **Write Errors**: Retry once, then fall back to scrolling mode

## Testing Strategy

### Unit Tests

1. **Terminal Controller Tests**

   - ANSI sequence generation
   - Capability detection logic
   - State management

2. **Screen Buffer Tests**

   - Content diffing algorithms
   - Buffer resize handling
   - Line update optimization

3. **Display Renderer Tests**
   - Mode switching logic
   - Error handling and fallbacks
   - Content formatting

### Integration Tests

1. **End-to-End Display Tests**

   - Full monitoring cycle with in-place updates
   - Terminal resize handling
   - Signal interruption and cleanup

2. **Cross-Platform Tests**
   - Different terminal emulators (Terminal.app, iTerm2, etc.)
   - Various terminal sizes and capabilities
   - Color support variations

### Performance Tests

1. **Update Performance**

   - Measure display update latency (target: <50ms)
   - Memory usage during long monitoring sessions
   - CPU impact of display updates

2. **Stress Tests**
   - Rapid metric changes
   - Large terminal sizes
   - Extended monitoring periods

## WASM Compatibility Strategy

### Conditional Compilation

All terminal-specific code will be conditionally compiled to ensure WASM compatibility:

```rust
#[cfg(feature = "cli-display")]
pub mod display {
    pub mod terminal_controller;
    pub mod in_place_renderer;
    // Terminal-specific modules
}

#[cfg(not(target_arch = "wasm32"))]
use display::*;

// WASM-safe fallback implementations
#[cfg(target_arch = "wasm32")]
pub struct DisplayManager {
    // Minimal stub implementation for WASM
}
```

### Interface Preservation

- All existing WASM export functions remain unchanged
- Metrics collection logic stays independent of display code
- Web UI data structures and serialization unaffected

## Implementation Phases

### Phase 1: WASM Compatibility Setup

- Add conditional compilation flags for terminal dependencies
- Ensure existing WASM builds continue to work
- Create feature flags for CLI-specific functionality

### Phase 2: Core Terminal Control

- Implement `TerminalController` with basic ANSI support (CLI-only)
- Add capability detection
- Create signal handling for cleanup

### Phase 3: In-Place Renderer

- Implement `InPlaceRenderer` with basic screen clearing
- Add content diffing for optimized updates
- Integrate with existing metrics display

### Phase 4: Display Manager Integration

- Create `DisplayManager` abstraction
- Add command-line flags for mode selection
- Implement fallback mechanisms

### Phase 5: Optimization and Polish

- Add double-buffering for flicker reduction
- Optimize update performance
- Add comprehensive error handling

## Dependencies

### New Rust Crates

```toml
[dependencies]
# Terminal control and ANSI sequences (CLI-only)
crossterm = { version = "0.27", optional = true }  # Cross-platform terminal manipulation
termion = { version = "2.0", optional = true }     # Alternative terminal control (Unix-only)

# Signal handling (CLI-only)
signal-hook = { version = "0.3", optional = true } # Async signal handling
ctrlc = { version = "3.4", optional = true }       # Simple Ctrl+C handling

# Performance monitoring
instant = "0.1"     # High-resolution timing

[features]
default = ["cli-display"]
cli-display = ["crossterm", "signal-hook", "ctrlc"]
wasm = []
```

### Existing Dependencies

- `console` crate (already used) - Enhanced for cursor control
- `clap` (already used) - Extended for new command-line flags
- `serde` (already used) - For configuration serialization

## Configuration Options

### Command-Line Flags

```bash
# Display mode selection
--display-mode <mode>     # in-place, scrolling, auto
--no-in-place            # Force scrolling mode
--force-in-place         # Force in-place mode (ignore capability detection)

# Display behavior
--no-cursor-hide         # Keep cursor visible during updates
--disable-colors         # Disable color output for compatibility
--compact-mode           # Use minimal display for small terminals
```

### Environment Variables

```bash
SOUL_COLLECTOR_DISPLAY_MODE=in-place    # Default display mode
SOUL_COLLECTOR_NO_ANSI=1               # Disable ANSI sequences
SOUL_COLLECTOR_FORCE_COLORS=1          # Force color output
```

This design provides a robust foundation for implementing smooth, professional-grade in-place terminal updates while maintaining compatibility with diverse terminal environments and providing appropriate fallback mechanisms.
