# Soul Collector V2 Upgrade Design

## Overview

The Soul Collector V2 upgrade implements a comprehensive enhancement to the existing web application while preserving backward compatibility. The design focuses on creating a robust versioning system, fixing critical bugs, adding missing features, and improving user experience through better UI density and layout management.

## Architecture

### Versioning Strategy

The application will implement a route-based versioning system that preserves the existing v1 functionality while introducing v2 enhancements:

```
Current Routes (V1):
- / → WASM Mode Dashboard
- /full-soul → Backend Mode Dashboard

New Routes (V2):
- /wasm/v1 → Preserved V1 WASM Mode
- /full-soul/v1 → Preserved V1 Backend Mode
- /wasm/v2 → Enhanced V2 WASM Mode
- /full-soul/v2 → Enhanced V2 Backend Mode
- / → Redirect to /wasm/v2 (default)
- /full-soul → Redirect to /full-soul/v2 (default)
```

### Component Architecture

The design follows a component-based architecture with clear separation between v1 and v2 implementations:

```
src/
├── components/
│   ├── v1/ (preserved existing components)
│   │   ├── WasmDashboard.tsx
│   │   └── BackendDashboard.tsx
│   ├── v2/ (new enhanced components)
│   │   ├── WasmDashboardV2.tsx
│   │   ├── BackendDashboardV2.tsx
│   │   ├── TopProcesses/
│   │   └── EnhancedNetworkDisplay/
│   └── shared/ (common components used by both versions)
├── hooks/
│   ├── v2/
│   │   ├── useActiveNetworkFiltering.ts
│   │   ├── useTopProcesses.ts
│   │   └── useEnhancedConnectionStatus.ts
└── utils/
    └── v2/
        ├── networkFiltering.ts
        └── processDataTransform.ts
```

## Components and Interfaces

### 1. Enhanced Connection Status System

**Component:** `EnhancedConnectionStatus`

**Interface:**

```typescript
interface ConnectionStatusProps {
  isConnected: boolean;
  isConnecting: boolean;
  lastDataUpdate?: number;
  hasReceivedData: boolean;
  error?: Error;
}

interface ConnectionState {
  status: "online" | "connected-no-data" | "connecting" | "offline" | "error";
  displayText: string;
  lastUpdate?: string;
  indicator: "green" | "yellow" | "red" | "gray";
}
```

**Logic:**

- Online: Connected AND receiving data (lastDataUpdate within 5 seconds)
- Connected-No-Data: Connected BUT no recent data (lastDataUpdate > 5 seconds)
- Connecting: Connection attempt in progress
- Offline: Not connected
- Error: Connection failed with error

### 2. GPU Temperature Resolution System

**Component:** `EnhancedGpuMonitor`

**Interface:**

```typescript
interface GpuData {
  name: string;
  utilization: number;
  memoryUsed: number;
  memoryTotal: number;
  temperature: number | null;
  powerUsage?: number | null;
  clockSpeed?: number | null;
}

interface GpuDisplayConfig {
  showTemperature: boolean;
  showPowerUsage: boolean;
  showClockSpeed: boolean;
}
```

**Logic:**

- If `temperature !== null && temperature > 0`: Display temperature
- If `temperature === null || temperature === 0`: Hide temperature metric entirely
- Apply same logic to other optional metrics (power, clock speed)

### 3. Active Network Interface Filtering

**Component:** `ActiveNetworkDisplay`

**Interface:**

```typescript
interface NetworkInterface {
  name: string;
  bytesReceived: number;
  bytesTransmitted: number;
  isUp: boolean;
  // ... other properties
}

interface NetworkFilterConfig {
  showOnlyActive: boolean;
  fallbackInterfaces: string[]; // ['en0', 'eth0']
  minimumTrafficThreshold: number; // bytes
}
```

**Filtering Logic:**

```typescript
const filterActiveInterfaces = (
  interfaces: NetworkInterface[]
): NetworkInterface[] => {
  // Step 1: Filter interfaces with traffic
  const activeInterfaces = interfaces.filter(
    (iface) => iface.bytesReceived > 0 || iface.bytesTransmitted > 0
  );

  // Step 2: If no active interfaces, use fallback
  if (activeInterfaces.length === 0) {
    const fallback = interfaces.find(
      (iface) => ["en0", "eth0"].includes(iface.name) && iface.isUp
    );
    return fallback ? [fallback] : interfaces.slice(0, 1);
  }

  return activeInterfaces;
};
```

### 4. Top Processes Module

**Component:** `TopProcessesModule`

**Interface:**

```typescript
interface ProcessMetric {
  pid: number;
  name: string;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: {
    readBytes: number;
    writeBytes: number;
  };
  startTime: number;
  status: string;
}

interface TopProcessesProps {
  maxProcesses?: number; // default: 10
  sortBy?: "cpu" | "memory" | "combined"; // default: 'combined'
  refreshInterval?: number; // default: 2000ms
}
```

**Sorting Logic:**

```typescript
const calculateProcessScore = (process: ProcessMetric): number => {
  // Weighted score: CPU usage (70%) + Memory usage (30%)
  const memoryPercentage = (process.memoryUsage / totalSystemMemory) * 100;
  return process.cpuUsage * 0.7 + memoryPercentage * 0.3;
};
```

### 5. Enhanced Layout System

**Component:** `CompactLayout`

**Design Principles:**

- Reduce padding/margins by 25-30%
- Increase information density without sacrificing readability
- Use CSS Grid for precise control
- Implement responsive breakpoints

**CSS Variables:**

```css
:root {
  /* V1 Spacing */
  --spacing-v1-small: 8px;
  --spacing-v1-medium: 16px;
  --spacing-v1-large: 24px;

  /* V2 Compact Spacing */
  --spacing-v2-small: 6px;
  --spacing-v2-medium: 12px;
  --spacing-v2-large: 18px;

  /* Component Spacing */
  --component-gap-v1: 16px;
  --component-gap-v2: 12px;

  --card-padding-v1: 20px;
  --card-padding-v2: 14px;
}
```

## Data Models

### Enhanced Backend Metrics Response

```typescript
interface BackendMetricsV2 {
  // Existing fields
  timestamp: number;
  cpu_usage: number[];
  memory: MemoryMetrics;
  disk: DiskMetrics[];
  network: NetworkMetrics[];
  gpu: GpuMetrics | null;
  system_info: SystemInfo;

  // New V2 fields
  processes: ProcessMetric[];
  connection_metadata: {
    server_version: string;
    data_freshness: number; // ms since collection
    collection_time: number; // ms to collect data
  };
}
```

### Network Interface Enhancement

```typescript
interface NetworkMetricsV2 extends NetworkMetrics {
  // Add computed fields for filtering
  hasTraffic: boolean;
  trafficScore: number; // bytes_received + bytes_transmitted
  isActive: boolean; // derived from traffic and up status
}
```

## Error Handling

### Connection Status Error States

1. **WebSocket Connection Errors**

   - Network unreachable
   - Server not responding
   - Authentication failures
   - Protocol version mismatches

2. **Data Reception Errors**

   - Malformed JSON responses
   - Missing required fields
   - Data validation failures
   - Timeout errors

3. **Component-Level Error Handling**
   - Graceful degradation for missing data
   - Error boundaries for component failures
   - User-friendly error messages
   - Retry mechanisms with exponential backoff

### GPU Data Error Handling

```typescript
const handleGpuData = (gpuData: GpuMetrics | null): GpuDisplayData => {
  if (!gpuData) {
    return { showGpu: false, reason: "No GPU data available" };
  }

  return {
    showGpu: true,
    name: gpuData.name,
    utilization: gpuData.utilization,
    memory: {
      used: gpuData.memory_used,
      total: gpuData.memory_total,
    },
    temperature:
      gpuData.temperature !== null && gpuData.temperature > 0
        ? gpuData.temperature
        : undefined,
  };
};
```

## Testing Strategy

### Unit Testing

1. **Component Testing**

   - Connection status logic
   - Network interface filtering
   - Process data sorting
   - GPU data handling

2. **Hook Testing**

   - Custom hooks for data fetching
   - State management logic
   - Error handling scenarios

3. **Utility Function Testing**
   - Data transformation functions
   - Filtering algorithms
   - Sorting logic

### Integration Testing

1. **Route Testing**

   - V1 route preservation
   - V2 route functionality
   - Redirect behavior

2. **WebSocket Integration**

   - Connection establishment
   - Data reception
   - Error recovery
   - Reconnection logic

3. **Cross-Component Communication**
   - Data flow between components
   - State synchronization
   - Event handling

### Visual Regression Testing

1. **Layout Testing**

   - UI element positioning
   - Responsive behavior
   - Overlap detection

2. **Theme Consistency**
   - CRT effects preservation
   - Color scheme application
   - Typography consistency

### Performance Testing

1. **Rendering Performance**

   - Component render times
   - Memory usage optimization
   - Update frequency impact

2. **Data Processing Performance**
   - Large dataset handling
   - Real-time update efficiency
   - Network filtering performance

## Implementation Phases

### Phase 1: Foundation (Versioning & Routing)

- Implement route-based versioning
- Preserve existing v1 components
- Create v2 component structure
- Set up build and deployment pipeline

### Phase 2: Bug Fixes

- Fix connection status logic
- Implement GPU temperature handling
- Resolve UI overlap issues
- Add comprehensive error handling

### Phase 3: Feature Additions

- Implement active network filtering
- Create Top Processes module
- Add backend data enhancements
- Integrate new components

### Phase 4: UX Improvements

- Implement compact layout system
- Optimize spacing and density
- Enhance responsive design
- Performance optimizations

### Phase 5: Testing & Polish

- Comprehensive testing suite
- Visual regression testing
- Performance optimization
- Documentation updates

This design provides a solid foundation for implementing all the required v2 enhancements while maintaining backward compatibility and ensuring a smooth user experience.
