/**
 * Connected Active Network Display Component
 *
 * Active Network Display component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time network interface data with active filtering.
 */

import React, { useCallback, useMemo } from 'react';
import { useMetricsContext } from '../../../context/MetricsContext';
import type {
  NetworkFilterConfig,
  NetworkInterface,
} from '../../../utils/networkFiltering';
import type { NetworkAvailability, NetworkError } from '../network-display';
import { ActiveNetworkDisplay } from '../network-display/ActiveNetworkDisplay';

/**
 * Connected Active Network Display Props
 */
export interface ConnectedActiveNetworkDisplayProps {
  /** Custom class name */
  className?: string;
  /** Maximum number of interfaces to display */
  maxInterfaces?: number;
  /** Whether to show diagnostic information */
  showDiagnostics?: boolean;
  /** Whether to show filter controls */
  showFilterControls?: boolean;
  /** Network filtering configuration */
  filterConfig?: Partial<NetworkFilterConfig>;
}

/**
 * Connected Active Network Display Component
 *
 * Wraps the ActiveNetworkDisplay component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically with active filtering.
 */
export const ConnectedActiveNetworkDisplay: React.FC<
  ConnectedActiveNetworkDisplayProps
> = ({
  className,
  maxInterfaces = 10,
  showDiagnostics = false,
  showFilterControls = false,
  filterConfig = {},
}) => {
  const { metricsManager } = useMetricsContext();

  /**
   * Transform WASM network data to raw interface format
   */
  const transformWasmNetworkData = useCallback((): NetworkInterface[] => {
    const { networks } = metricsManager.metrics;

    if (!networks || networks.length === 0) {
      return [];
    }

    return networks.map(network => ({
      interface_name: network.interface_name,
      bytes_received: network.bytes_received,
      bytes_transmitted: network.bytes_transmitted,
      packets_received: network.packets_received,
      packets_transmitted: network.packets_transmitted,
      errors_received: network.errors_received,
      errors_transmitted: network.errors_transmitted,
      is_up: network.is_up,
      speed_bps: network.speed_bps,
    }));
  }, [metricsManager.metrics]);

  /**
   * Create error information from metrics manager state
   */
  const createErrorInfo = useCallback((): NetworkError | null => {
    if (!metricsManager.hasErrors || !metricsManager.error) {
      return null;
    }

    const error = metricsManager.error;

    // Determine error type based on error message and context
    let errorType: NetworkError['type'] = 'collection';
    if (
      error.message.includes('initialization') ||
      error.message.includes('WASM')
    ) {
      errorType = 'initialization';
    } else if (
      error.message.includes('unavailable') ||
      error.message.includes('not supported')
    ) {
      errorType = 'unavailable';
    } else if (
      error.message.includes('permission') ||
      error.message.includes('access')
    ) {
      errorType = 'permission';
    } else if (error.message.includes('timeout')) {
      errorType = 'timeout';
    }

    return {
      type: errorType,
      message: error.message,
      details: error.stack || undefined,
      retryable: errorType !== 'unavailable' && errorType !== 'permission',
      timestamp: Date.now(),
    };
  }, [metricsManager.hasErrors, metricsManager.error]);

  /**
   * Check browser API availability
   */
  const checkBrowserApis = useCallback(() => {
    return {
      networkInformation: 'connection' in navigator,
      performanceApi:
        'performance' in window && 'getEntriesByType' in performance,
      navigatorConnection:
        'connection' in navigator &&
        'effectiveType' in (navigator as any).connection,
    };
  }, []);

  /**
   * Create availability status from metrics manager
   */
  const createAvailabilityStatus =
    useCallback((): NetworkAvailability | null => {
      const availability = metricsManager.metricsAvailability;
      const browserApis = checkBrowserApis();

      if (!availability) {
        return null;
      }

      return {
        available: availability.network,
        reason: availability.network
          ? undefined
          : 'Network interface details not available in browser environment',
        lastChecked: availability.lastChecked,
        supportedFeatures: {
          basicStats: availability.network,
          realTimeRates: false, // Rate calculation not implemented yet
          interfaceDetails: false, // Interface details not available in browser
          networkInfo: browserApis.networkInformation,
          // activeFiltering: true, // Active filtering is supported (custom property)
          // interfaceTypeDetection: true, // Interface type detection is supported (custom property)
          // trafficAnalysis: availability.network, // Traffic analysis available if network metrics are (custom property)
        },
        browserApis,
      };
    }, [metricsManager.metricsAvailability, checkBrowserApis]);

  /**
   * Handle retry attempts
   */
  const handleRetry = useCallback(async () => {
    try {
      metricsManager.clearErrors();
      await metricsManager.fetchMetrics();
    } catch (error) {
      console.error('Network monitor retry failed:', error);
    }
  }, [metricsManager]);

  /**
   * Handle error clearing
   */
  const handleClearError = useCallback(() => {
    metricsManager.clearErrors();
  }, [metricsManager]);

  /**
   * Handle diagnostic requests
   */
  const handleRunDiagnostics = useCallback(async () => {
    try {
      await metricsManager.runDiagnostics();
      console.log('Network diagnostics completed');
    } catch (error) {
      console.error('Failed to run network diagnostics:', error);
    }
  }, [metricsManager]);

  // Memoize computed values
  const rawNetworkData = useMemo(
    () => transformWasmNetworkData(),
    [transformWasmNetworkData]
  );
  const errorInfo = useMemo(() => createErrorInfo(), [createErrorInfo]);
  const availabilityStatus = useMemo(
    () => createAvailabilityStatus(),
    [createAvailabilityStatus]
  );

  // Always render the active network display with all state information
  return (
    <ActiveNetworkDisplay
      rawInterfaces={rawNetworkData}
      isLoading={
        metricsManager.isLoading ||
        metricsManager.isFetching ||
        !metricsManager.isInitialized
      }
      error={errorInfo}
      availability={availabilityStatus}
      showDiagnostics={showDiagnostics}
      showFilterControls={showFilterControls}
      className={className}
      onRetry={handleRetry}
      onClearError={handleClearError}
      onRunDiagnostics={handleRunDiagnostics}
      filterConfig={filterConfig}
      maxInterfaces={maxInterfaces}
      dataSource="wasm"
    />
  );
};
