# Display Module - Conditional Compilation Setup

This module implements conditional compilation for CLI-specific display functionality while maintaining WASM compatibility.

## Feature Flags

- `cli-display`: Enables terminal control dependencies and CLI-specific display features
- `wasm`: Enables WASM-specific features and excludes terminal dependencies

## Conditional Compilation Structure

### CLI-Specific Modules (when `cli-display` feature is enabled and not WASM target)

- `terminal_controller.rs` - Terminal control and ANSI sequences
- `display_manager.rs` - Display mode selection and coordination
- `in_place_renderer.rs` - In-place display updates
- `screen_buffer.rs` - Screen buffer management

### WASM-Safe Modules (always available)

- `error.rs` - Display error types
- `traits.rs` - Display renderer traits
- `wasm_stubs.rs` - Stub implementations for WASM compatibility

## Dependencies

CLI-specific dependencies are conditionally included:

```toml
crossterm = { version = "0.27", optional = true }
signal-hook = { version = "0.3", optional = true }
ctrlc = { version = "3.4", optional = true }
```

## Build Targets

### CLI Build

```bash
cargo build --features cli-display
```

### WASM Build

```bash
wasm-pack build --target web --features wasm
```

### Default Build (includes CLI features)

```bash
cargo build
```

## Implementation Status

- ✅ Conditional compilation setup
- ✅ WASM compatibility preserved
- ✅ Feature flags configured
- ✅ Stub implementations for development
- ⏳ Terminal controller (Task 3.1)
- ⏳ Display manager (Task 4.1)
- ⏳ In-place renderer (Task 5.1)
- ⏳ Screen buffer (Task 4.2)

## Testing

The module includes tests that verify:

- Conditional compilation works correctly
- WASM stubs provide appropriate error messages
- Display operations fail gracefully in unsupported environments
- All feature flag combinations compile successfully

Run tests with:

```bash
cargo test display::tests --features cli-display
```
