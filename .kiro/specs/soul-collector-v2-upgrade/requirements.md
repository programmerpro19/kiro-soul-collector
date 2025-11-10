# Soul Collector V2 Upgrade Requirements

## Introduction

This specification defines the requirements for upgrading the Soul Collector web application to version 2 (v2). The upgrade addresses critical bugs, adds new features for feature parity with the CLI, and improves the user experience while preserving the existing v1 functionality.

## Glossary

- **Soul Collector**: The complete system monitoring application including CLI and web interfaces
- **WASM Mode**: Browser-based monitoring using WebAssembly compilation of the Rust core
- **Backend Mode**: Server-backed monitoring using the soul-web-server (full-soul page)
- **CLI**: Command-line interface that serves as the source of truth for available data and functionality
- **V1**: Current version of the web application (existing implementation)
- **V2**: New version with bug fixes, new features, and UX improvements
- **Active Network Interface**: Network interface with non-zero traffic (bytes_received > 0 OR bytes_transmitted > 0)
- **Top Processes**: List of processes sorted by resource consumption (CPU and memory usage)
- **UI Density**: Amount of information displayed per screen area, controlled by padding, margins, and spacing

## Requirements

### Requirement 1: Version Preservation and Routing

**User Story:** As a user, I want to access both the current (v1) and new (v2) versions of the application, so that I can compare functionality and have a fallback option.

#### Acceptance Criteria

1. THE Soul_Collector_Web_App SHALL preserve the existing v1 application at routes `/wasm/v1` and `/full-soul/v1`
2. THE Soul_Collector_Web_App SHALL create new v2 versions accessible at routes `/wasm/v2` and `/full-soul/v2`
3. THE Soul_Collector_Web_App SHALL maintain all existing v1 functionality without modification
4. THE Soul_Collector_Web_App SHALL implement a routing system that clearly separates v1 and v2 implementations

### Requirement 2: Server Connection Status Fix

**User Story:** As a user viewing the backend mode (full-soul), I want to see accurate server connection status, so that I know when the system is actually receiving live data.

#### Acceptance Criteria

1. WHEN the backend connection is active and receiving data, THE Backend_Mode_UI SHALL display "Online" or equivalent positive status
2. WHEN the backend connection is established but not receiving data, THE Backend_Mode_UI SHALL display "Connected - No Data" status
3. WHEN the backend connection is disconnected, THE Backend_Mode_UI SHALL display "Server Offline" status
4. THE Backend_Mode_UI SHALL update the connection status in real-time based on actual WebSocket connection state
5. THE Backend_Mode_UI SHALL show the last data update timestamp when connected

### Requirement 3: GPU Temperature Data Resolution

**User Story:** As a user monitoring GPU metrics, I want to see accurate temperature data or have the misleading "Temp 0°C" removed, so that I'm not confused by incorrect information.

#### Acceptance Criteria

1. IF GPU temperature data is available from the CLI, THEN THE GPU_Monitor SHALL display the actual temperature value
2. IF GPU temperature data is null or unavailable from the CLI, THEN THE GPU_Monitor SHALL remove the temperature metric and label entirely
3. THE GPU_Monitor SHALL apply this logic consistently in both wasm/v2 and full-soul/v2 modes
4. THE GPU_Monitor SHALL not display "0°C" or similar placeholder values when temperature data is unavailable

### Requirement 4: UI Element Overlap Resolution

**User Story:** As a user, I want all UI elements to be clearly visible without overlapping, so that I can read all information and interact with all controls.

#### Acceptance Criteria

1. THE Backend_Mode_UI_Box SHALL not overlap with the SOUL_COLLECTOR_Box
2. THE Soul_Collector_Web_App SHALL use appropriate layout techniques (Flexbox, Grid, or container adjustments) to prevent UI element overlap
3. THE Soul_Collector_Web_App SHALL ensure all UI boxes and components are distinctly visible and accessible
4. THE Soul_Collector_Web_App SHALL maintain responsive design principles across different screen sizes

### Requirement 5: Active Network Interface Filtering

**User Story:** As a user monitoring network activity, I want to see only network interfaces with active traffic (like the CLI does), so that I can focus on relevant network information.

#### Acceptance Criteria

1. THE Network_Monitor SHALL display only network interfaces with active traffic (bytes_received > 0 OR bytes_transmitted > 0)
2. IF no interfaces have active traffic, THEN THE Network_Monitor SHALL default to displaying en0 or eth0 (whichever is available)
3. THE Network_Monitor SHALL apply this filtering logic in both wasm/v2 and full-soul/v2 modes
4. THE Network_Monitor SHALL replicate the CLI functionality for network interface selection
5. THE Network_Monitor SHALL update the filtered interface list in real-time as traffic patterns change

### Requirement 6: Top Processes Implementation

**User Story:** As a user of the backend mode, I want to see a "Top Processes" list showing resource consumption, so that I have feature parity with the CLI tool.

#### Acceptance Criteria

1. THE Full_Soul_V2_Page SHALL include a Top_Processes_Module that displays process resource consumption
2. THE Top_Processes_Module SHALL show process name, PID, CPU usage, and memory usage
3. THE Top_Processes_Module SHALL sort processes by resource consumption (CPU and memory combined)
4. THE Top_Processes_Module SHALL fetch process data from the backend server
5. THE Top_Processes_Module SHALL update the process list in real-time
6. THE Top_Processes_Module SHALL display at least the top 10 processes by default
7. THE Top_Processes_Module SHALL match the data format and functionality available in the CLI

### Requirement 7: UI Density Enhancement

**User Story:** As a user, I want a more compact and information-dense UI, so that I can see more system information without excessive scrolling.

#### Acceptance Criteria

1. THE Soul_Collector_V2_UI SHALL reduce global padding and margins between major UI components by at least 25%
2. THE Soul_Collector_V2_UI SHALL decrease whitespace within UI cards and boxes
3. THE Soul_Collector_V2_UI SHALL maintain readability while increasing information density
4. THE Soul_Collector_V2_UI SHALL apply density improvements consistently across both wasm/v2 and full-soul/v2 modes
5. THE Soul_Collector_V2_UI SHALL ensure the interface feels "crisp" and "compact" without becoming cluttered
