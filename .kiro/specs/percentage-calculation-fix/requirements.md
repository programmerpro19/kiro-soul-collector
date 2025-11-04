# Requirements Document

## Introduction

Fix critical percentage calculation bugs in the Soul Collector CLI where CPU core percentages and disk usage percentages are displaying incorrect values. The CLI currently shows individual CPU cores at ~9% when they should be ~90%, and disk usage at 6% when it should be ~69%.

## Glossary

- **Soul_Collector_CLI**: The command-line interface application for system monitoring
- **CPU_Core_Usage**: Individual CPU core utilization percentage (0.0 to 100.0)
- **Disk_Usage_Percentage**: Storage utilization percentage calculated as used_space/total_space \* 100
- **Display_Module**: The terminal output formatting system
- **Metrics_Module**: The system data collection components

## Requirements

### Requirement 1

**User Story:** As a system administrator, I want accurate CPU core usage percentages displayed, so that I can properly monitor individual core performance.

#### Acceptance Criteria

1. WHEN THE Soul_Collector_CLI displays individual CPU core usage, THE Soul_Collector_CLI SHALL show percentages that match the actual CPU utilization
2. WHEN a CPU core is at 90% utilization, THE Soul_Collector_CLI SHALL display "90%" not "9%"
3. WHEN THE Soul_Collector_CLI collects CPU metrics, THE Soul_Collector_CLI SHALL preserve the original percentage values from the system
4. WHEN THE Soul_Collector_CLI formats CPU display output, THE Soul_Collector_CLI SHALL apply correct mathematical operations to percentage values

### Requirement 2

**User Story:** As a system administrator, I want accurate disk usage percentages displayed, so that I can monitor storage capacity correctly.

#### Acceptance Criteria

1. WHEN THE Soul_Collector_CLI displays disk usage, THE Soul_Collector_CLI SHALL show percentages calculated as (used_space / total_space) \* 100
2. WHEN disk usage is 319.1GB out of 460.4GB, THE Soul_Collector_CLI SHALL display approximately "69.3%" not "6%"
3. WHEN THE Soul_Collector_CLI calculates disk usage percentage, THE Soul_Collector_CLI SHALL use f64 precision for intermediate calculations
4. WHEN THE Soul_Collector_CLI formats disk display output, THE Soul_Collector_CLI SHALL round percentages to one decimal place

### Requirement 3

**User Story:** As a developer, I want comprehensive tests for percentage calculations, so that similar bugs are prevented in the future.

#### Acceptance Criteria

1. WHEN percentage calculation functions are modified, THE Soul_Collector_CLI SHALL have unit tests that verify correct mathematical operations
2. WHEN THE Soul_Collector_CLI runs tests, THE Soul_Collector_CLI SHALL validate CPU percentage values are within 0.0 to 100.0 range
3. WHEN THE Soul_Collector_CLI runs tests, THE Soul_Collector_CLI SHALL validate disk percentage calculations with known input values
4. WHEN THE Soul_Collector_CLI runs integration tests, THE Soul_Collector_CLI SHALL verify displayed percentages match calculated values

### Requirement 4

**User Story:** As a system administrator, I want consistent percentage formatting across all metrics, so that the display is uniform and reliable.

#### Acceptance Criteria

1. WHEN THE Soul_Collector_CLI displays any percentage value, THE Soul_Collector_CLI SHALL format all percentages with consistent decimal precision
2. WHEN THE Soul_Collector_CLI shows progress bars, THE Soul_Collector_CLI SHALL ensure bar fill levels match the displayed percentage values
3. WHEN THE Soul_Collector_CLI outputs metrics in different formats (table, JSON, CSV), THE Soul_Collector_CLI SHALL maintain percentage accuracy across all formats
4. WHEN THE Soul_Collector_CLI displays memory, CPU, disk, and GPU percentages, THE Soul_Collector_CLI SHALL use the same calculation and formatting approach
