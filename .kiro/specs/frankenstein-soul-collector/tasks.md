# Implementation Plan

- [ ] 1. Set up project structure and Rust core dependencies
  - Create soul-core-rs directory with Cargo.toml for CLI and WASM targets
  - Add required dependencies: sysinfo, clap, serde, tokio, wasm-bindgen, console, js-sys, web-sys, serde-wasm-bindgen
  - Configure rust-toolchain.toml with stable channel and wasm32-unknown-unknown target
  - Set up .cargo/config.toml with WASM optimization flags and project-local settings
  - Create src/ directory structure with lib.rs, main.rs, and module directories (metrics/, process/, logging/, cli/)
  - _Requirements: 1.1, 2.1, 2.5_

- [ ] 2. Implement core system metrics collection
  - [ ] 2.1 Create SystemMetrics data structures and serialization
    - Define Rust structs for SystemMetrics, MemoryMetrics, DiskMetrics, NetworkMetrics
    - Implement serde serialization/deserialization for JSON output
    - Add timestamp and metadata fields
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ] 2.2 Implement CPU and memory monitoring
    - Use sysinfo crate to collect per-core CPU usage percentages
    - Gather total, used, available RAM and swap memory statistics
    - Implement efficient polling with configurable intervals
    - _Requirements: 1.1, 1.2_

  - [ ] 2.3 Add disk and network metrics collection
    - Collect disk usage, I/O statistics for all mounted drives
    - Monitor network interface traffic (bytes sent/received, packets)
    - Handle multiple network interfaces and storage devices
    - _Requirements: 1.3, 1.4_

  - [ ] 2.4 Implement GPU and system info collection
    - Gather GPU usage and memory statistics when available
    - Collect system information (OS, kernel version, hostname, uptime)
    - Add temperature and battery level monitoring for supported systems
    - _Requirements: 1.5, 1.6_

- [ ] 3. Add process monitoring and alerting system
  - [ ] 3.1 Implement process metrics collection
    - Collect per-process CPU usage, memory consumption, disk I/O
    - Track process identification (PID, name, start time, status)
    - Implement efficient process enumeration and filtering
    - _Requirements: 7.1, 7.6_

  - [ ] 3.2 Create configurable threshold system
    - Define ResourceThreshold configuration structure
    - Implement threshold checking for CPU, memory, and disk usage
    - Add configuration loading from CLI arguments and config files
    - _Requirements: 7.2_

  - [ ] 3.3 Build high usage alert generation
    - Create HighUsageAlert data structure and detection logic
    - Implement alert generation when processes exceed thresholds
    - Add alert deduplication and rate limiting
    - _Requirements: 7.3, 7.5_

- [ ] 4. Implement CLI interface and logging system
  - [ ] 4.1 Create CLI argument parsing and commands
    - Use clap crate for command-line interface with subcommands
    - Implement monitor, snapshot, and help commands
    - Add options for intervals, output formats, and thresholds
    - _Requirements: 2.1, 2.2, 2.3, 2.5_

  - [ ] 4.2 Build structured logging system
    - Implement JSON log format with timestamps and metadata
    - Add configurable log rotation based on size and time
    - Create log output for both CLI and WASM modes
    - _Requirements: 2.4, 6.1, 6.2, 6.3_

  - [ ] 4.3 Add real-time terminal display
    - Create formatted terminal output for system metrics
    - Implement live updating display with configurable refresh rates
    - Add color coding and progress bars for visual feedback
    - _Requirements: 2.2_

- [ ] 5. Implement WASM compilation with strict FFI protocol compliance
  - [ ] 5.1 Configure WASM build pipeline following FFI protocol
    - Set up wasm-pack configuration for web target with optimization flags
    - Configure Cargo.toml with required wasm-bindgen features including serde-serialize
    - Add wee_alloc for WASM memory optimization and size reduction
    - _Requirements: 5.1, 5.5_

  - [ ] 5.2 Create WASM-exported functions using serde-wasm-bindgen
    - Export get_system_metrics() -> Result<JsValue, JsValue> with serde serialization
    - Implement start_monitoring and stop_monitoring returning Result types
    - Add JavaScript callback imports for log_resource_event, alert_high_usage, report_error
    - Create custom SoulCollectorError enum with proper JsValue conversion
    - _Requirements: 5.2, 5.4_

  - [ ] 5.3 Implement resource logging callbacks following FFI protocol
    - Create ResourceLog struct with processing_time_ms, memory_usage_bytes, source_stream_id
    - Implement callback triggers for processing and memory threshold exceeded events
    - Add proper error handling with structured error objects for JavaScript
    - _Requirements: 5.1, 5.2, 5.5_

- [ ] 6. Build TypeScript WASM bridge layer in wasm-bridge-ts directory
  - [ ] 6.1 Create TypeScript interfaces matching Rust structs exactly
    - Define SystemMetrics, ProcessMetrics, HighUsageAlert, ResourceLog interfaces
    - Create WasmError interface with type and message fields matching Rust error conversion
    - Add WasmBridge interface with proper async method signatures and cleanup methods
    - _Requirements: 5.2, 5.3_

  - [ ] 6.2 Implement WASM module initialization with callback registration
    - Create wasm-loader.ts with proper WASM module lifecycle management
    - Register global callback functions (logResourceEvent, alertHighUsage, reportError) before WASM init
    - Add handleWasmCall wrapper function for structured error handling
    - Implement proper resource cleanup with .free() calls for WASM memory management
    - _Requirements: 5.1, 5.5_

  - [ ] 6.3 Add project-local TypeScript configuration
    - Create package.json with exact TypeScript, build tool versions as devDependencies
    - Set up tsconfig.json with baseUrl and path mapping for WASM imports
    - Configure build scripts using npx for project-local tool execution
    - _Requirements: 5.3, 5.5_

  - [ ] 6.4 Create barrel exports and clean module structure
    - Implement index.ts with clean re-exports for WasmBridge and type definitions
    - Add proper module organization following project structure guidelines
    - Create types.ts file with all interface definitions for clean imports
    - _Requirements: 5.2_

- [ ] 7. Create React application in soul-collector-ui directory following aesthetic guide
  - [ ] 7.1 Set up React project with project-local configuration
    - Create soul-collector-ui directory with package.json containing exact versions as devDependencies
    - Configure Vite with React plugin and WASM integration settings allowing parent directory access
    - Set up component directory structure: metrics/, process/, themes/, common/
    - Add .nvmrc file and configure project-local TypeScript, ESLint, Prettier
    - _Requirements: 3.1, 4.1_

  - [ ] 7.2 Implement Necro-CRT theme system following aesthetic guide specifications
    - Create exact ThemeConfig interface with colors, effects, typography properties
    - Implement retroGreenTheme with #00ff41 primary, #000000 background, matrix green colors
    - Implement kiroPurpleGhostTheme with #b794f6 primary, #1a0b2e background, purple ghost colors
    - Add CSS custom properties integration for instant theme switching
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ] 7.3 Build theme provider with mandatory CRT effects
    - Create ThemeProvider with React Context for theme state management
    - Implement applyThemeToDOM function for CSS custom property updates
    - Add scanline overlay, screen flicker animation, phosphor glow, and glitch effects
    - Create useThemePersistence hook with localStorage integration
    - _Requirements: 4.1_

  - [ ] 7.4 Add VS Code workspace configuration
    - Create .vscode/settings.json with project-specific IDE configuration
    - Add .vscode/extensions.json with recommended extensions for Rust and TypeScript
    - Configure rust-analyzer settings for WASM target and workspace paths
    - _Requirements: 4.1_

- [ ] 8. Implement theme-aware UI components with consistent CRT styling
  - [ ] 8.1 Create CPU and memory monitoring components with theme integration
    - Build CpuMonitor component using theme colors and typography from useTheme hook
    - Implement MemoryDisplay with styled-components consuming theme configuration
    - Add mandatory CRT effects: phosphor glow text-shadow, scanline overlays, theme-specific colors
    - Apply consistent component structure with index.tsx, component.tsx, component.styles.ts
    - _Requirements: 3.2, 3.3_

  - [ ] 8.2 Build disk and network monitoring displays following aesthetic guide
    - Create DiskMonitor and NetworkDisplay components with theme-aware styling
    - Implement interactive elements with glitch hover effects and theme-specific borders
    - Add CRT screen flicker animation and theme-appropriate glow effects
    - Use monospace fonts from theme typography configuration
    - _Requirements: 3.4_

  - [ ] 8.3 Add GPU monitoring and system info panels with consistent theming
    - Create GpuMonitor component with theme colors and CRT effects
    - Build SystemInfo panel using theme provider values for all styling
    - Implement responsive layout maintaining CRT aesthetic across screen sizes
    - Add theme switching validation to ensure immediate visual updates
    - _Requirements: 3.1_

- [ ] 9. Implement process monitoring and alert UI
  - [ ] 9.1 Create process list component
    - Build sortable table/list of running processes with resource usage
    - Implement filtering and search functionality for process names
    - Add process status indicators and resource usage bars
    - _Requirements: 7.4_

  - [ ] 9.2 Build high usage alert system
    - Create alert notification component with process details
    - Implement alert history and dismissal functionality
    - Add visual indicators for different alert severity levels
    - _Requirements: 7.5_

  - [ ] 9.3 Add process monitoring controls
    - Create threshold configuration UI for CPU, memory, and disk limits
    - Implement process monitoring toggle and settings panel
    - Add export functionality for process data and alerts
    - _Requirements: 7.2, 7.3_

- [ ] 10. Build log viewer and data export features
  - [ ] 10.1 Create scrollable log viewer component
    - Implement virtual scrolling for large log files
    - Add log filtering by level, timestamp, and content
    - Create formatted display for JSON log entries
    - _Requirements: 6.4_

  - [ ] 10.2 Add log export and analysis tools
    - Implement export functionality for CSV, JSON, and text formats
    - Add date range selection for historical data analysis
    - Create summary statistics and trend visualization
    - _Requirements: 6.5_

- [ ] 11. Integrate WASM bridge with React components
  - [ ] 11.1 Create metrics data management hooks
    - Build React hooks for WASM bridge integration
    - Implement real-time data fetching with configurable intervals
    - Add error handling and loading states for UI components
    - _Requirements: 3.1, 3.5_

  - [ ] 11.2 Connect UI components to live data
    - Wire all metric display components to WASM bridge data
    - Implement data flow from WASM to React components
    - Add performance optimization for high-frequency updates
    - _Requirements: 3.5_

  - [ ] 11.3 Add application state management
    - Implement global state management for metrics and settings
    - Create data caching and history management
    - Add offline handling and error recovery
    - _Requirements: 3.1_

- [ ] 12. Final integration and project-local optimization
  - [ ] 12.1 Optimize performance following project configuration best practices
    - Configure WASM bundle optimization using wasm-pack with size flags in Cargo.toml
    - Implement React component memoization for high-frequency metric updates
    - Add build scripts in package.json using npx for project-local tool execution
    - Create Dockerfile with specific version pinning for reproducible builds
    - _Requirements: 3.5_

  - [ ] 12.2 Add comprehensive error handling following FFI protocol
    - Implement structured error handling with WasmError interface matching Rust error conversion
    - Add global error boundaries with theme-aware fallback UI using CRT styling
    - Create handleWasmCall wrapper for consistent error handling across all WASM interactions
    - Add diagnostic logging using callback functions defined in FFI protocol
    - _Requirements: 5.5_

  - [ ] 12.3 Create comprehensive testing with project-local tools
    - Write Rust unit tests using cargo test for metrics collection and CLI functionality
    - Create TypeScript tests using npx jest for WASM bridge and React components
    - Add theme switching integration tests validating immediate CSS custom property updates
    - Test FFI protocol compliance with callback registration and error handling
    - _Requirements: 2.1, 3.1, 4.1_