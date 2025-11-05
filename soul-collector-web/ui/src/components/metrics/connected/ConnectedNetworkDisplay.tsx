/**
 * Connected Network Display Component
 *
 * Network Display component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time network interface data.
 */

import React, { useCallback, useMemo } from 'react';
import { useMetricsContext } from '../../../context/MetricsContext';
import type { NetworkAvailability, NetworkError } from '../network-display';
import { NetworkData, NetworkDisplay } from '../network-display';

/**
 * Connected Network Display Props
 */
export interface ConnectedNetworkDisplayProps {
  /** Custom class name */
  className?: string;
  /** Maximum number of interfaces to display */
  maxInterfaces?: number;
  /** Whether to show only active interfaces */
  showActiveOnly?: boolean;
  /** Whether to show diagnostic information */
  showDiagnostics?: boolean;
}

/**
 * Connected Network Display Component
 *
 * Wraps the NetworkDisplay component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedNetworkDisplay: React.FC<
  ConnectedNetworkDisplayProps
> = ({
  className,
  maxInterfaces = 10,
  showActiveOnly = true,
  showDiagnostics = false,
}) => {
  const { metricsManager } = useMetricsContext();

  /**
   * Transform WASM network data to component format
   */
  const transformNetworkData = useCallback((): NetworkData[] => {
    const { networks } = metricsManager.metrics;

    if (!networks.length) {
      return [];
    }

    let filteredNetworks = networks;

    // Filter to active interfaces only if requested
    if (showActiveOnly) {
      filteredNetworks = networks.filter(network => network.is_up);
    }

    return filteredNetworks.slice(0, maxInterfaces).map(network => ({
      name: network.interface_name,
      status: network.is_up ? 'up' : 'down',
      bytesReceived: network.bytes_received,
      bytesTransmitted: network.bytes_transmitted,
      packetsReceived: network.packets_received,
      packetsTransmitted: network.packets_transmitted,
      receiveRate: 0, // TODO: Calculate rate from previous measurements
      transmitRate: 0, // TODO: Calculate rate from previous measurements
      interfaceType: 'Unknown', // Not available in WASM data
      ipAddress: undefined, // Not available in WASM data
    }));
  }, [metricsManager.metrics, maxInterfaces, showActiveOnly]);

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
  const networkData = useMemo(
    () => transformNetworkData(),
    [transformNetworkData]
  );
  const errorInfo = useMemo(() => createErrorInfo(), [createErrorInfo]);
  const availabilityStatus = useMemo(
    () => createAvailabilityStatus(),
    [createAvailabilityStatus]
  );

  // Always render the enhanced network display with all state information
  return (
    <NetworkDisplay
      interfaces={networkData}
      isLoading={
        metricsManager.isLoading ||
        metricsManager.isFetching ||
        !metricsManager.isInitialized
      }
      error={errorInfo}
      availability={availabilityStatus}
      showDiagnostics={showDiagnostics}
      className={className}
      onRetry={handleRetry}
      onClearError={handleClearError}
      onRunDiagnostics={handleRunDiagnostics}
    />
  );
};
