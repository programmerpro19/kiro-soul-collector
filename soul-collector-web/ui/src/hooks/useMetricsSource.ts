/**
 * Metrics Source Hook
 *
 * Unified hook that provides metrics from either WASM (browser-based) or
 * Backend (server-based) sources depending on the current route.
 * Provides a consistent interface regardless of the data source.
 */

import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import type { SystemMetrics } from '../wasm-bridge';
import { useBackendMetrics } from './useBackendMetrics';
import { useMetricValues, useSystemMetrics } from './useSystemMetrics';
import { useWasmBridge } from './useWasmBridge';

/**
 * Metrics source type
 */
export type MetricsSourceType = 'wasm' | 'backend';

/**
 * Unified metrics state interface
 */
export interface MetricsSourceState {
  /** Current metrics data */
  metrics: SystemMetrics | null;
  /** Typed metric values */
  metricValues: ReturnType<typeof useMetricValues>;
  /** Source type (wasm or backend) */
  source: MetricsSourceType;
  /** Whether data is loading */
  isLoading: boolean;
  /** Whether currently fetching/updating */
  isFetching: boolean;
  /** Whether monitoring is active */
  isMonitoring: boolean;
  /** Whether connected (for backend) or initialized (for WASM) */
  isConnected: boolean;
  /** Current error if any */
  error: Error | null;
  /** Last update timestamp */
  lastUpdate: number | null;
  /** Connection/initialization status message */
  statusMessage: string;
}

/**
 * Unified metrics controls interface
 */
export interface MetricsSourceControls {
  /** Start monitoring/fetching */
  start: () => Promise<void> | void;
  /** Stop monitoring/fetching */
  stop: () => Promise<void> | void;
  /** Refresh metrics once */
  refresh: () => Promise<void> | void;
  /** Clear error state */
  clearError: () => void;
}

/**
 * Metrics source hook return interface
 */
export interface UseMetricsSourceReturn
  extends MetricsSourceState,
    MetricsSourceControls {}

/**
 * Hook configuration
 */
export interface UseMetricsSourceConfig {
  /** Backend WebSocket URL (default: ws://localhost:8080/ws) */
  backendWsUrl?: string;
  /** WASM polling interval in milliseconds (default: 1000) */
  wasmPollingInterval?: number;
  /** Whether to auto-start on mount (default: true) */
  autoStart?: boolean;
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<UseMetricsSourceConfig> = {
  backendWsUrl: 'ws://localhost:8080/ws',
  wasmPollingInterval: 1000,
  autoStart: true,
};

/**
 * Hook for unified metrics access from WASM or Backend
 *
 * Automatically detects the current route and provides metrics from
 * the appropriate source:
 * - `/` route: WASM-based metrics (browser-only, limited)
 * - `/full-soul` route: Backend-connected metrics (native, full access)
 *
 * Provides a consistent interface regardless of the source, making it
 * easy to build components that work with both modes.
 *
 * @param config - Configuration options
 * @returns Unified metrics state and controls
 */
export const useMetricsSource = (
  config: UseMetricsSourceConfig = {}
): UseMetricsSourceReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };
  const location = useLocation();

  // Determine source based on route
  const source: MetricsSourceType =
    location.pathname === '/full-soul' ? 'backend' : 'wasm';

  // Initialize WASM bridge and metrics
  const wasmBridge = useWasmBridge({
    polling_interval_ms: fullConfig.wasmPollingInterval,
  });

  const wasmMetrics = useSystemMetrics(wasmBridge.bridge, {
    pollingInterval: fullConfig.wasmPollingInterval,
    autoStart: source === 'wasm' && fullConfig.autoStart,
    enableMonitoring: source === 'wasm',
  });

  // Initialize backend metrics
  const backendMetrics = useBackendMetrics({
    wsUrl: fullConfig.backendWsUrl,
    autoConnect: source === 'backend' && fullConfig.autoStart,
  });

  // Get typed metric values based on source
  const wasmMetricValues = useMetricValues(wasmMetrics.data);
  const backendMetricValues = useMetricValues(backendMetrics.metrics);

  /**
   * Unified state based on source
   */
  const state = useMemo((): MetricsSourceState => {
    if (source === 'backend') {
      return {
        metrics: backendMetrics.metrics,
        metricValues: backendMetricValues,
        source: 'backend',
        isLoading: false, // Backend doesn't have initial loading state
        isFetching: !backendMetrics.isConnected && backendMetrics.isConnecting,
        isMonitoring: backendMetrics.isConnected,
        isConnected: backendMetrics.isConnected,
        error: backendMetrics.error,
        lastUpdate: backendMetrics.lastUpdate,
        statusMessage: getBackendStatusMessage(
          backendMetrics.connectionState,
          backendMetrics.reconnectAttempts
        ),
      };
    } else {
      return {
        metrics: wasmMetrics.data,
        metricValues: wasmMetricValues,
        source: 'wasm',
        isLoading: wasmMetrics.isLoading,
        isFetching: wasmMetrics.isFetching,
        isMonitoring: wasmMetrics.isMonitoring,
        isConnected: wasmBridge.isInitialized,
        error: wasmMetrics.error || wasmBridge.error,
        lastUpdate: wasmMetrics.lastFetch,
        statusMessage: getWasmStatusMessage(
          wasmBridge.isInitialized,
          wasmBridge.isInitializing,
          wasmMetrics.isMonitoring
        ),
      };
    }
  }, [
    source,
    backendMetrics,
    backendMetricValues,
    wasmMetrics,
    wasmMetricValues,
    wasmBridge,
  ]);

  /**
   * Unified controls based on source
   */
  const controls = useMemo((): MetricsSourceControls => {
    if (source === 'backend') {
      return {
        start: () => backendMetrics.connect(),
        stop: () => backendMetrics.disconnect(),
        refresh: async () => {
          // For backend, reconnecting will fetch fresh data
          backendMetrics.disconnect();
          backendMetrics.connect();
        },
        clearError: () => backendMetrics.clearError(),
      };
    } else {
      return {
        start: () => wasmMetrics.startMonitoring(),
        stop: () => wasmMetrics.stopMonitoring(),
        refresh: () => wasmMetrics.fetchMetrics(),
        clearError: () => {
          wasmMetrics.clearError();
          wasmBridge.clearError();
        },
      };
    }
  }, [source, backendMetrics, wasmMetrics, wasmBridge]);

  return {
    ...state,
    ...controls,
  };
};

/**
 * Get human-readable status message for backend connection
 */
function getBackendStatusMessage(
  connectionState: string,
  reconnectAttempts: number
): string {
  switch (connectionState) {
    case 'connected':
      return 'Connected to backend server';
    case 'connecting':
      return 'Connecting to backend server...';
    case 'reconnecting':
      return `Reconnecting... (attempt ${reconnectAttempts})`;
    case 'disconnected':
      return 'Disconnected from backend server';
    case 'failed':
      return 'Connection failed - max retries reached';
    default:
      return 'Unknown connection state';
  }
}

/**
 * Get human-readable status message for WASM bridge
 */
function getWasmStatusMessage(
  isInitialized: boolean,
  isInitializing: boolean,
  isMonitoring: boolean
): string {
  if (isInitializing) {
    return 'Initializing WASM bridge...';
  }
  if (!isInitialized) {
    return 'WASM bridge not initialized';
  }
  if (isMonitoring) {
    return 'Monitoring active (WASM mode)';
  }
  return 'WASM bridge ready';
}

/**
 * Hook to check if backend mode is available
 *
 * Useful for showing UI indicators or warnings when backend is not reachable.
 */
export const useBackendAvailability = () => {
  const backendMetrics = useBackendMetrics({
    autoConnect: false,
  });

  return {
    isAvailable: backendMetrics.isConnected,
    isFailed: backendMetrics.isFailed,
    error: backendMetrics.error,
  };
};
