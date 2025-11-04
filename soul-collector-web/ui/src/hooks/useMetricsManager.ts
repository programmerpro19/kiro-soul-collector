/**
 * Metrics Manager Hook
 *
 * Comprehensive hook that combines WASM bridge, system metrics, and resource events
 * into a single, easy-to-use interface for React components.
 */

import { useCallback, useEffect, useMemo } from 'react';
import { WasmBridgeConfig } from '../../../wasm-bridge/src';
import { useResourceEvents, useResourceEventStats } from './useResourceEvents';
import { useMetricValues, useSystemMetrics } from './useSystemMetrics';
import { useWasmBridge } from './useWasmBridge';

/**
 * Metrics manager configuration
 */
interface UseMetricsManagerConfig {
  /** WASM bridge configuration */
  wasmConfig?: Partial<WasmBridgeConfig>;
  /** Polling interval in milliseconds (default: 1000) */
  pollingInterval?: number;
  /** Whether to auto-initialize on mount (default: true) */
  autoInitialize?: boolean;
  /** Whether to enable real-time monitoring (default: true) */
  enableMonitoring?: boolean;
  /** Whether to enable resource event logging (default: true) */
  enableResourceEvents?: boolean;
  /** Maximum retries for failed operations (default: 3) */
  maxRetries?: number;
}

/**
 * Metrics manager state interface
 */
interface UseMetricsManagerState {
  // Bridge state
  isInitialized: boolean;
  isInitializing: boolean;
  isSupported: boolean;

  // Metrics state
  metrics: ReturnType<typeof useMetricValues>;
  isLoading: boolean;
  isFetching: boolean;
  isMonitoring: boolean;
  lastFetch: number | null;

  // Events state
  resourceEvents: ReturnType<typeof useResourceEvents>;
  eventStats: ReturnType<typeof useResourceEventStats>;

  // Error state
  error: Error | null;
  hasErrors: boolean;
}

/**
 * Metrics manager control interface
 */
interface UseMetricsManagerControls {
  /** Initialize the metrics system */
  initialize: () => Promise<void>;
  /** Start real-time monitoring */
  startMonitoring: () => Promise<void>;
  /** Stop real-time monitoring */
  stopMonitoring: () => Promise<void>;
  /** Fetch metrics once */
  fetchMetrics: () => Promise<void>;
  /** Refresh all data */
  refresh: () => Promise<void>;
  /** Clear all errors */
  clearErrors: () => void;
  /** Cleanup and reset */
  cleanup: () => void;
}

/**
 * Complete metrics manager return interface
 */
interface UseMetricsManagerReturn
  extends UseMetricsManagerState,
    UseMetricsManagerControls {}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<UseMetricsManagerConfig> = {
  wasmConfig: {},
  pollingInterval: 1000,
  autoInitialize: true,
  enableMonitoring: true,
  enableResourceEvents: true,
  maxRetries: 3,
};

/**
 * Comprehensive metrics management hook
 *
 * Provides a complete solution for managing system metrics, WASM bridge,
 * and resource events in a single, easy-to-use interface.
 *
 * @param config - Configuration options
 * @returns Complete metrics management interface
 */
export const useMetricsManager = (
  config: UseMetricsManagerConfig = {}
): UseMetricsManagerReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  // Initialize WASM bridge
  const wasmBridge = useWasmBridge(fullConfig.wasmConfig);

  // Initialize system metrics with stable config
  const systemMetricsConfig = useMemo(
    () => ({
      pollingInterval: fullConfig.pollingInterval,
      autoStart: false, // We'll handle initialization manually to avoid lifecycle issues
      enableMonitoring: fullConfig.enableMonitoring,
      maxRetries: fullConfig.maxRetries,
    }),
    [
      fullConfig.pollingInterval,
      fullConfig.enableMonitoring,
      fullConfig.maxRetries,
    ]
  );

  const systemMetrics = useSystemMetrics(
    wasmBridge.bridge,
    systemMetricsConfig
  );

  // Initialize resource events
  const resourceEvents = useResourceEvents({
    enableConsoleLogging: import.meta.env.DEV,
  });

  // Get metric values with type safety
  const metricValues = useMetricValues(systemMetrics.data);

  // Get event statistics
  const eventStats = useResourceEventStats(resourceEvents);

  /**
   * Initialize the entire metrics system
   */
  const initialize = useCallback(async (): Promise<void> => {
    try {
      await wasmBridge.initialize();
      console.log('Metrics manager initialized successfully');
    } catch (error) {
      console.error('Failed to initialize metrics manager:', error);
      throw error;
    }
  }, [wasmBridge]);

  /**
   * Start real-time monitoring
   */
  const startMonitoring = useCallback(async (): Promise<void> => {
    if (!wasmBridge.isInitialized) {
      await initialize();
    }
    await systemMetrics.startMonitoring();
  }, [wasmBridge.isInitialized, initialize, systemMetrics]);

  /**
   * Stop real-time monitoring
   */
  const stopMonitoring = useCallback(async (): Promise<void> => {
    await systemMetrics.stopMonitoring();
  }, [systemMetrics]);

  /**
   * Fetch metrics once
   */
  const fetchMetrics = useCallback(async (): Promise<void> => {
    console.log('MetricsManager fetchMetrics called');
    console.log('WASM bridge initialized:', wasmBridge.isInitialized);
    console.log('WASM bridge instance:', wasmBridge.bridge);

    if (!wasmBridge.isInitialized) {
      console.log('Initializing WASM bridge...');
      await initialize();
    }
    console.log('Calling systemMetrics.fetchMetrics...');
    await systemMetrics.fetchMetrics();
  }, [wasmBridge.isInitialized, initialize, systemMetrics]);

  /**
   * Refresh all data
   */
  const refresh = useCallback(async (): Promise<void> => {
    await fetchMetrics();
  }, [fetchMetrics]);

  /**
   * Clear all errors
   */
  const clearErrors = useCallback((): void => {
    wasmBridge.clearError();
    systemMetrics.clearError();
  }, [wasmBridge, systemMetrics]);

  /**
   * Cleanup and reset
   */
  const cleanup = useCallback((): void => {
    systemMetrics.stopMonitoring();
    resourceEvents.clearAll();
    wasmBridge.cleanup();
  }, [systemMetrics, resourceEvents, wasmBridge]);

  /**
   * Auto-initialize if configured and fetch initial data
   */
  useEffect(() => {
    if (
      fullConfig.autoInitialize &&
      wasmBridge.isSupported &&
      !wasmBridge.isInitialized &&
      !wasmBridge.isInitializing
    ) {
      initialize()
        .then(() => {
          // After successful initialization, fetch initial metrics
          return fetchMetrics();
        })
        .catch(error => {
          console.error('Auto-initialization or initial fetch failed:', error);
        });
    }
  }, [
    fullConfig.autoInitialize,
    wasmBridge.isSupported,
    wasmBridge.isInitialized,
    wasmBridge.isInitializing,
    initialize,
    fetchMetrics,
  ]);

  /**
   * Determine overall error state
   */
  const combinedError = wasmBridge.error || systemMetrics.error;
  const hasErrors = Boolean(combinedError || resourceEvents.errors.length > 0);

  /**
   * Memoized state object
   */
  const state = useMemo(
    (): UseMetricsManagerState => ({
      // Bridge state
      isInitialized: wasmBridge.isInitialized,
      isInitializing: wasmBridge.isInitializing,
      isSupported: wasmBridge.isSupported,

      // Metrics state
      metrics: metricValues,
      isLoading: systemMetrics.isLoading,
      isFetching: systemMetrics.isFetching,
      isMonitoring: systemMetrics.isMonitoring,
      lastFetch: systemMetrics.lastFetch,

      // Events state
      resourceEvents,
      eventStats,

      // Error state
      error: combinedError,
      hasErrors,
    }),
    [
      wasmBridge.isInitialized,
      wasmBridge.isInitializing,
      wasmBridge.isSupported,
      metricValues,
      systemMetrics.isLoading,
      systemMetrics.isFetching,
      systemMetrics.isMonitoring,
      systemMetrics.lastFetch,
      resourceEvents,
      eventStats,
      combinedError,
      hasErrors,
    ]
  );

  /**
   * Memoized controls object
   */
  const controls = useMemo(
    (): UseMetricsManagerControls => ({
      initialize,
      startMonitoring,
      stopMonitoring,
      fetchMetrics,
      refresh,
      clearErrors,
      cleanup,
    }),
    [
      initialize,
      startMonitoring,
      stopMonitoring,
      fetchMetrics,
      refresh,
      clearErrors,
      cleanup,
    ]
  );

  return {
    ...state,
    ...controls,
  };
};

/**
 * Hook for accessing metrics manager status
 *
 * Provides a simplified interface for checking the overall status
 * of the metrics system.
 *
 * @param metricsManager - Metrics manager instance
 * @returns Status information
 */
export const useMetricsStatus = (metricsManager: UseMetricsManagerReturn) => {
  return useMemo(
    () => ({
      // Overall status
      isReady: metricsManager.isInitialized && !metricsManager.hasErrors,
      isActive: metricsManager.isMonitoring,
      hasData: Boolean(metricsManager.metrics.memory),

      // Health indicators
      isHealthy:
        metricsManager.isInitialized &&
        !metricsManager.hasErrors &&
        (metricsManager.lastFetch
          ? Date.now() - metricsManager.lastFetch < 10000
          : false),

      // Activity indicators
      hasRecentActivity:
        metricsManager.eventStats.recentActivity.resourceLogs > 0 ||
        metricsManager.eventStats.recentActivity.alerts > 0,

      // Alert indicators
      hasActiveAlerts: metricsManager.resourceEvents.hasUnreadAlerts,
      alertCount: metricsManager.eventStats.alertCount,

      // Error indicators
      errorCount: metricsManager.eventStats.errorCount,
      lastError: metricsManager.error,
    }),
    [metricsManager]
  );
};
