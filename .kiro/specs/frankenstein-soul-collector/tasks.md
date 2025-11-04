# Implementation Plan

- [x] 1. Set up independent CLI project structure

  - Create soul-core-cli/ directory as standalone Rust project
  - Configure Cargo.toml with dual compilation targets (cdylib for WASM, rlib for native, bin for CLI)
  - Add CLI dependencies: sysinfo, clap, serde, tokio, console
  - Add optional WASM dependencies with feature flag: wasm-bindgen, serde-wasm-bindgen, js-sys, web-sys
  - Configure rust-toolchain.toml with stable channel and wasm32-unknown-unknown target
  - Set up .cargo/config.toml with WASM optimization flags and project-local settings
  - Create src/ directory structure with lib.rs (WASM exports), main.rs (CLI binary), and module directories
  - Add README.md with CLI installation and usage instructions
  - _Requirements: 1.1, 2.1, 2.5_

- [x] 2. Implement core system metrics collection

  - [x] 2.1 Create SystemMetrics data structures and serialization

    - Define Rust structs for SystemMetrics, MemoryMetrics, DiskMetrics, NetworkMetrics
    - Implement serde serialization/deserialization for JSON output
    - Add timestamp and metadata fields
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 2.2 Implement CPU and memory monitoring

    - Use sysinfo crate to collect per-core CPU usage percentages
    - Gather total, used, available RAM and swap memory statistics
    - Implement efficient polling with configurable intervals
    - _Requirements: 1.1, 1.2_

  - [x] 2.3 Add disk and network metrics collection

    - Collect disk usage, I/O statistics for all mounted drives
    - Monitor network interface traffic (bytes sent/received, packets)
    - Handle multiple network interfaces and storage devices
    - _Requirements: 1.3, 1.4_

  - [x] 2.4 Implement GPU and system info collection
    - Gather GPU usage and memory statistics when available
    - Collect system information (OS, kernel version, hostname, uptime)
    - Add temperature and battery level monitoring for supported systems
    - _Requirements: 1.5, 1.6_

- [x] 3. Add process monitoring and alerting system

  - [x] 3.1 Implement process metrics collection

    - Collect per-process CPU usage, memory consumption, disk I/O
    - Track process identification (PID, name, start time, status)
    - Implement efficient process enumeration and filtering
    - _Requirements: 7.1, 7.6_

  - [x] 3.2 Create configurable threshold system

    - Define ResourceThreshold configuration structure
    - Implement threshold checking for CPU, memory, and disk usage
    - Add configuration loading from CLI arguments and config files
    - _Requirements: 7.2_

  - [x] 3.3 Build high usage alert generation
    - Create HighUsageAlert data structure and detection logic
    - Implement alert generation when processes exceed thresholds
    - Add alert deduplication and rate limiting
    - _Requirements: 7.3, 7.5_

- [x] 4. Implement CLI interface and logging system

  - [x] 4.1 Create CLI argument parsing and commands

    - Use clap crate for command-line interface with subcommands
    - Implement monitor, snapshot, and help commands
    - Add options for intervals, output formats, and thresholds
    - _Requirements: 2.1, 2.2, 2.3, 2.5_

  - [x] 4.2 Build structured logging system

    - Implement JSON log format with timestamps and metadata
    - Add configurable log rotation based on size and time
    - Create log output for both CLI and WASM modes
    - _Requirements: 2.4, 6.1, 6.2, 6.3_

  - [x] 4.3 Add real-time terminal display
    - Create formatted terminal output for system metrics
    - Implement live updating display with configurable refresh rates
    - Add color coding and progress bars for visual feedback
    - _Requirements: 2.2_

- [x] 5. Implement WASM compilation with strict FFI protocol compliance

  - [x] 5.1 Configure WASM build pipeline following FFI protocol

    - Set up wasm-pack configuration for web target with optimization flags
    - Configure Cargo.toml with required wasm-bindgen features including serde-serialize
    - Add wee_alloc for WASM memory optimization and size reduction
    - _Requirements: 5.1, 5.5_

  - [x] 5.2 Create WASM-exported functions using serde-wasm-bindgen

    - Export get_system_metrics() -> Result<JsValue, JsValue> with serde serialization
    - Implement start_monitoring and stop_monitoring returning Result types
    - Add JavaScript callback imports for log_resource_event, alert_high_usage, report_error
    - Create custom SoulCollectorError enum with proper JsValue conversion
    - _Requirements: 5.2, 5.4_

  - [x] 5.3 Implement resource logging callbacks following FFI protocol
    - Create ResourceLog struct with processing_time_ms, memory_usage_bytes, source_stream_id
    - Implement callback triggers for processing and memory threshold exceeded events
    - Add proper error handling with structured error objects for JavaScript
    - _Requirements: 5.1, 5.2, 5.5_

- [x] 6. Set up web interface project structure

  - Create soul-collector-web/ directory as independent web project
  - Set up wasm-bridge/ subdirectory for TypeScript WASM integration
  - Create ui/ subdirectory for React application
  - Add root package.json with workspace configuration and build scripts
  - Configure build pipeline to compile CLI project to WASM before web build
  - Add README.md with web development setup instructions
  - _Requirements: 5.1, 5.2_

- [x] 7. Build TypeScript WASM bridge layer in wasm-bridge/ directory

  - [x] 7.1 Create TypeScript interfaces matching Rust structs exactly

    - Define SystemMetrics, ProcessMetrics, HighUsageAlert, ResourceLog interfaces
    - Create WasmError interface with type and message fields matching Rust error conversion
    - Add WasmBridge interface with proper async method signatures and cleanup methods
    - _Requirements: 5.2, 5.3_

  - [x] 7.2 Implement WASM module initialization with callback registration

    - Create wasm-loader.ts with proper WASM module lifecycle management
    - Register global callback functions (logResourceEvent, alertHighUsage, reportError) before WASM init
    - Add handleWasmCall wrapper function for structured error handling
    - Implement proper resource cleanup with .free() calls for WASM memory management
    - _Requirements: 5.1, 5.5_

  - [x] 7.3 Add project-local TypeScript configuration with WASM build integration

    - Create package.json with exact TypeScript, build tool versions as devDependencies
    - Add build:wasm script that compiles CLI project to WASM with feature flags
    - Set up tsconfig.json with baseUrl and path mapping for WASM imports from CLI project
    - Configure build scripts using npx for project-local tool execution
    - _Requirements: 5.3, 5.5_

  - [x] 7.4 Create barrel exports and clean module structure
    - Implement index.ts with clean re-exports for WasmBridge and type definitions
    - Add proper module organization following project structure guidelines
    - Create types.ts file with all interface definitions for clean imports
    - _Requirements: 5.2_

- [x] 8. Create React application in ui/ directory following aesthetic guide

  - [x] 8.1 Set up React project with project-local configuration

    - Create ui/ directory with package.json containing exact versions as devDependencies
    - Configure Vite with React plugin and WASM integration settings allowing access to wasm-bridge/
    - Set up component directory structure: metrics/, process/, themes/, common/
    - Add .nvmrc file and configure project-local TypeScript, ESLint, Prettier
    - Configure build scripts to depend on WASM bridge compilation
    - _Requirements: 3.1, 4.1_

  - [x] 8.2 Implement Necro-CRT theme system following aesthetic guide specifications

    - Create exact ThemeConfig interface with colors, effects, typography properties
    - Implement retroGreenTheme with #00ff41 primary, #000000 background, matrix green colors
    - Implement kiroPurpleGhostTheme with #b794f6 primary, #1a0b2e background, purple ghost colors
    - Add CSS custom properties integration for instant theme switching
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 8.3 Build theme provider with mandatory CRT effects

    - Create ThemeProvider with React Context for theme state management
    - Implement applyThemeToDOM function for CSS custom property updates
    - Add scanline overlay, screen flicker animation, phosphor glow, and glitch effects
    - Create useThemePersistence hook with localStorage integration
    - _Requirements: 4.1_

  - [x] 8.4 Add VS Code workspace configuration for multi-project setup
    - Create .vscode/settings.json with multi-project workspace configuration
    - Add .vscode/extensions.json with recommended extensions for Rust and TypeScript
    - Configure rust-analyzer settings for both CLI project and WASM target
    - Set up workspace folders for independent CLI and web projects
    - _Requirements: 4.1_

- [x] 9. Implement comprehensive theme-aware UI components with responsive design

  - [x] 9.1 Create CPU and memory monitoring components with theme integration

    - Build CpuMonitor component using theme colors and typography from useTheme hook
    - Implement MemoryDisplay with styled-components consuming theme configuration
    - Add mandatory CRT effects: phosphor glow text-shadow, scanline overlays, theme-specific colors
    - Apply consistent component structure with index.tsx, component.tsx, component.styles.ts
    - _Requirements: 3.2, 3.3_

  - [x] 9.2 Build comprehensive disk and network monitoring displays

    - Create DiskMonitor component showing usage, I/O statistics, and read/write rates for all drives
    - Implement NetworkDisplay component with traffic, packet counts, and error rates for all interfaces
    - Add real-time I/O activity indicators and network throughput graphs
    - Implement scrollable containers for multiple disk drives and network interfaces
    - _Requirements: 3.4, 3.5, 8.1_

  - [x] 9.3 Add comprehensive GPU monitoring and enhanced system info panels
    - Create GpuMonitor component displaying usage, memory, temperature, and power consumption
    - Build SystemInfo panel showing OS details, uptime, load averages, and process counts
    - Implement responsive layout that adapts to different screen sizes while maintaining CRT aesthetic
    - Add scrollable content areas when system information exceeds viewport space
    - _Requirements: 3.6, 8.1, 8.4, 8.5_

- [x] 10. Implement comprehensive process monitoring with scrollable interface

  - [x] 10.1 Create comprehensive scrollable process list component

    - Build sortable table/list showing ALL running processes with complete resource usage details
    - Implement virtual scrolling for handling large numbers of processes efficiently
    - Add filtering and search functionality for process names, PIDs, and resource usage
    - Include process status indicators, resource usage bars, and detailed process information
    - Show CPU usage, memory consumption, disk I/O rates, and process hierarchy
    - _Requirements: 7.4, 7.7, 8.1, 8.4_

  - [x] 10.2 Build enhanced high usage alert system with comprehensive details

    - Create alert notification component showing process details, resource type, and usage percentages
    - Implement alert history with scrollable list and dismissal functionality
    - Add visual indicators for different alert severity levels and duration tracking
    - Include process command line, parent PID, and thread count information in alerts
    - _Requirements: 7.6, 8.1_

  - [x] 10.3 Add responsive process monitoring controls and export features
    - Create threshold configuration UI for CPU, memory, and disk limits with responsive design
    - Implement process monitoring toggle and settings panel that adapts to screen size
    - Add comprehensive export functionality for process data and alerts in multiple formats
    - Ensure all process monitoring features work seamlessly across mobile and desktop
    - _Requirements: 7.2, 7.3, 8.3, 8.6_

- [x] 11. Build responsive log viewer and comprehensive data export features

  - [x] 11.1 Create responsive scrollable log viewer component

    - Implement virtual scrolling for large log files with responsive container sizing
    - Add log filtering by level, timestamp, and content with mobile-friendly filter controls
    - Create formatted display for JSON log entries that adapts to screen width
    - Ensure log viewer maintains CRT aesthetic and scrolls smoothly on all devices
    - _Requirements: 6.4, 8.4, 8.5_

  - [x] 11.2 Add comprehensive log export and analysis tools with responsive design
    - Implement export functionality for CSV, JSON, and text formats with responsive download UI
    - Add date range selection for historical data analysis that works on mobile and desktop
    - Create summary statistics and trend visualization that adapts to viewport size
    - Ensure all export features are accessible and usable across different screen sizes
    - _Requirements: 6.5, 8.3, 8.6_

- [x] 12. Integrate WASM bridge with React components

  - [x] 12.1 Create metrics data management hooks

    - Build React hooks for WASM bridge integration
    - Implement real-time data fetching with configurable intervals
    - Add error handling and loading states for UI components
    - _Requirements: 3.1, 3.5_

  - [x] 12.2 Connect UI components to live data

    - Wire all metric display components to WASM bridge data
    - Implement data flow from WASM to React components
    - Add performance optimization for high-frequency updates
    - _Requirements: 3.5_

  - [x] 12.3 Add application state management
    - Implement global state management for metrics and settings
    - Create data caching and history management
    - Add offline handling and error recovery
    - _Requirements: 3.1_

- [x] 13. Create project documentation and distribution setup

  - [x] 13.1 Create comprehensive README files

    - Write root README.md explaining the dual-project architecture and usage scenarios, read existing documentation if it exists and determine what's missing and update it to improve it.
    - Create soul-core-cli/README.md with CLI installation, usage examples, and API documentation
    - Write soul-collector-web/README.md with web development setup and deployment instructions
    - Add docs/ directory with architecture diagrams and development guides
    - _Requirements: 2.1, 2.5_

  - [x] 13.2 Set up distribution and publishing configuration
    - Configure CLI project for crates.io publishing with proper metadata and keywords
    - Set up web project for npm publishing or static deployment
    - Create GitHub Actions workflows for automated testing and releases
    - Add version synchronization between CLI and web projects
    - _Requirements: 2.1_

- [x] 14. Final integration and cross-project optimization

  - [x] 14.1 Optimize performance following project configuration best practices

    - Configure WASM bundle optimization using wasm-pack with size flags in CLI project Cargo.toml
    - Implement React component memoization for high-frequency metric updates
    - Add coordinated build scripts across CLI and web projects using npx for project-local tool execution
    - Create Dockerfile with specific version pinning for reproducible builds of both projects
    - Test independent CLI distribution via cargo install
    - _Requirements: 3.5_

  - [x] 14.2 Add comprehensive error handling following FFI protocol

    - Implement structured error handling with WasmError interface matching Rust error conversion
    - Add global error boundaries with theme-aware fallback UI using CRT styling
    - Create handleWasmCall wrapper for consistent error handling across all WASM interactions
    - Add diagnostic logging using callback functions defined in FFI protocol
    - _Requirements: 5.5_

  - [x] 14.3 Create comprehensive testing with project-local tools
    - Write Rust unit tests using cargo test for metrics collection and CLI functionality in CLI project
    - Create TypeScript tests using npx jest for WASM bridge and React components in web project
    - Add integration tests validating CLI-to-WASM compilation and cross-project compatibility
    - Test independent CLI distribution and web interface deployment
    - Add theme switching integration tests validating immediate CSS custom property updates
    - Test FFI protocol compliance with callback registration and error handling
    - _Requirements: 2.1, 3.1, 4.1_

- [x] 15. Implement responsive design system and comprehensive metrics display

  - [x] 15.1 Create responsive layout system with adaptive grid

    - Implement breakpoint system for mobile (320px), tablet (768px), desktop (1024px), and wide (1440px) screens
    - Create adaptive grid layout that adjusts metric component columns based on screen size
    - Build responsive container components that maintain CRT aesthetic across all breakpoints
    - Add CSS custom properties for responsive spacing, typography, and component sizing
    - _Requirements: 8.3, 8.5, 8.6_

  - [x] 15.2 Enhance all metric components with comprehensive data display

    - Update CPU monitor to show all core usage with responsive graphs and real-time updates
    - Enhance memory display to include total, used, available, swap, cached, and buffers information
    - Expand disk monitor to show I/O statistics, read/write rates, and operations per second for all drives
    - Upgrade network display to show traffic rates, packet counts, error rates, and interface status for all interfaces
    - Enhance GPU monitor to display usage, memory, temperature, power consumption, and clock speed
    - Update system info panel to show complete OS details, uptime, load averages, and process counts
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 8.1_

  - [x] 15.3 Implement scrollable containers and mobile optimizations

    - Add scrollable containers for all metric displays that exceed viewport space
    - Implement virtual scrolling for process lists and log viewers to handle large datasets
    - Create touch-friendly interactions with minimum 44px touch targets for mobile devices
    - Add swipe gestures for theme switching and collapsible sections for metric categories
    - Ensure smooth momentum scrolling with CRT effects maintained during scroll operations
    - _Requirements: 8.4, 8.5, 8.7_

  - [x] 15.4 Add desktop enhancements and accessibility features
    - Implement multi-column layouts for efficient use of wide screens
    - Add hover interactions with enhanced CRT glitch effects for desktop users
    - Create full keyboard navigation support for all interactive elements
    - Add resizable panels with draggable boundaries for customizable metric layouts
    - Implement context menus with right-click actions for advanced features
    - Ensure all responsive features maintain accessibility compliance across screen sizes
    - _Requirements: 8.6, 8.7_

- [x] 16. Complete WASM integration and resolve build pipeline issues

  - [x] 16.1 Fix WASM package generation and integration

    - Build WASM package from CLI project using wasm-pack with proper output directory
    - Ensure soul_core.js, soul_core_bg.wasm, and soul_core.d.ts files are generated correctly
    - Fix import paths in wasm-bridge to correctly reference generated WASM files
    - Validate WASM module loading and initialization in browser environment
    - _Requirements: 5.1, 5.2_

  - [x] 16.2 Complete real-time data connection between WASM and React components

    - Connect all UI components to live WASM data using the bridge layer
    - Implement proper data flow from Rust metrics collection through WASM to React displays
    - Add real-time updates with configurable intervals for system monitoring
    - Test theme switching with live data to ensure CRT effects work with dynamic content
    - _Requirements: 3.1, 3.5, 4.1_

  - [x] 16.3 Refine development workflow and build pipeline
    - Create coordinated build scripts that compile WASM before starting web development server
    - Add hot reload support for WASM changes during development
    - Implement proper error handling for WASM compilation failures in development workflow
    - Add build validation scripts to ensure all components work together
    - _Requirements: 5.1, 5.5_

- [x] 17. Create comprehensive end-to-end testing framework using MCP tools

  - [x] 17.1 Set up browser automation testing with Chrome DevTools MCP

    - Create test scripts that use Chrome DevTools MCP to load the web application
    - Implement automated testing of theme switching by clicking theme controls and validating CSS changes
    - Add screenshot comparison testing to verify CRT effects render correctly in both themes
    - Test responsive behavior and component rendering across mobile, tablet, desktop, and wide viewport sizes
    - Validate scrollable containers work correctly with comprehensive metrics data
    - Test touch interactions and swipe gestures on mobile devices
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.8_

  - [x] 17.2 Implement CLI functionality validation using bash execution

    - Create test scripts that execute CLI commands and validate output formats
    - Test real system monitoring by running CLI tool and verifying metric collection accuracy
    - Validate JSON output format and structure against expected schemas
    - Test CLI argument parsing and help documentation display
    - _Requirements: 8.1, 8.5_

  - [x] 17.3 Build integrated system testing with real-time data validation

    - Create tests that start CLI monitoring and simultaneously load web interface
    - Validate that WASM bridge correctly receives and displays ALL system metrics (CPU, memory, disk I/O, network, GPU)
    - Test comprehensive process monitoring with scrollable lists and filtering functionality
    - Test alert generation and display when system thresholds are exceeded
    - Implement performance testing to measure metric collection times and UI responsiveness across screen sizes
    - Validate feature parity between CLI output and web interface display
    - _Requirements: 8.1, 8.4, 8.6, 9.4, 9.6_

  - [x] 17.4 Add cross-platform and error scenario testing

    - Test CLI functionality across different operating systems using appropriate MCP tools
    - Implement error injection testing for WASM initialization failures and system access errors
    - Test graceful degradation when certain system metrics are unavailable
    - Validate error handling and recovery scenarios in both CLI and web interfaces
    - _Requirements: 8.5, 8.7_

- [x] 18. Create production deployment and distribution validation

  - [x] 18.1 Validate independent CLI distribution

    - Test cargo install process for CLI tool installation
    - Verify CLI tool works correctly when installed globally without project dependencies
    - Test cross-compilation for different target platforms (Linux, macOS, Windows)
    - Validate CLI tool performance and resource usage in production scenarios
    - _Requirements: 2.1, 8.5_

  - [x] 18.2 Prepare web interface for deployment

    - Create production build process that includes WASM compilation and optimization
    - Test static deployment to various hosting platforms (Vercel, Netlify, GitHub Pages)
    - Validate web interface works correctly when served from different domains and paths
    - Test WASM loading and initialization in production deployment environments
    - _Requirements: 3.1, 8.2_

  - [x] 18.3 Create comprehensive documentation and user guides
    - Write user installation and setup guides for both CLI and web interfaces
    - Create troubleshooting documentation for common issues and error scenarios
    - Add API documentation for developers who want to integrate the CLI tool
    - Create deployment guides for system administrators and DevOps teams
    - _Requirements: 2.5, 8.1_
