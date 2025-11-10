3# Soul Collector V2 Upgrade Implementation Plan

- [x] 1. Set up versioning foundation and routing structure

  - Create v2 directory structure in components
  - Implement route-based versioning system with /wasm/v1, /wasm/v2, /full-soul/v1, /full-soul/v2
  - Preserve existing v1 components without modification
  - Set up redirects from legacy routes to v2 by default
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Implement enhanced connection status system

  - [x] 2.1 Create EnhancedConnectionStatus component

    - Build connection status logic that differentiates between connected, connected-no-data, connecting, offline, and error states
    - Implement real-time status updates based on WebSocket connection state and data freshness
    - Add last data update timestamp tracking
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 2.2 Integrate enhanced status into BackendDashboardV2
    - Replace existing connection status display with enhanced version
    - Wire up WebSocket connection state monitoring
    - Add data freshness tracking to backend metrics hook
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3. Fix GPU temperature data handling

  - [x] 3.1 Create EnhancedGpuMonitor component

    - Implement conditional temperature display logic (show only if temperature > 0 and not null)
    - Remove temperature metric entirely when data is unavailable
    - Apply same logic to other optional GPU metrics (power, clock speed)
    - _Requirements: 3.1, 3.2, 3.3_

  - [x] 3.2 Update GPU data transformation logic
    - Modify GPU data processing to handle null/zero temperature values
    - Create display configuration system for optional GPU metrics
    - Test with both WASM and backend data sources
    - _Requirements: 3.1, 3.2, 3.3_

- [x] 4. Resolve UI element overlap issues

  - [x] 4.1 Redesign layout system for v2 components

    - Implement CSS Grid or Flexbox layout to prevent overlap between mode indicator and main header
    - Create responsive layout that works across different screen sizes
    - Ensure all UI boxes and components are distinctly visible
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 4.2 Update component positioning and spacing
    - Adjust ModeIndicatorContainer positioning to avoid header overlap
    - Implement proper z-index management for layered components
    - Test layout on various screen sizes and orientations
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 5. Implement active network interface filtering

  - [x] 5.1 Create network filtering utility functions

    - Build filtering logic to show only interfaces with active traffic (bytes_received > 0 OR bytes_transmitted > 0)
    - Implement fallback logic to show en0 or eth0 when no interfaces have traffic
    - Create real-time filtering that updates as traffic patterns change
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 5.2 Create ActiveNetworkDisplay component

    - Build enhanced network display component that applies active filtering
    - Integrate filtering logic with both WASM and backend data sources
    - Add visual indicators for active vs inactive interfaces
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 5.3 Integrate active filtering into v2 dashboards
    - Replace existing NetworkDisplay with ActiveNetworkDisplay in both WASM and backend v2 modes
    - Ensure filtering works consistently across both data sources
    - Test filtering behavior with various network configurations
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 6. Implement Top Processes module for full-soul v2

  - [x] 6.1 Create TopProcesses component

    - Build process list component that displays PID, name, CPU usage, and memory usage
    - Implement sorting logic for processes by combined resource consumption (CPU 70% + Memory 30%)
    - Add real-time updates with configurable refresh interval
    - Display top 10 processes by default with option to show more
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [x] 6.2 Create useTopProcesses hook

    - Build custom hook to fetch and manage process data from backend
    - Implement data transformation from backend format to component format
    - Add error handling and loading states
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [x] 6.3 Integrate TopProcesses into BackendDashboardV2
    - Add TopProcesses module to the full-soul v2 dashboard layout
    - Wire up backend data connection for process metrics
    - Ensure consistent styling with other dashboard components
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

- [x] 7. Implement UI density enhancements

  - [x] 7.1 Create compact layout system

    - Define new CSS variables for v2 compact spacing (reduce padding/margins by 25-30%)
    - Create CompactLayout component wrapper for v2 components
    - Implement responsive breakpoints that maintain readability
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 7.2 Apply compact styling to all v2 components

    - Update all v2 dashboard components to use compact spacing variables
    - Reduce whitespace within UI cards and boxes
    - Ensure information density improvements don't compromise readability
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 7.3 Test and refine UI density across screen sizes
    - Test compact layout on various screen sizes and devices
    - Adjust spacing and sizing for optimal information density
    - Ensure UI feels "crisp" and "compact" without being cluttered
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 8. Create v2 dashboard components

  - [x] 8.1 Build WasmDashboardV2 component

    - Create new WASM dashboard component incorporating all v2 enhancements
    - Integrate enhanced GPU monitor, active network filtering, and compact layout
    - Maintain existing WASM functionality while adding improvements
    - _Requirements: All applicable requirements for WASM mode_

  - [x] 8.2 Build BackendDashboardV2 component
    - Create new backend dashboard component with all v2 features
    - Integrate enhanced connection status, top processes, active network filtering, and compact layout
    - Ensure full feature parity with CLI functionality
    - _Requirements: All applicable requirements for backend mode_

- [x] 9. Update routing and navigation

  - [x] 9.1 Implement v2 routing system

    - Update App.tsx to handle new versioned routes
    - Create route components for /wasm/v1, /wasm/v2, /full-soul/v1, /full-soul/v2
    - Implement redirects from legacy routes to v2 versions
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [x] 9.2 Update navigation components
    - Update mode navigation to show version information
    - Add version switching capability in navigation
    - Ensure navigation works correctly across all route versions
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 10. Backend server enhancements

  - [x] 10.1 Add process data to backend API

    - Modify soul-web-server to include process metrics in WebSocket responses
    - Ensure process data format matches CLI output structure
    - Add error handling for process data collection failures
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [x] 10.2 Add connection metadata to backend responses
    - Include data freshness timestamps in backend responses
    - Add server version and collection timing information
    - Enhance WebSocket protocol to support connection status tracking
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 11. Testing and validation

  - [x] 11.1 Create unit tests for new components

    - Write tests for connection status logic, network filtering, process sorting, and GPU data handling
    - Test custom hooks for data fetching and state management
    - Validate utility functions for data transformation and filtering
    - _Requirements: All requirements_

  - [x] 11.2 Create integration tests

    - Test route preservation and v2 functionality
    - Validate WebSocket integration and error recovery
    - Test cross-component communication and state synchronization
    - _Requirements: All requirements_

  - [x] 11.3 Perform visual regression testing
    - Test UI element positioning and overlap resolution
    - Validate responsive behavior across screen sizes
    - Ensure theme consistency and CRT effects preservation
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 12. Documentation and deployment

  - [x] 12.1 Update project documentation

    - Document new v2 features and API changes
    - Create migration guide from v1 to v2
    - Update development and deployment instructions
    - _Requirements: All requirements_

  - [x] 12.2 Prepare deployment configuration
    - Update build scripts to handle versioned components
    - Configure routing for production deployment
    - Test deployment process with both v1 and v2 versions
    - _Requirements: 1.1, 1.2, 1.3, 1.4_
