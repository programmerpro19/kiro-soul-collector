# Soul Collector V2 Migration Guide

## Overview

Soul Collector V2 introduces significant enhancements to the web interface while preserving full backward compatibility with V1. This guide covers the new features, improvements, and migration path from V1 to V2.

## What's New in V2

### 🚀 Major Enhancements

#### 1. Versioned Routing System

- **V1 Routes Preserved**: `/wasm/v1` and `/full-soul/v1` maintain original functionality
- **V2 Routes Added**: `/wasm/v2` and `/full-soul/v2` with enhanced features
- **Default Redirects**: Legacy routes (`/` and `/full-soul`) now redirect to V2 versions
- **Seamless Navigation**: Switch between versions using the enhanced navigation system

#### 2. Enhanced Connection Status System

- **Real-time Status**: Accurate server connection monitoring with live updates
- **Status Differentiation**: Clear distinction between connected, connected-no-data, connecting, offline, and error states
- **Data Freshness Tracking**: Last update timestamps and data staleness indicators
- **Visual Indicators**: Color-coded status with animated connection indicators

#### 3. GPU Temperature Data Resolution

- **Conditional Display**: Temperature shown only when valid data is available (> 0°C)
- **Clean Interface**: No more misleading "0°C" displays when temperature data is unavailable
- **Optional Metrics**: Consistent handling for power usage and clock speed metrics
- **Cross-platform Compatibility**: Works correctly with both WASM and backend data sources

#### 4. UI Element Overlap Resolution

- **CSS Grid Layout**: Modern layout system prevents component overlap
- **Responsive Design**: Adaptive layout across all screen sizes
- **Z-index Management**: Proper layering of UI components
- **Mobile Optimization**: Enhanced mobile and tablet experience

#### 5. Active Network Interface Filtering

- **Traffic-based Filtering**: Shows only interfaces with active traffic (bytes > 0)
- **Smart Fallbacks**: Defaults to en0/eth0 when no active traffic detected
- **Real-time Updates**: Dynamic filtering as traffic patterns change
- **CLI Parity**: Matches the filtering behavior of the CLI tool

#### 6. Top Processes Module (Backend Mode Only)

- **Resource Monitoring**: Displays PID, name, CPU usage, and memory usage
- **Smart Sorting**: Processes sorted by combined resource consumption (CPU 70% + Memory 30%)
- **Real-time Updates**: Live process data with configurable refresh intervals
- **Top 10 Display**: Shows most resource-intensive processes by default

#### 7. Enhanced UI Density

- **Compact Layout**: 25-30% reduction in padding and margins
- **Information Dense**: More data visible without scrolling
- **Crisp Design**: Tighter spacing while maintaining readability
- **Consistent Spacing**: Unified spacing system across all components

## Migration Path

### For End Users

#### Immediate Benefits (No Action Required)

- **Automatic Redirect**: Existing bookmarks automatically redirect to V2
- **Enhanced Experience**: Improved UI, better connection status, and bug fixes
- **Backward Compatibility**: V1 versions remain accessible if needed

#### Optional Actions

1. **Update Bookmarks**: Change bookmarks to use explicit V2 routes

   - Old: `http://localhost:3000/` → New: `http://localhost:3000/wasm/v2`
   - Old: `http://localhost:8080/full-soul` → New: `http://localhost:8080/full-soul/v2`

2. **Explore New Features**: Try the enhanced backend mode with top processes
3. **Test Network Filtering**: Observe active network interface filtering in action

### For Developers

#### Component Updates

```typescript
// V1 Component Usage (Still Supported)
import { WasmDashboardV1, BackendDashboardV1 } from "./components/v1";

// V2 Component Usage (Recommended)
import { WasmDashboardV2, BackendDashboardV2 } from "./components/v2";
import { V2Layout, V2ModeNavigation } from "./components/layout";
```

#### New Layout System

```typescript
// V2 Layout prevents overlap and provides responsive design
<V2Layout
  header={<HeaderContent />}
  modeNavigation={<V2ModeNavigation mode="backend" version="v2" />}
  themeSwitcher={<ThemeSwitcher />}
>
  <EnhancedBackendDashboard />
</V2Layout>
```

#### Enhanced Components

```typescript
// Enhanced GPU Monitor with conditional temperature display
<EnhancedGpuMonitor
  showTemperature={gpuData.temperature > 0}
  data={gpuData}
/>

// Active Network Display with traffic filtering
<ActiveNetworkDisplay
  interfaces={networkInterfaces}
  showOnlyActive={true}
  fallbackInterfaces={['en0', 'eth0']}
/>

// Top Processes (Backend mode only)
<TopProcesses
  maxProcesses={10}
  sortBy="combined"
  refreshInterval={2000}
/>
```

## Feature Comparison

| Feature                | V1                           | V2                                          |
| ---------------------- | ---------------------------- | ------------------------------------------- |
| **Routing**            | Fixed routes                 | Versioned routing system                    |
| **Connection Status**  | Basic connected/disconnected | Enhanced 5-state system with timestamps     |
| **GPU Temperature**    | Shows "0°C" when unavailable | Conditional display, hides when unavailable |
| **Layout System**      | Basic flexbox                | CSS Grid with overlap prevention            |
| **Network Filtering**  | Shows all interfaces         | Active traffic filtering with fallbacks     |
| **Process Monitoring** | Not available                | Top processes with resource sorting         |
| **UI Density**         | Standard spacing             | Compact layout (25-30% reduction)           |
| **Mobile Support**     | Basic responsive             | Enhanced mobile optimization                |
| **Backend Features**   | Limited                      | Full feature parity with CLI                |

## Technical Architecture

### V2 Component Structure

```
components/
├── v1/                    # Preserved V1 components
│   ├── WasmDashboard.tsx
│   └── BackendDashboard.tsx
├── v2/                    # Enhanced V2 components
│   ├── WasmDashboardV2.tsx
│   ├── BackendDashboardV2.tsx
│   ├── EnhancedWasmDashboard.tsx
│   └── EnhancedBackendDashboard.tsx
├── layout/                # V2 Layout system
│   ├── V2Layout.tsx
│   ├── V2ModeNavigation.tsx
│   └── CompactLayout.tsx
├── connection/            # Enhanced connection status
│   └── EnhancedConnectionStatus.tsx
├── metrics/
│   ├── gpu-monitor/
│   │   └── enhanced-gpu-monitor.tsx
│   └── network-display/
│       └── ActiveNetworkDisplay.tsx
└── process/
    └── top-processes/
        ├── top-processes.tsx
        └── top-processes.styles.ts
```

### Routing Architecture

```typescript
// App.tsx routing structure
<Routes>
  {/* V2 Routes (Default) */}
  <Route path="/wasm/v2" element={<WasmDashboardV2 />} />
  <Route path="/full-soul/v2" element={<BackendDashboardV2 />} />

  {/* V1 Routes (Preserved) */}
  <Route path="/wasm/v1" element={<WasmDashboardV1 />} />
  <Route path="/full-soul/v1" element={<BackendDashboardV1 />} />

  {/* Legacy Redirects */}
  <Route path="/" element={<Navigate to="/wasm/v2" replace />} />
  <Route path="/full-soul" element={<Navigate to="/full-soul/v2" replace />} />
</Routes>
```

## Backend Server Enhancements

### Process Data API

The soul-web-server now includes process metrics in WebSocket responses:

```json
{
  "timestamp": 1699123456789,
  "cpu_usage": [12.5, 8.3, 15.2, 6.1],
  "memory": { "total": 16777216, "used": 8388608 },
  "processes": [
    {
      "pid": 1234,
      "name": "chrome",
      "cpu_usage": 15.2,
      "memory_usage": 524288,
      "status": "running"
    }
  ],
  "connection_metadata": {
    "server_version": "1.0.0",
    "data_freshness": 150,
    "collection_time": 45
  }
}
```

### Connection Metadata

Enhanced WebSocket protocol includes:

- **Data Freshness**: Milliseconds since data collection
- **Server Version**: Backend server version information
- **Collection Timing**: Time taken to collect metrics

## Performance Improvements

### Bundle Size Optimization

- **V2 Components**: Lazy-loaded to reduce initial bundle size
- **Code Splitting**: Separate chunks for V1 and V2 components
- **Tree Shaking**: Unused V1 components excluded when using V2 only

### Runtime Performance

- **Compact Layout**: Reduced DOM complexity with CSS Grid
- **Efficient Filtering**: Optimized network interface filtering algorithms
- **Smart Updates**: Process data updates only when visible
- **Memory Management**: Improved cleanup for component unmounting

## Testing and Validation

### Automated Tests

- **Route Testing**: All V1 and V2 routes tested for proper rendering
- **Component Testing**: Enhanced components tested for new functionality
- **Integration Testing**: V1/V2 compatibility and data flow validation
- **Visual Regression**: Layout and styling consistency across versions

### Manual Testing Checklist

- [ ] V1 routes still work and display original functionality
- [ ] V2 routes show enhanced features and improvements
- [ ] Legacy route redirects work correctly
- [ ] Theme switching works in both V1 and V2
- [ ] Connection status accurately reflects server state
- [ ] GPU temperature displays correctly (or hides when unavailable)
- [ ] Network filtering shows only active interfaces
- [ ] Top processes display in backend V2 mode
- [ ] Layout prevents overlap on all screen sizes
- [ ] Mobile experience is improved in V2

## Troubleshooting

### Common Issues

#### V1 Components Not Loading

- **Cause**: Missing V1 component imports
- **Solution**: Ensure V1 components are properly imported and exported

#### V2 Features Not Working

- **Cause**: Backend server not updated or WebSocket connection issues
- **Solution**: Update soul-web-server and verify WebSocket connectivity

#### Layout Overlap Issues

- **Cause**: CSS conflicts between V1 and V2 styling
- **Solution**: Use V2Layout component and avoid mixing V1/V2 components

#### Process Data Not Showing

- **Cause**: Backend mode not active or server doesn't support process data
- **Solution**: Ensure using `/full-soul/v2` route and updated backend server

### Debug Information

```typescript
// Check current version and route
console.log("Current route:", window.location.pathname);
console.log("Component version:", componentVersion);

// Verify backend connection
console.log("WebSocket state:", websocket.readyState);
console.log("Last data update:", lastUpdateTimestamp);

// Check feature availability
console.log("Process data available:", hasProcessData);
console.log("GPU temperature available:", gpuData?.temperature > 0);
```

## Future Enhancements

### Planned V2.1 Features

- **Custom Dashboard Layouts**: User-configurable component arrangement
- **Historical Data**: Trend analysis and data persistence
- **Advanced Filtering**: Custom network interface and process filters
- **Export Enhancements**: Additional export formats and scheduling

### V3 Roadmap

- **Real-time Alerts**: Email and webhook notifications
- **Multi-server Monitoring**: Monitor multiple systems from one interface
- **Advanced Analytics**: Performance profiling and bottleneck analysis
- **Plugin System**: Extensible architecture for custom metrics

## Support and Resources

### Documentation

- [V2 API Reference](./v2-api-reference.md)
- [Component Library](./v2-component-library.md)
- [Development Guide](./v2-development-guide.md)

### Getting Help

- **GitHub Issues**: Report bugs and request features
- **Discussions**: Community support and questions
- **Documentation**: Comprehensive guides and examples

---

_Soul Collector V2 represents a significant evolution in system monitoring interfaces, providing enhanced functionality while maintaining the beloved retro-CRT aesthetic and ensuring complete backward compatibility._
