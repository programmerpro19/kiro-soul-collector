/**
 * Connected Active Network Display Component for Backend
 *
 * Active Network Display component connected to live backend data through WebSocket.
 * Automatically fetches and displays real-time network interface data with active filtering.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackendWebSocketClient,
  ConnectionState,
} from '../../../services/backend-websocket-client';
import type {
  NetworkFilterConfig,
  NetworkInterface,
} from '../../../utils/networkFiltering';
import type { SystemMetrics } from '../../../wasm-bridge';
import type { NetworkAvailability, NetworkError } from '../network-display';
import { ActiveNetworkDisplay } from '../network-display/ActiveNetworkDisplay';

/**
 * Connected Active Network Display Backend Props
 */
export interface ConnectedActiveNetworkDisplayBackendProps {
  /** WebSocket client for backend connection */
  wsClient: BackendWebSocketClient;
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
 * Connected Active Network Display Backend Component
 *
 * Wraps the ActiveNetworkDisplay component with live data from the backend WebSocket.
 * Handles connection states, errors, and data transformation automatically with active filtering.
 */
export const ConnectedActiveNetworkDisplayBackend: React.FC<
  ConnectedActiveNetworkDisplayBackendProps
> = ({
  wsClient,
  className,
  maxInterfaces = 10,
  showDiagnostics = false,
  showFilterControls = false,
  filterConfig = {},
}) => {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    wsClient.getConnectionState()
  );
  const [error, setError] = useState<Error | null>(null);
  const [lastDataUpdate, setLastDataUpdate] = useState<number | null>(null);

  /**
   * Handle metrics updates from WebSocket
   */
  const handleMetricsUpdate = useCallback((newMetrics: SystemMetrics) => {
    setMetrics(newMetrics);
    setLastDataUpdate(Date.now());
    setError(null); // Clear errors on successful data
  }, []);

  /**
   * Handle WebSocket errors
   */
  const handleError = useCallback((wsError: Error) => {
    setError(wsError);
    console.error('Backend WebSocket error:', wsError);
  }, []);

  /**
   * Handle connection state changes
   */
  const handleConnectionChange = useCallback(() => {
    const newState = wsClient.getConnectionState();
    setConnectionState(newState);

    if (newState === ConnectionState.CONNECTED) {
      setError(null); // Clear errors on successful connection
    }
  }, [wsClient]);

  /**
   * Setup WebSocket event listeners
   */
  useEffect(() => {
    const unsubscribeMetrics = wsClient.onMetrics(handleMetricsUpdate);
    const unsubscribeError = wsClient.onError(handleError);
    const unsubscribeConnect = wsClient.onConnect(handleConnectionChange);
    const unsubscribeDisconnect = wsClient.onDisconnect(handleConnectionChange);

    // Update initial connection state
    setConnectionState(wsClient.getConnectionState());

    return () => {
      unsubscribeMetrics();
      unsubscribeError();
      unsubscribeConnect();
      unsubscribeDisconnect();
    };
  }, [wsClient, handleMetricsUpdate, handleError, handleConnectionChange]);

  /**
   * Transform backend network data to raw interface format
   */
  const transformBackendNetworkData = useCallback((): NetworkInterface[] => {
    if (!metrics || !metrics.network || metrics.network.length === 0) {
      return [];
    }

    return metrics.network.map(network => ({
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
  }, [metrics]);

  /**
   * Create error information from WebSocket state
   */
  const createErrorInfo = useCallback((): NetworkError | null => {
    if (!error) return null;

    // Determine error type based on connection state and error message
    let errorType: NetworkError['type'] = 'collection';

    if (connectionState === ConnectionState.FAILED) {
      errorType = 'initialization';
    } else if (connectionState === ConnectionState.DISCONNECTED) {
      errorType = 'unavailable';
    } else if (error.message.includes('timeout')) {
      errorType = 'timeout';
    } else if (
      error.message.includes('permission') ||
      error.message.includes('access')
    ) {
      errorType = 'permission';
    }

    return {
      type: errorType,
      message: error.message,
      details: `Connection State: ${connectionState}\nLast Data: ${
        lastDataUpdate ? new Date(lastDataUpdate).toISOString() : 'Never'
      }`,
      retryable: connectionState !== ConnectionState.FAILED,
      timestamp: Date.now(),
    };
  }, [error, connectionState, lastDataUpdate]);

  /**
   * Create availability status from connection state
   */
  const createAvailabilityStatus =
    useCallback((): NetworkAvailability | null => {
      const isConnected = connectionState === ConnectionState.CONNECTED;
      const hasRecentData =
        lastDataUpdate && Date.now() - lastDataUpdate < 10000; // 10 seconds

      return {
        available: isConnected && hasRecentData,
        reason: !isConnected
          ? `Backend server ${connectionState}`
          : !hasRecentData
            ? 'No recent data from backend'
            : undefined,
        lastChecked: Date.now(),
        supportedFeatures: {
          basicStats: isConnected,
          realTimeRates: isConnected && hasRecentData,
          interfaceDetails: isConnected, // Backend provides more interface details
          networkInfo: isConnected,
          // activeFiltering: true, // Active filtering is supported (custom property)
          // interfaceTypeDetection: true, // Interface type detection is supported (custom property)
          // trafficAnalysis: isConnected && hasRecentData, // Traffic analysis available (custom property)
        },
        browserApis: {
          networkInformation: false, // Not used for backend mode
          performanceApi: false, // Not used for backend mode
          navigatorConnection: false, // Not used for backend mode
        },
      };
    }, [connectionState, lastDataUpdate]);

  /**
   * Handle retry attempts
   */
  const handleRetry = useCallback(async () => {
    try {
      setError(null);
      wsClient.resetReconnectAttempts();

      if (
        connectionState === ConnectionState.DISCONNECTED ||
        connectionState === ConnectionState.FAILED
      ) {
        wsClient.connect();
      }
    } catch (retryError) {
      console.error('Network monitor retry failed:', retryError);
      setError(retryError as Error);
    }
  }, [wsClient, connectionState]);

  /**
   * Handle error clearing
   */
  const handleClearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Handle diagnostic requests
   */
  const handleRunDiagnostics = useCallback(async () => {
    try {
      console.log('Running backend network diagnostics...');
      console.log('Connection State:', connectionState);
      console.log(
        'Last Data Update:',
        lastDataUpdate ? new Date(lastDataUpdate).toISOString() : 'Never'
      );
      console.log('Current Metrics:', metrics);
      console.log(
        'WebSocket Reconnect Attempts:',
        wsClient.getReconnectAttempts()
      );
    } catch (diagnosticError) {
      console.error(
        'Failed to run backend network diagnostics:',
        diagnosticError
      );
    }
  }, [connectionState, lastDataUpdate, metrics, wsClient]);

  // Determine loading state
  const isLoading = useMemo(() => {
    return (
      connectionState === ConnectionState.CONNECTING ||
      connectionState === ConnectionState.RECONNECTING ||
      (connectionState === ConnectionState.CONNECTED && !metrics)
    );
  }, [connectionState, metrics]);

  // Memoize computed values
  const rawNetworkData = useMemo(
    () => transformBackendNetworkData(),
    [transformBackendNetworkData]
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
      isLoading={isLoading}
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
      dataSource="backend"
    />
  );
};
