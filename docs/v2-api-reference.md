# Soul Collector V2 API Reference

## Overview

This document provides comprehensive API reference for Soul Collector V2 components, hooks, utilities, and backend enhancements.

## Table of Contents

- [V2 Components](#v2-components)
- [Layout System](#layout-system)
- [Enhanced Hooks](#enhanced-hooks)
- [Utility Functions](#utility-functions)
- [Backend API Changes](#backend-api-changes)
- [Type Definitions](#type-definitions)

## V2 Components

### WasmDashboardV2

Enhanced WASM dashboard with V2 improvements.

```typescript
import { WasmDashboardV2 } from "./components/v2";

// Usage
<WasmDashboardV2 />;
```

**Features:**

- Active network interface filtering
- Enhanced GPU temperature handling
- Compact layout system
- Improved responsive design

### BackendDashboardV2

Enhanced backend dashboard with full feature parity.

```typescript
import { BackendDashboardV2 } from "./components/v2";

// Usage
<BackendDashboardV2 />;
```

**Features:**

- Enhanced connection status system
- Top processes module
- Active network filtering
- Real-time WebSocket updates
- Compact layout system

### EnhancedWasmDashboard

Core enhanced WASM dashboard component.

```typescript
interface EnhancedWasmDashboardProps {
  /** Show CPU monitoring component */
  showCpu?: boolean;

  /** Show memory monitoring component */
  showMemory?: boolean;

  /** Show disk monitoring component */
  showDisk?: boolean;

  /** Show network monitoring component */
  showNetwork?: boolean;

  /** Show GPU monitoring component */
  showGpu?: boolean;

  /** Show system information component */
  showSystemInfo?: boolean;

  /** Enable compact layout */
  compactLayout?: boolean;

  /** Custom CSS class name */
  className?: string;

  /** Test ID for component testing */
  "data-testid"?: string;
}

// Usage
<EnhancedWasmDashboard
  showCpu={true}
  showMemory={true}
  showNetwork={true}
  compactLayout={true}
/>;
```

### EnhancedBackendDashboard

Core enhanced backend dashboard component.

```typescript
interface EnhancedBackendDashboardProps {
  /** Show diagnostic panel */
  showDiagnostics?: boolean;

  /** Show top processes module */
  showTopProcesses?: boolean;

  /** Show CPU monitoring component */
  showCpu?: boolean;

  /** Show memory monitoring component */
  showMemory?: boolean;

  /** Show disk monitoring component */
  showDisk?: boolean;

  /** Show network monitoring component */
  showNetwork?: boolean;

  /** Show GPU monitoring component */
  showGpu?: boolean;

  /** Show system information component */
  showSystemInfo?: boolean;

  /** WebSocket URL for backend connection */
  wsUrl?: string;

  /** Enable compact layout */
  compactLayout?: boolean;

  /** Custom CSS class name */
  className?: string;

  /** Test ID for component testing */
  "data-testid"?: string;
}

// Usage
<EnhancedBackendDashboard
  showDiagnostics={true}
  showTopProcesses={true}
  wsUrl="ws://localhost:8080/ws"
  compactLayout={true}
/>;
```

## Layout System

### V2Layout

Main layout component that prevents UI overlap and provides responsive design.

```typescript
interface V2LayoutProps {
  /** Header content (title, subtitle) */
  header: React.ReactNode;

  /** Mode navigation content */
  modeNavigation: React.ReactNode;

  /** Theme switcher content */
  themeSwitcher: React.ReactNode;

  /** Main dashboard content */
  children: React.ReactNode;

  /** Optional footer content */
  footer?: React.ReactNode;

  /** Test ID for component testing */
  "data-testid"?: string;
}

// Usage
<V2Layout
  header={<HeaderContent />}
  modeNavigation={<V2ModeNavigation mode="backend" version="v2" />}
  themeSwitcher={<ThemeSwitcher />}
  footer={<FooterContent />}
>
  <EnhancedBackendDashboard />
</V2Layout>;
```

**CSS Grid Areas:**

- `header`: Main title and subtitle area
- `mode-nav`: Mode indicator and navigation links
- `theme-switcher`: Theme switching controls
- `main`: Dashboard content area
- `footer`: Optional footer content

**Responsive Breakpoints:**

- Mobile: `< 768px`
- Tablet: `768px - 1024px`
- Desktop: `1024px - 1440px`
- Wide: `> 1440px`

### V2ModeNavigation

Enhanced mode navigation component.

```typescript
interface V2ModeNavigationProps {
  /** Current mode */
  mode: "wasm" | "backend";

  /** Current version */
  version: "v1" | "v2";

  /** Connection status for backend mode */
  connectionStatus?: "connected" | "disconnected" | "connecting" | "error";

  /** Connection status component for enhanced status display */
  connectionStatusComponent?: React.ReactNode;

  /** Test ID for component testing */
  "data-testid"?: string;
}

// Usage
<V2ModeNavigation
  mode="backend"
  version="v2"
  connectionStatus="connected"
  connectionStatusComponent={<EnhancedConnectionStatus />}
/>;
```

**Features:**

- Version badges for V2 components
- Animated connection indicators
- Responsive navigation links
- Enhanced status display

### CompactLayout

Utility component for compact spacing.

```typescript
interface CompactLayoutProps {
  /** Child components */
  children: React.ReactNode;

  /** Spacing level: 'tight' | 'normal' | 'loose' */
  spacing?: "tight" | "normal" | "loose";

  /** Custom CSS class name */
  className?: string;
}

// Usage
<CompactLayout spacing="tight">
  <MetricsGrid />
</CompactLayout>;
```

## Enhanced Components

### EnhancedConnectionStatus

Advanced connection status component with real-time updates.

```typescript
interface EnhancedConnectionStatusProps {
  /** WebSocket connection state */
  isConnected: boolean;

  /** Connection attempt in progress */
  isConnecting: boolean;

  /** Timestamp of last data update */
  lastDataUpdate?: number;

  /** Whether any data has been received */
  hasReceivedData: boolean;

  /** Connection error if any */
  error?: Error;

  /** Show detailed status information */
  showDetails?: boolean;

  /** Custom CSS class name */
  className?: string;
}

// Usage
<EnhancedConnectionStatus
  isConnected={websocket.connected}
  isConnecting={websocket.connecting}
  lastDataUpdate={lastUpdateTimestamp}
  hasReceivedData={dataReceived}
  showDetails={true}
/>;
```

**Status States:**

- `online`: Connected and receiving fresh data
- `connected-no-data`: Connected but no recent data
- `connecting`: Connection attempt in progress
- `offline`: Not connected
- `error`: Connection failed with error

### EnhancedGpuMonitor

GPU monitor with conditional temperature display.

```typescript
interface EnhancedGpuMonitorProps {
  /** GPU data from metrics */
  data?: GpuMetrics;

  /** Force show temperature even if 0 */
  forceShowTemperature?: boolean;

  /** Show power usage if available */
  showPowerUsage?: boolean;

  /** Show clock speed if available */
  showClockSpeed?: boolean;

  /** Custom CSS class name */
  className?: string;
}

// Usage
<EnhancedGpuMonitor
  data={gpuMetrics}
  showPowerUsage={true}
  showClockSpeed={true}
/>;
```

**Display Logic:**

- Temperature shown only if `temperature > 0` and not null
- Power usage shown only if available and > 0
- Clock speed shown only if available and > 0
- Graceful fallback when metrics unavailable

### ActiveNetworkDisplay

Network display with active interface filtering.

```typescript
interface ActiveNetworkDisplayProps {
  /** Network interface data */
  interfaces: NetworkInterface[];

  /** Show only interfaces with active traffic */
  showOnlyActive?: boolean;

  /** Fallback interfaces when no active traffic */
  fallbackInterfaces?: string[];

  /** Minimum traffic threshold in bytes */
  minimumTrafficThreshold?: number;

  /** Custom CSS class name */
  className?: string;
}

// Usage
<ActiveNetworkDisplay
  interfaces={networkInterfaces}
  showOnlyActive={true}
  fallbackInterfaces={["en0", "eth0"]}
  minimumTrafficThreshold={1024}
/>;
```

**Filtering Logic:**

1. Filter interfaces with `bytesReceived > 0` OR `bytesTransmitted > 0`
2. If no active interfaces, use first available fallback interface
3. If no fallback available, show first interface in list

### TopProcesses

Process monitoring component for backend mode.

```typescript
interface TopProcessesProps {
  /** Maximum number of processes to display */
  maxProcesses?: number;

  /** Sorting method */
  sortBy?: "cpu" | "memory" | "combined";

  /** Refresh interval in milliseconds */
  refreshInterval?: number;

  /** Show process controls */
  showControls?: boolean;

  /** Custom CSS class name */
  className?: string;
}

// Usage
<TopProcesses
  maxProcesses={10}
  sortBy="combined"
  refreshInterval={2000}
  showControls={true}
/>;
```

**Sorting Algorithm:**

- `combined`: CPU usage (70%) + Memory usage (30%)
- `cpu`: CPU usage percentage
- `memory`: Memory usage percentage

## Enhanced Hooks

### useTopProcesses

Hook for managing process data in backend mode.

```typescript
interface UseTopProcessesOptions {
  /** Maximum number of processes */
  maxProcesses?: number;

  /** Sorting method */
  sortBy?: "cpu" | "memory" | "combined";

  /** Refresh interval in milliseconds */
  refreshInterval?: number;

  /** Enable automatic fetching */
  enabled?: boolean;
}

interface UseTopProcessesReturn {
  /** Process data array */
  processes: ProcessMetric[];

  /** Loading state */
  isLoading: boolean;

  /** Error state */
  error: Error | null;

  /** Last update timestamp */
  lastUpdate: number | null;

  /** Manually refresh data */
  refresh: () => Promise<void>;

  /** Clear error state */
  clearError: () => void;
}

// Usage
const { processes, isLoading, error, lastUpdate, refresh, clearError } =
  useTopProcesses({
    maxProcesses: 10,
    sortBy: "combined",
    refreshInterval: 2000,
    enabled: true,
  });
```

### useActiveNetworkFiltering

Hook for network interface filtering logic.

```typescript
interface UseActiveNetworkFilteringOptions {
  /** Network interfaces to filter */
  interfaces: NetworkInterface[];

  /** Show only active interfaces */
  showOnlyActive?: boolean;

  /** Fallback interface names */
  fallbackInterfaces?: string[];

  /** Minimum traffic threshold */
  minimumTrafficThreshold?: number;
}

interface UseActiveNetworkFilteringReturn {
  /** Filtered interfaces */
  filteredInterfaces: NetworkInterface[];

  /** Active interface count */
  activeCount: number;

  /** Whether fallback was used */
  usingFallback: boolean;

  /** Filter configuration */
  filterConfig: NetworkFilterConfig;
}

// Usage
const { filteredInterfaces, activeCount, usingFallback, filterConfig } =
  useActiveNetworkFiltering({
    interfaces: networkData,
    showOnlyActive: true,
    fallbackInterfaces: ["en0", "eth0"],
    minimumTrafficThreshold: 1024,
  });
```

### useEnhancedConnectionStatus

Hook for managing enhanced connection status.

```typescript
interface UseEnhancedConnectionStatusOptions {
  /** WebSocket instance */
  websocket?: WebSocket;

  /** Data freshness threshold in milliseconds */
  freshnessThreshold?: number;

  /** Connection timeout in milliseconds */
  connectionTimeout?: number;
}

interface UseEnhancedConnectionStatusReturn {
  /** Current connection status */
  status: ConnectionStatus;

  /** Human-readable status text */
  statusText: string;

  /** Status indicator color */
  indicatorColor: string;

  /** Last data update timestamp */
  lastDataUpdate: number | null;

  /** Time since last update in milliseconds */
  timeSinceUpdate: number | null;

  /** Whether data is considered stale */
  isDataStale: boolean;
}

// Usage
const {
  status,
  statusText,
  indicatorColor,
  lastDataUpdate,
  timeSinceUpdate,
  isDataStale,
} = useEnhancedConnectionStatus({
  websocket: wsConnection,
  freshnessThreshold: 5000,
  connectionTimeout: 10000,
});
```

## Utility Functions

### Network Filtering Utilities

```typescript
/**
 * Filter network interfaces by active traffic
 */
function filterActiveInterfaces(
  interfaces: NetworkInterface[],
  options?: {
    minimumTraffic?: number;
    fallbackInterfaces?: string[];
  }
): NetworkInterface[];

/**
 * Calculate network traffic score
 */
function calculateTrafficScore(interface: NetworkInterface): number;

/**
 * Check if interface has active traffic
 */
function hasActiveTraffic(
  interface: NetworkInterface,
  threshold?: number
): boolean;
```

### GPU Data Utilities

```typescript
/**
 * Transform GPU data for display
 */
function transformGpuData(gpuData: GpuMetrics | null): GpuDisplayData;

/**
 * Check if GPU temperature should be displayed
 */
function shouldShowTemperature(temperature: number | null): boolean;

/**
 * Format GPU metrics for display
 */
function formatGpuMetrics(gpu: GpuMetrics): FormattedGpuMetrics;
```

### Process Data Utilities

```typescript
/**
 * Sort processes by resource usage
 */
function sortProcesses(
  processes: ProcessMetric[],
  sortBy: "cpu" | "memory" | "combined"
): ProcessMetric[];

/**
 * Calculate combined resource score
 */
function calculateResourceScore(
  process: ProcessMetric,
  totalMemory: number
): number;

/**
 * Format process data for display
 */
function formatProcessData(process: ProcessMetric): FormattedProcessData;
```

## Backend API Changes

### Enhanced WebSocket Response

```typescript
interface EnhancedMetricsResponse {
  // Existing fields
  timestamp: number;
  cpu_usage: number[];
  memory: MemoryMetrics;
  disk: DiskMetrics[];
  network: NetworkMetrics[];
  gpu: GpuMetrics | null;
  system_info: SystemInfo;

  // V2 additions
  processes: ProcessMetric[];
  connection_metadata: ConnectionMetadata;
}

interface ConnectionMetadata {
  server_version: string;
  data_freshness: number; // ms since collection
  collection_time: number; // ms to collect data
  supported_features: string[];
}

interface ProcessMetric {
  pid: number;
  name: string;
  cpu_usage: number;
  memory_usage: number;
  disk_usage: {
    read_bytes: number;
    write_bytes: number;
  };
  start_time: number;
  status: string;
}
```

### New REST Endpoints

```typescript
// Get process data
GET /api/metrics/processes
Response: ProcessMetric[]

// Get connection metadata
GET /api/metadata
Response: ConnectionMetadata

// Health check with version info
GET /api/health
Response: {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptime: number;
  features: string[];
}
```

## Type Definitions

### Core V2 Types

```typescript
type ConnectionStatus =
  | "online"
  | "connected-no-data"
  | "connecting"
  | "offline"
  | "error";

type ComponentVersion = "v1" | "v2";

type DashboardMode = "wasm" | "backend";

interface V2ThemeConfig extends ThemeConfig {
  spacing: {
    v1: SpacingConfig;
    v2: CompactSpacingConfig;
  };
  layout: {
    gridGap: string;
    componentGap: string;
    cardPadding: string;
  };
}

interface CompactSpacingConfig {
  small: string;
  medium: string;
  large: string;
  componentGap: string;
  cardPadding: string;
}
```

### Enhanced Component Props

```typescript
interface EnhancedComponentProps {
  /** Component version */
  version?: ComponentVersion;

  /** Enable compact layout */
  compactLayout?: boolean;

  /** Show enhanced features */
  showEnhancements?: boolean;

  /** Custom theme overrides */
  themeOverrides?: Partial<V2ThemeConfig>;
}
```

### Network Interface Types

```typescript
interface NetworkInterface {
  name: string;
  bytes_received: number;
  bytes_transmitted: number;
  is_up: boolean;
  // V2 additions
  has_traffic: boolean;
  traffic_score: number;
  is_active: boolean;
}

interface NetworkFilterConfig {
  show_only_active: boolean;
  fallback_interfaces: string[];
  minimum_traffic_threshold: number;
}
```

### Process Types

```typescript
interface ProcessMetric {
  pid: number;
  name: string;
  cpu_usage: number;
  memory_usage: number;
  disk_usage: {
    read_bytes: number;
    write_bytes: number;
  };
  start_time: number;
  status: "running" | "sleeping" | "stopped" | "zombie";
}

interface FormattedProcessData {
  pid: string;
  name: string;
  cpu_usage: string;
  memory_usage: string;
  status: string;
  resource_score: number;
}
```

## CSS Custom Properties

### V2 Spacing Variables

```css
:root {
  /* V1 Spacing (preserved) */
  --spacing-v1-small: 8px;
  --spacing-v1-medium: 16px;
  --spacing-v1-large: 24px;
  --spacing-v1-componentGap: 16px;
  --spacing-v1-cardPadding: 20px;

  /* V2 Compact Spacing */
  --spacing-v2-small: 6px;
  --spacing-v2-medium: 12px;
  --spacing-v2-large: 18px;
  --spacing-v2-componentGap: 12px;
  --spacing-v2-cardPadding: 14px;

  /* Layout Variables */
  --layout-gridGap: var(--spacing-v2-componentGap);
  --layout-cardPadding: var(--spacing-v2-cardPadding);
}
```

### V2 Layout Grid Areas

```css
.v2-layout-container {
  display: grid;
  grid-template-areas:
    "mode-nav header theme-switcher"
    "main main main"
    "footer footer footer";
  grid-template-rows: auto 1fr auto;
  grid-template-columns: auto 1fr auto;
  gap: var(--layout-gridGap);
}

.v2-header {
  grid-area: header;
}
.v2-mode-nav {
  grid-area: mode-nav;
}
.v2-theme-switcher {
  grid-area: theme-switcher;
}
.v2-main {
  grid-area: main;
}
.v2-footer {
  grid-area: footer;
}
```

## Migration Helpers

### Component Version Detection

```typescript
/**
 * Detect component version from route
 */
function getComponentVersion(): ComponentVersion {
  const path = window.location.pathname;
  return path.includes("/v1") ? "v1" : "v2";
}

/**
 * Check if V2 features are available
 */
function hasV2Features(): boolean {
  return getComponentVersion() === "v2";
}

/**
 * Get appropriate component for version
 */
function getVersionedComponent<T>(v1Component: T, v2Component: T): T {
  return hasV2Features() ? v2Component : v1Component;
}
```

### Backward Compatibility

```typescript
/**
 * Legacy prop adapter for V2 components
 */
function adaptLegacyProps<T extends Record<string, any>>(
  props: T
): T & EnhancedComponentProps {
  return {
    ...props,
    version: getComponentVersion(),
    compactLayout: hasV2Features(),
    showEnhancements: hasV2Features(),
  };
}
```

---

_This API reference covers all V2 enhancements and provides comprehensive documentation for developers working with Soul Collector V2 components and features._
