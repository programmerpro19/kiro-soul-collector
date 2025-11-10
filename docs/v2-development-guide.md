# Soul Collector V2 Development Guide

## Overview

This guide provides comprehensive information for developers working with Soul Collector V2, including setup, development workflows, testing strategies, and best practices.

## Table of Contents

- [Development Environment Setup](#development-environment-setup)
- [V2 Architecture Overview](#v2-architecture-overview)
- [Component Development](#component-development)
- [Layout System](#layout-system)
- [State Management](#state-management)
- [Testing Strategies](#testing-strategies)
- [Performance Optimization](#performance-optimization)
- [Deployment Considerations](#deployment-considerations)

## Development Environment Setup

### Prerequisites

```bash
# Required versions
Node.js: 18.17.0+
npm: 9.0.0+
Rust: 1.70.0+ (for WASM compilation)
```

### Initial Setup

```bash
# Clone and setup the project
git clone <repository-url>
cd soul-collector

# Install dependencies for web interface
cd soul-collector-web
npm run install:all

# Build WASM module
npm run build:wasm:optimized

# Start development server
npm run dev:coordinated
```

### Development Scripts

```bash
# V2-specific development commands
npm run dev:v2              # Start V2 development mode
npm run build:v2            # Build V2 components only
npm run test:v2             # Run V2-specific tests
npm run lint:v2             # Lint V2 components

# Component generation
npm run generate:v2-component <ComponentName>  # Generate V2 component template
npm run generate:v2-hook <hookName>           # Generate V2 hook template
```

## V2 Architecture Overview

### Directory Structure

```
soul-collector-web/ui/src/
├── components/
│   ├── v1/                    # Preserved V1 components
│   │   ├── WasmDashboard.tsx
│   │   └── BackendDashboard.tsx
│   ├── v2/                    # V2 enhanced components
│   │   ├── WasmDashboardV2.tsx
│   │   ├── BackendDashboardV2.tsx
│   │   ├── EnhancedWasmDashboard.tsx
│   │   └── EnhancedBackendDashboard.tsx
│   ├── layout/                # V2 layout system
│   │   ├── V2Layout.tsx
│   │   ├── V2ModeNavigation.tsx
│   │   └── CompactLayout.tsx
│   ├── connection/            # Enhanced connection status
│   │   └── EnhancedConnectionStatus.tsx
│   ├── metrics/
│   │   ├── gpu-monitor/
│   │   │   └── enhanced-gpu-monitor.tsx
│   │   └── network-display/
│   │       └── ActiveNetworkDisplay.tsx
│   └── process/
│       └── top-processes/
│           ├── top-processes.tsx
│           └── top-processes.styles.ts
├── hooks/
│   ├── v2/                    # V2-specific hooks
│   │   ├── useTopProcesses.ts
│   │   ├── useActiveNetworkFiltering.ts
│   │   └── useEnhancedConnectionStatus.ts
│   └── useBackendMetrics.ts   # Enhanced for V2
├── utils/
│   ├── v2/                    # V2 utilities
│   │   ├── networkFiltering.ts
│   │   ├── processDataTransform.ts
│   │   └── gpuDataTransform.ts
│   └── percentage.ts
└── styles/
    ├── v2/                    # V2-specific styles
    │   ├── compact-spacing.ts
    │   └── layout-grid.ts
    └── responsive.ts          # Enhanced for V2
```

### Component Hierarchy

```
App
├── BrowserRouter
└── Routes
    ├── /wasm/v2 → WasmDashboardV2
    │   └── V2Layout
    │       ├── V2ModeNavigation
    │       ├── ThemeSwitcher
    │       └── EnhancedWasmDashboard
    │           ├── ConnectedCpuMonitor
    │           ├── ConnectedMemoryDisplay
    │           ├── ConnectedDiskMonitor
    │           ├── ActiveNetworkDisplay
    │           ├── EnhancedGpuMonitor
    │           └── ConnectedSystemInfo
    └── /full-soul/v2 → BackendDashboardV2
        └── V2Layout
            ├── V2ModeNavigation
            │   └── EnhancedConnectionStatus
            ├── ThemeSwitcher
            └── EnhancedBackendDashboard
                ├── ConnectedDiagnosticPanel
                ├── TopProcesses
                ├── ConnectedCpuMonitor
                ├── ConnectedMemoryDisplay
                ├── ConnectedDiskMonitor
                ├── ActiveNetworkDisplay
                ├── EnhancedGpuMonitor
                └── ConnectedSystemInfo
```

## Component Development

### Creating V2 Components

#### Component Template

```typescript
/**
 * [ComponentName] V2 Component
 *
 * Enhanced version with V2 improvements:
 * - [List specific V2 enhancements]
 * - [Additional features]
 * - [Performance improvements]
 */

import React from "react";
import styled from "styled-components";
import { useTheme } from "../themes";
import { ThemedProps } from "../../styles/styled-components";

/**
 * V2 Component Container with compact spacing
 */
const V2ComponentContainer = styled.div<ThemedProps>`
  /* Use V2 spacing variables */
  padding: var(--spacing-v2-cardPadding, 14px);
  gap: var(--spacing-v2-componentGap, 12px);

  /* V2 layout improvements */
  display: flex;
  flex-direction: column;

  /* CRT effects */
  background: ${(props) => props.theme.colors.background};
  border: 1px solid ${(props) => props.theme.colors.secondary};
  border-radius: 4px;

  /* Responsive design */
  @media (max-width: 768px) {
    padding: var(--spacing-v2-medium, 12px);
    gap: var(--spacing-v2-small, 6px);
  }
`;

/**
 * Component Props Interface
 */
export interface ComponentNameV2Props {
  /** V2-specific props */
  compactLayout?: boolean;
  showEnhancements?: boolean;

  /** Common props */
  className?: string;
  "data-testid"?: string;
}

/**
 * [ComponentName] V2 Component
 */
export const ComponentNameV2: React.FC<ComponentNameV2Props> = ({
  compactLayout = true,
  showEnhancements = true,
  className,
  "data-testid": testId,
}) => {
  const { themeConfig } = useTheme();

  return (
    <V2ComponentContainer
      className={className}
      data-testid={testId}
      theme={themeConfig}
    >
      {/* Component content */}
    </V2ComponentContainer>
  );
};

export default ComponentNameV2;
```

#### Enhanced Component Pattern

```typescript
/**
 * Enhanced [ComponentName] with V2 features
 */
import React from 'react';
import { ComponentNameV1 } from '../v1/ComponentName';
import { ComponentNameV2 } from './ComponentNameV2';
import { useComponentVersion } from '../../hooks/useComponentVersion';

export interface Enhanced[ComponentName]Props {
  /** Force specific version */
  version?: 'v1' | 'v2';

  /** V2-specific props */
  compactLayout?: boolean;
  showEnhancements?: boolean;

  /** Common props */
  [key: string]: any;
}

export const Enhanced[ComponentName]: React.FC<Enhanced[ComponentName]Props> = ({
  version,
  ...props
}) => {
  const detectedVersion = useComponentVersion();
  const componentVersion = version || detectedVersion;

  if (componentVersion === 'v1') {
    return <ComponentNameV1 {...props} />;
  }

  return <ComponentNameV2 {...props} />;
};
```

### V2 Hook Development

#### Hook Template

```typescript
/**
 * V2 Hook for [functionality]
 */
import { useState, useEffect, useCallback } from 'react';

export interface Use[HookName]Options {
  /** Hook-specific options */
  enabled?: boolean;
  refreshInterval?: number;

  /** V2 enhancements */
  compactMode?: boolean;
  enhancedFeatures?: boolean;
}

export interface Use[HookName]Return {
  /** Data */
  data: DataType | null;

  /** Loading state */
  isLoading: boolean;

  /** Error state */
  error: Error | null;

  /** V2 enhancements */
  lastUpdate: number | null;
  isStale: boolean;

  /** Actions */
  refresh: () => Promise<void>;
  clearError: () => void;
}

export const use[HookName] = (
  options: Use[HookName]Options = {}
): Use[HookName]Return => {
  const {
    enabled = true,
    refreshInterval = 2000,
    compactMode = true,
    enhancedFeatures = true,
  } = options;

  const [data, setData] = useState<DataType | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;

    try {
      setIsLoading(true);
      setError(null);

      // Fetch data logic
      const result = await fetchData();

      setData(result);
      setLastUpdate(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Auto-refresh logic
  useEffect(() => {
    if (!enabled || refreshInterval <= 0) return;

    const interval = setInterval(refresh, refreshInterval);
    return () => clearInterval(interval);
  }, [enabled, refreshInterval, refresh]);

  // Initial load
  useEffect(() => {
    if (enabled) {
      refresh();
    }
  }, [enabled, refresh]);

  // Calculate staleness
  const isStale = lastUpdate ? Date.now() - lastUpdate > refreshInterval * 2 : false;

  return {
    data,
    isLoading,
    error,
    lastUpdate,
    isStale,
    refresh,
    clearError,
  };
};
```

## Layout System

### V2Layout Usage

```typescript
/**
 * Using V2Layout in dashboard components
 */
import React from "react";
import { V2Layout, V2ModeNavigation } from "../layout";
import { ThemeSwitcher } from "../themes";
import { CRTHeading, CRTSubheading } from "../../styles/styled-components";

const DashboardV2: React.FC = () => {
  return (
    <V2Layout
      header={
        <>
          <CRTHeading>SOUL COLLECTOR V2</CRTHeading>
          <CRTSubheading>Enhanced System Monitoring</CRTSubheading>
        </>
      }
      modeNavigation={
        <V2ModeNavigation
          mode="backend"
          version="v2"
          connectionStatus="connected"
        />
      }
      themeSwitcher={<ThemeSwitcher />}
      footer={<div>© 2024 Soul Collector</div>}
    >
      {/* Dashboard content */}
      <EnhancedDashboardContent />
    </V2Layout>
  );
};
```

### Responsive Design Patterns

```typescript
/**
 * V2 responsive design utilities
 */
import { css } from "styled-components";

// V2 breakpoints
export const v2Breakpoints = {
  mobile: "768px",
  tablet: "1024px",
  desktop: "1440px",
  wide: "1920px",
};

// V2 media queries
export const v2Media = {
  mobile: `@media (max-width: ${v2Breakpoints.mobile})`,
  tablet: `@media (min-width: ${v2Breakpoints.mobile}) and (max-width: ${v2Breakpoints.tablet})`,
  desktop: `@media (min-width: ${v2Breakpoints.tablet}) and (max-width: ${v2Breakpoints.desktop})`,
  wide: `@media (min-width: ${v2Breakpoints.desktop})`,
};

// V2 responsive component pattern
const ResponsiveV2Component = styled.div`
  /* Mobile-first approach */
  padding: var(--spacing-v2-small);
  gap: var(--spacing-v2-small);

  ${v2Media.tablet} {
    padding: var(--spacing-v2-medium);
    gap: var(--spacing-v2-medium);
  }

  ${v2Media.desktop} {
    padding: var(--spacing-v2-large);
    gap: var(--spacing-v2-large);
  }

  ${v2Media.wide} {
    padding: var(--spacing-v2-large);
    gap: var(--spacing-v2-componentGap);
  }
`;
```

### Grid Layout Patterns

```typescript
/**
 * V2 CSS Grid patterns
 */
const V2MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: var(--spacing-v2-componentGap);

  /* Responsive grid adjustments */
  @media (max-width: 1200px) {
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: var(--spacing-v2-small);
  }
`;

const V2DashboardLayout = styled.div`
  display: grid;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
  grid-template-rows: auto 1fr auto;
  grid-template-columns: 250px 1fr;
  gap: var(--spacing-v2-componentGap);
  min-height: 100vh;

  /* Responsive layout */
  @media (max-width: 768px) {
    grid-template-areas:
      "header"
      "main"
      "sidebar"
      "footer";
    grid-template-columns: 1fr;
  }
`;
```

## State Management

### V2 Context Patterns

```typescript
/**
 * V2 Context for enhanced features
 */
import React, { createContext, useContext, useReducer } from "react";

interface V2State {
  version: "v1" | "v2";
  compactLayout: boolean;
  enhancedFeatures: boolean;
  connectionStatus: ConnectionStatus;
  lastUpdate: number | null;
}

type V2Action =
  | { type: "SET_VERSION"; payload: "v1" | "v2" }
  | { type: "TOGGLE_COMPACT_LAYOUT" }
  | { type: "TOGGLE_ENHANCED_FEATURES" }
  | { type: "UPDATE_CONNECTION_STATUS"; payload: ConnectionStatus }
  | { type: "SET_LAST_UPDATE"; payload: number };

const v2Reducer = (state: V2State, action: V2Action): V2State => {
  switch (action.type) {
    case "SET_VERSION":
      return { ...state, version: action.payload };
    case "TOGGLE_COMPACT_LAYOUT":
      return { ...state, compactLayout: !state.compactLayout };
    case "TOGGLE_ENHANCED_FEATURES":
      return { ...state, enhancedFeatures: !state.enhancedFeatures };
    case "UPDATE_CONNECTION_STATUS":
      return { ...state, connectionStatus: action.payload };
    case "SET_LAST_UPDATE":
      return { ...state, lastUpdate: action.payload };
    default:
      return state;
  }
};

const V2Context = createContext<{
  state: V2State;
  dispatch: React.Dispatch<V2Action>;
} | null>(null);

export const V2Provider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(v2Reducer, {
    version: "v2",
    compactLayout: true,
    enhancedFeatures: true,
    connectionStatus: "offline",
    lastUpdate: null,
  });

  return (
    <V2Context.Provider value={{ state, dispatch }}>
      {children}
    </V2Context.Provider>
  );
};

export const useV2Context = () => {
  const context = useContext(V2Context);
  if (!context) {
    throw new Error("useV2Context must be used within V2Provider");
  }
  return context;
};
```

### Enhanced Metrics Management

```typescript
/**
 * Enhanced metrics manager for V2
 */
import { useCallback, useEffect, useReducer } from "react";

interface EnhancedMetricsState {
  // Core metrics
  systemMetrics: SystemMetrics | null;
  processMetrics: ProcessMetric[];

  // V2 enhancements
  connectionMetadata: ConnectionMetadata | null;
  filteredNetworkInterfaces: NetworkInterface[];
  topProcesses: ProcessMetric[];

  // State management
  isLoading: boolean;
  error: Error | null;
  lastUpdate: number | null;
  isStale: boolean;
}

export const useEnhancedMetricsManager = (options: {
  refreshInterval?: number;
  maxProcesses?: number;
  enableFiltering?: boolean;
}) => {
  const [state, dispatch] = useReducer(enhancedMetricsReducer, initialState);

  const refreshMetrics = useCallback(async () => {
    try {
      dispatch({ type: "SET_LOADING", payload: true });

      // Fetch enhanced metrics with V2 features
      const [systemData, processData, metadata] = await Promise.all([
        fetchSystemMetrics(),
        fetchProcessMetrics(),
        fetchConnectionMetadata(),
      ]);

      // Apply V2 enhancements
      const filteredInterfaces = filterActiveNetworkInterfaces(
        systemData.network
      );
      const topProcesses = sortProcessesByResourceUsage(
        processData,
        options.maxProcesses
      );

      dispatch({
        type: "UPDATE_METRICS",
        payload: {
          systemMetrics: systemData,
          processMetrics: processData,
          connectionMetadata: metadata,
          filteredNetworkInterfaces: filteredInterfaces,
          topProcesses,
          lastUpdate: Date.now(),
        },
      });
    } catch (error) {
      dispatch({ type: "SET_ERROR", payload: error as Error });
    } finally {
      dispatch({ type: "SET_LOADING", payload: false });
    }
  }, [options.maxProcesses]);

  // Auto-refresh with V2 enhancements
  useEffect(() => {
    const interval = setInterval(
      refreshMetrics,
      options.refreshInterval || 2000
    );
    return () => clearInterval(interval);
  }, [refreshMetrics, options.refreshInterval]);

  return {
    ...state,
    refreshMetrics,
    clearError: () => dispatch({ type: "CLEAR_ERROR" }),
  };
};
```

## Testing Strategies

### V2 Component Testing

```typescript
/**
 * V2 component testing patterns
 */
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ThemeProvider } from "../themes";
import { V2Provider } from "../context/V2Context";
import { ComponentNameV2 } from "./ComponentNameV2";

// Test wrapper for V2 components
const V2TestWrapper: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <ThemeProvider>
    <V2Provider>{children}</V2Provider>
  </ThemeProvider>
);

describe("ComponentNameV2", () => {
  it("renders with V2 enhancements", () => {
    render(<ComponentNameV2 compactLayout={true} showEnhancements={true} />, {
      wrapper: V2TestWrapper,
    });

    expect(screen.getByTestId("component-name-v2")).toBeInTheDocument();
    expect(screen.getByText(/v2/i)).toBeInTheDocument();
  });

  it("applies compact layout styling", () => {
    render(<ComponentNameV2 compactLayout={true} />, {
      wrapper: V2TestWrapper,
    });

    const component = screen.getByTestId("component-name-v2");
    expect(component).toHaveStyle({
      padding: "var(--spacing-v2-cardPadding, 14px)",
      gap: "var(--spacing-v2-componentGap, 12px)",
    });
  });

  it("handles version switching", async () => {
    const { rerender } = render(<ComponentNameV2 version="v1" />, {
      wrapper: V2TestWrapper,
    });

    expect(screen.queryByText(/v2 enhancement/i)).not.toBeInTheDocument();

    rerender(<ComponentNameV2 version="v2" />);

    await waitFor(() => {
      expect(screen.getByText(/v2 enhancement/i)).toBeInTheDocument();
    });
  });
});
```

### Integration Testing

```typescript
/**
 * V2 integration testing
 */
import { renderHook, act } from "@testing-library/react";
import { useTopProcesses } from "../hooks/v2/useTopProcesses";
import { mockBackendConnection } from "../__mocks__/backend";

describe("V2 Integration Tests", () => {
  beforeEach(() => {
    mockBackendConnection.reset();
  });

  it("integrates top processes with backend data", async () => {
    const mockProcesses = [
      { pid: 1, name: "chrome", cpu_usage: 15.2, memory_usage: 524288 },
      { pid: 2, name: "firefox", cpu_usage: 8.1, memory_usage: 262144 },
    ];

    mockBackendConnection.mockProcessData(mockProcesses);

    const { result } = renderHook(() =>
      useTopProcesses({
        maxProcesses: 10,
        sortBy: "combined",
        refreshInterval: 1000,
      })
    );

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.processes).toHaveLength(2);
    expect(result.current.processes[0].name).toBe("chrome");
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("handles network interface filtering", async () => {
    const mockInterfaces = [
      {
        name: "en0",
        bytes_received: 1024,
        bytes_transmitted: 2048,
        is_up: true,
      },
      { name: "lo0", bytes_received: 0, bytes_transmitted: 0, is_up: true },
      {
        name: "eth0",
        bytes_received: 512,
        bytes_transmitted: 1024,
        is_up: true,
      },
    ];

    const { result } = renderHook(() =>
      useActiveNetworkFiltering({
        interfaces: mockInterfaces,
        showOnlyActive: true,
        fallbackInterfaces: ["en0", "eth0"],
      })
    );

    expect(result.current.filteredInterfaces).toHaveLength(2);
    expect(result.current.filteredInterfaces.map((i) => i.name)).toEqual([
      "en0",
      "eth0",
    ]);
    expect(result.current.activeCount).toBe(2);
    expect(result.current.usingFallback).toBe(false);
  });
});
```

### Visual Regression Testing

```typescript
/**
 * V2 visual regression tests
 */
import { chromium } from "playwright";

describe("V2 Visual Regression", () => {
  let browser: any;
  let page: any;

  beforeAll(async () => {
    browser = await chromium.launch();
    page = await browser.newPage();
  });

  afterAll(async () => {
    await browser.close();
  });

  it("matches V2 dashboard layout snapshot", async () => {
    await page.goto("http://localhost:3000/wasm/v2");
    await page.waitForSelector('[data-testid="wasm-dashboard-v2"]');

    const screenshot = await page.screenshot();
    expect(screenshot).toMatchSnapshot("v2-wasm-dashboard.png");
  });

  it("maintains layout integrity across screen sizes", async () => {
    const viewports = [
      { width: 375, height: 667 }, // Mobile
      { width: 768, height: 1024 }, // Tablet
      { width: 1440, height: 900 }, // Desktop
      { width: 1920, height: 1080 }, // Wide
    ];

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.goto("http://localhost:3000/full-soul/v2");
      await page.waitForSelector('[data-testid="backend-dashboard-v2"]');

      const screenshot = await page.screenshot();
      expect(screenshot).toMatchSnapshot(
        `v2-backend-${viewport.width}x${viewport.height}.png`
      );
    }
  });

  it("preserves theme switching animations", async () => {
    await page.goto("http://localhost:3000/wasm/v2");
    await page.waitForSelector('[data-testid="theme-switcher"]');

    // Take screenshot in retro green theme
    const greenTheme = await page.screenshot();
    expect(greenTheme).toMatchSnapshot("v2-retro-green-theme.png");

    // Switch to purple ghost theme
    await page.click('[data-testid="theme-switcher"]');
    await page.waitForTimeout(100); // Wait for theme transition

    const purpleTheme = await page.screenshot();
    expect(purpleTheme).toMatchSnapshot("v2-purple-ghost-theme.png");
  });
});
```

## Performance Optimization

### V2 Performance Patterns

```typescript
/**
 * V2 performance optimization patterns
 */
import React, { memo, useMemo, useCallback } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

// Memoized V2 components
export const MemoizedV2Component = memo<ComponentProps>(
  ({ data, compactLayout, ...props }) => {
    // Memoize expensive calculations
    const processedData = useMemo(() => {
      return processV2Data(data, compactLayout);
    }, [data, compactLayout]);

    // Memoize event handlers
    const handleRefresh = useCallback(() => {
      // Refresh logic
    }, []);

    return (
      <V2ComponentContainer>{/* Component content */}</V2ComponentContainer>
    );
  },
  // Custom comparison for V2 props
  (prevProps, nextProps) => {
    return (
      prevProps.data === nextProps.data &&
      prevProps.compactLayout === nextProps.compactLayout
    );
  }
);

// Virtualized lists for large datasets
export const VirtualizedTopProcesses: React.FC<{
  processes: ProcessMetric[];
}> = ({ processes }) => {
  const parentRef = React.useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: processes.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 35, // Compact V2 row height
    overscan: 5,
  });

  return (
    <div ref={parentRef} style={{ height: "400px", overflow: "auto" }}>
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((virtualRow) => (
          <div
            key={virtualRow.index}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: virtualRow.size,
              transform: `translateY(${virtualRow.start}px)`,
            }}
          >
            <ProcessRow process={processes[virtualRow.index]} />
          </div>
        ))}
      </div>
    </div>
  );
};
```

### Bundle Optimization

```typescript
/**
 * V2 code splitting and lazy loading
 */
import { lazy, Suspense } from "react";
import { LoadingSpinner } from "../common/LoadingSpinner";

// Lazy load V2 components
const WasmDashboardV2 = lazy(() => import("./WasmDashboardV2"));
const BackendDashboardV2 = lazy(() => import("./BackendDashboardV2"));
const TopProcesses = lazy(
  () => import("../process/top-processes/TopProcesses")
);

// V2 route component with suspense
export const V2RouteWrapper: React.FC<{ component: React.ComponentType }> = ({
  component: Component,
}) => (
  <Suspense fallback={<LoadingSpinner />}>
    <Component />
  </Suspense>
);

// Dynamic imports for V2 utilities
export const loadV2Utilities = async () => {
  const [
    { filterActiveInterfaces },
    { sortProcessesByResourceUsage },
    { transformGpuDataV2 },
  ] = await Promise.all([
    import("../utils/v2/networkFiltering"),
    import("../utils/v2/processDataTransform"),
    import("../utils/v2/gpuDataTransform"),
  ]);

  return {
    filterActiveInterfaces,
    sortProcessesByResourceUsage,
    transformGpuDataV2,
  };
};
```

## Deployment Considerations

### V2 Build Configuration

```typescript
/**
 * Vite configuration for V2 builds
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate V1 and V2 components
          "v1-components": ["./src/components/v1/index.ts"],
          "v2-components": ["./src/components/v2/index.ts"],
          "v2-layout": ["./src/components/layout/index.ts"],
          "v2-hooks": ["./src/hooks/v2/index.ts"],
          "v2-utils": ["./src/utils/v2/index.ts"],
        },
      },
    },
    // V2 optimization settings
    target: "es2020",
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
  // V2 development settings
  server: {
    port: 3000,
    proxy: {
      "/api": "http://localhost:8080",
      "/ws": {
        target: "ws://localhost:8080",
        ws: true,
      },
    },
  },
});
```

### Environment Configuration

```bash
# V2 environment variables
VITE_V2_FEATURES_ENABLED=true
VITE_V2_COMPACT_LAYOUT=true
VITE_V2_ENHANCED_CONNECTION=true
VITE_V2_TOP_PROCESSES=true
VITE_V2_NETWORK_FILTERING=true

# Backend configuration for V2
SOUL_SERVER_V2_FEATURES=true
SOUL_SERVER_PROCESS_METRICS=true
SOUL_SERVER_CONNECTION_METADATA=true
```

### Docker Configuration

```dockerfile
# Multi-stage build for V2
FROM node:18.17.0-alpine AS v2-builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build:v2

FROM nginx:alpine AS v2-runtime

# V2-specific nginx configuration
COPY --from=v2-builder /app/dist /usr/share/nginx/html
COPY nginx-v2.conf /etc/nginx/conf.d/default.conf

# V2 WASM MIME type support
RUN echo 'application/wasm wasm;' >> /etc/nginx/mime.types

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## Best Practices

### V2 Development Guidelines

1. **Component Versioning**

   - Always create V2 components alongside V1 (never replace)
   - Use clear naming conventions (`ComponentNameV2`)
   - Maintain backward compatibility

2. **Performance**

   - Use React.memo for expensive V2 components
   - Implement virtualization for large datasets
   - Lazy load V2-specific features

3. **Testing**

   - Test both V1 and V2 versions
   - Include visual regression tests
   - Test responsive behavior across breakpoints

4. **Accessibility**

   - Maintain ARIA labels and roles
   - Ensure keyboard navigation works
   - Test with screen readers

5. **Documentation**
   - Document V2 enhancements clearly
   - Provide migration examples
   - Keep API reference updated

### Code Quality

```typescript
/**
 * V2 code quality patterns
 */

// Use TypeScript strict mode
interface StrictV2Props {
  readonly version: "v1" | "v2";
  readonly compactLayout: boolean;
  readonly data: Readonly<MetricsData>;
}

// Implement proper error boundaries
class V2ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("V2 Component Error:", error, errorInfo);
    // Report to error tracking service
  }

  render() {
    if (this.state.hasError) {
      return <V2ErrorFallback error={this.state.error} />;
    }

    return this.props.children;
  }
}

// Use proper prop validation
import PropTypes from "prop-types";

ComponentNameV2.propTypes = {
  version: PropTypes.oneOf(["v1", "v2"]),
  compactLayout: PropTypes.bool,
  data: PropTypes.object,
};
```

---

_This development guide provides comprehensive information for building and maintaining Soul Collector V2 components and features. Follow these patterns and practices to ensure consistent, performant, and maintainable V2 implementations._
