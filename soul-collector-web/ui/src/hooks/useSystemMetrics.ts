/**
 * System Metrics Hook
 *
 * React hook for fetching and managing system metrics data from the WASM bridge.
 * Provides real-time data fetching with configurable intervals and comprehensive
 * error handling and loading states.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { SystemMetrics, WasmBridge } from '../wasm-bridge';

// Simple error class for WASM bridge errors
class WasmBridgeError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'WasmBridgeError';
  }
}

/**
 * System metrics hook configuration
 */
interface UseSystemMetricsConfig {
  /** Polling interval in milliseconds (default: 1000) */
  pollingInterval?: number;
  /** Whether to start fetching immediately (default: true) */
  autoStart?: boolean;
  /** Whether to enable real-time monitoring (default: false) */
  enableMonitoring?: boolean;
  /** Maximum number of retries on error (default: 3) */
  maxRetries?: number;
  /** Retry delay in milliseconds (default: 1000) */
  retryDelay?: number;
}

/**
 * System metrics hook state
 */
interface UseSystemMetricsState {
  /** Current system metrics data */
  data: SystemMetrics | null;
  /** Loading state for initial fetch */
  isLoading: boolean;
  /** Fetching state for subsequent updates */
  isFetching: boolean;
  /** Error state */
  error: WasmBridgeError | null;
  /** Whether real-time monitoring is active */
  isMonitoring: boolean;
  /** Last successful fetch timestamp */
  lastFetch: number | null;
  /** Current retry count */
  retryCount: number;
}

/**
 * System metrics hook return interface
 */
interface UseSystemMetricsReturn extends UseSystemMetricsState {
  /** Manually fetch metrics once */
  fetchMetrics: () => Promise<void>;
  /** Start real-time monitoring */
  startMonitoring: () => Promise<void>;
  /** Stop real-time monitoring */
  stopMonitoring: () => Promise<void>;
  /** Clear error state */
  clearError: () => void;
  /** Refresh metrics (alias for fetchMetrics) */
  refresh: () => Promise<void>;
}

/**
 * Default configuration for system metrics hook
 */
const DEFAULT_CONFIG: Required<UseSystemMetricsConfig> = {
  pollingInterval: 1000,
  autoStart: true,
  enableMonitoring: false,
  maxRetries: 3,
  retryDelay: 1000,
};

/**
 * Hook for managing system metrics data fetching
 *
 * Provides both one-time fetching and real-time monitoring capabilities
 * with comprehensive error handling and retry logic.
 *
 * @param bridge - WASM bridge instance
 * @param config - Configuration options
 * @returns System metrics state and control functions
 */
export const useSystemMetrics = (
  bridge: WasmBridge | null,
  config: UseSystemMetricsConfig = {}
): UseSystemMetricsReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  const [state, setState] = useState<UseSystemMetricsState>({
    data: null,
    isLoading: false,
    isFetching: false,
    error: null,
    isMonitoring: false,
    lastFetch: null,
    retryCount: 0,
  });

  // Refs for managing intervals and preventing stale closures
  const pollingIntervalRef = useRef<number | null>(null);
  const retryTimeoutRef = useRef<number | null>(null);
  const isUnmountedRef = useRef(false);

  // Reset unmounted flag on mount and when bridge changes
  useEffect(() => {
    isUnmountedRef.current = false;
  }, [bridge]);

  /**
   * Fetch metrics with error handling and retry logic
   */
  const fetchMetrics = useCallback(async (): Promise<void> => {
    console.log(
      'useSystemMetrics fetchMetrics - bridge:',
      !!bridge,
      'unmounted:',
      isUnmountedRef.current,
      'bridge object:',
      bridge
    );

    if (!bridge) {
      console.log('useSystemMetrics fetchMetrics - no bridge available');
      return;
    }

    if (isUnmountedRef.current) {
      console.log(
        'useSystemMetrics fetchMetrics - component unmounted, resetting flag'
      );
      isUnmountedRef.current = false; // Reset the flag if we're being called
    }

    console.log('useSystemMetrics fetchMetrics - setting loading state');
    // Set loading state only for initial fetch
    setState(prev => ({
      ...prev,
      isLoading: prev.data === null,
      isFetching: true,
      error: null,
    }));

    try {
      console.log(
        'useSystemMetrics fetchMetrics - calling bridge.getSystemMetrics()'
      );
      const metrics = await bridge.getSystemMetrics();
      console.log('useSystemMetrics fetchMetrics - got metrics:', metrics);

      if (!isUnmountedRef.current) {
        setState(prev => ({
          ...prev,
          data: metrics,
          isLoading: false,
          isFetching: false,
          error: null,
          lastFetch: Date.now(),
          retryCount: 0,
        }));
      }
    } catch (error) {
      if (isUnmountedRef.current) {
        return;
      }

      const wasmError =
        error instanceof WasmBridgeError
          ? error
          : new WasmBridgeError(
              `Failed to fetch system metrics: ${error}`,
              'FETCH_FAILED',
              error instanceof Error ? error : undefined
            );

      setState(prev => {
        const newRetryCount = prev.retryCount + 1;

        return {
          ...prev,
          isLoading: false,
          isFetching: false,
          error: wasmError,
          retryCount: newRetryCount,
        };
      });

      // Retry logic
      if (state.retryCount < fullConfig.maxRetries) {
        console.warn(
          `Metrics fetch failed, retrying in ${fullConfig.retryDelay}ms (attempt ${state.retryCount + 1}/${fullConfig.maxRetries})`
        );

        retryTimeoutRef.current = setTimeout(() => {
          if (!isUnmountedRef.current) {
            fetchMetrics();
          }
        }, fullConfig.retryDelay);
      } else {
        console.error('Max retries reached for metrics fetching:', wasmError);
      }
    }
  }, [bridge, fullConfig.maxRetries, fullConfig.retryDelay, state.retryCount]);

  /**
   * Start real-time monitoring
   */
  const startMonitoring = useCallback(async (): Promise<void> => {
    if (!bridge || state.isMonitoring) {
      return;
    }

    try {
      // Start WASM-level monitoring if enabled
      if (fullConfig.enableMonitoring) {
        await bridge.startMonitoring(fullConfig.pollingInterval);
      }

      // Start client-side polling
      pollingIntervalRef.current = window.setInterval(() => {
        console.log('Polling interval fired - fetching metrics...');
        if (!isUnmountedRef.current) {
          fetchMetrics();
        } else {
          console.warn('Component unmounted, skipping fetch');
        }
      }, fullConfig.pollingInterval);

      setState(prev => ({ ...prev, isMonitoring: true }));

      // Initial fetch
      await fetchMetrics();

      console.log(
        `Started metrics monitoring with ${fullConfig.pollingInterval}ms interval (intervalId: ${pollingIntervalRef.current})`
      );
    } catch (error) {
      const wasmError =
        error instanceof WasmBridgeError
          ? error
          : new WasmBridgeError(
              `Failed to start monitoring: ${error}`,
              'MONITORING_START_FAILED',
              error instanceof Error ? error : undefined
            );

      setState(prev => ({ ...prev, error: wasmError }));
      console.error('Failed to start metrics monitoring:', wasmError);
    }
  }, [
    bridge,
    state.isMonitoring,
    fullConfig.enableMonitoring,
    fullConfig.pollingInterval,
    fetchMetrics,
  ]);

  /**
   * Stop real-time monitoring
   */
  const stopMonitoring = useCallback(async (): Promise<void> => {
    if (!state.isMonitoring) {
      return;
    }

    // Clear polling interval
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    // Clear retry timeout
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    // Stop WASM-level monitoring if it was enabled
    if (bridge && fullConfig.enableMonitoring) {
      try {
        await bridge.stopMonitoring();
      } catch (error) {
        console.warn('Error stopping WASM monitoring:', error);
      }
    }

    setState(prev => ({ ...prev, isMonitoring: false }));
    console.log('Stopped metrics monitoring');
  }, [bridge, state.isMonitoring, fullConfig.enableMonitoring]);

  /**
   * Clear error state
   */
  const clearError = useCallback((): void => {
    setState(prev => ({ ...prev, error: null, retryCount: 0 }));
  }, []);

  /**
   * Auto-start fetching when bridge becomes available
   */
  useEffect(() => {
    if (
      bridge &&
      fullConfig.autoStart &&
      !state.isMonitoring &&
      !state.isLoading
    ) {
      if (fullConfig.enableMonitoring) {
        startMonitoring();
      } else {
        fetchMetrics();
      }
    }
  }, [
    bridge,
    fullConfig.autoStart,
    fullConfig.enableMonitoring,
    state.isMonitoring,
    state.isLoading,
    startMonitoring,
    fetchMetrics,
  ]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      console.log('useSystemMetrics cleanup - clearing intervals');
      isUnmountedRef.current = true;

      // Clear intervals and timeouts
      if (pollingIntervalRef.current) {
        console.log('Clearing polling interval:', pollingIntervalRef.current);
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    };
  }, []); // Empty deps - only run on mount/unmount

  return {
    ...state,
    fetchMetrics,
    startMonitoring,
    stopMonitoring,
    clearError,
    refresh: fetchMetrics,
  };
};

/**
 * Hook for accessing specific metric values with type safety
 *
 * Provides convenient access to specific parts of the system metrics
 * with proper null checking and default values.
 *
 * @param metrics - System metrics data
 * @returns Typed metric accessors
 */
export const useMetricValues = (metrics: SystemMetrics | null) => {
  return {
    // CPU metrics
    cpuUsage: metrics?.cpu_usage || [],
    averageCpuUsage: metrics?.cpu_usage.length
      ? metrics.cpu_usage.reduce((sum, usage) => sum + usage, 0) /
        metrics.cpu_usage.length
      : 0,

    // Memory metrics
    memory: metrics?.memory || null,
    memoryUsagePercentage: metrics?.memory?.usage_percentage || 0,

    // Disk metrics
    disks: metrics?.disk || [],
    totalDiskUsage: metrics?.disk.length
      ? metrics.disk.reduce((sum, disk) => sum + disk.usage_percentage, 0) /
        metrics.disk.length
      : 0,

    // Network metrics
    networks: metrics?.network || [],
    totalNetworkTraffic:
      metrics?.network.reduce(
        (sum, net) => sum + net.bytes_received + net.bytes_transmitted,
        0
      ) || 0,

    // GPU metrics
    gpu: metrics?.gpu || null,

    // System info
    systemInfo: metrics?.system_info || null,

    // Metadata
    lastUpdate: metrics?.timestamp || null,
    collectionTime: metrics?.metadata?.collection_time_ms || null,
  };
};
