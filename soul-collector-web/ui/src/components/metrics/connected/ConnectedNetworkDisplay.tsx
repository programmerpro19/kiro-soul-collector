/**
 * Connected Network Display Component
 *
 * Network Display component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time network interface data.
 */

import React from 'react';
import { useMetricsManager } from '../../../hooks';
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
}

/**
 * Connected Network Display Component
 *
 * Wraps the NetworkDisplay component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedNetworkDisplay: React.FC<
  ConnectedNetworkDisplayProps
> = ({ className, maxInterfaces = 10, showActiveOnly = true }) => {
  const metricsManager = useMetricsManager({
    pollingInterval: 1500, // Moderate polling for network metrics
    enableMonitoring: true,
  });

  /**
   * Transform WASM network data to component format
   */
  const transformNetworkData = (): NetworkData[] => {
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
  };

  /**
   * Handle error state
   */
  if (metricsManager.hasErrors && metricsManager.error) {
    return (
      <div className={`crt-error ${className || ''}`}>
        <div className="crt-text" style={{ color: '#ff4444' }}>
          Network Monitor Error: {metricsManager.error.message}
        </div>
        <button
          onClick={metricsManager.clearErrors}
          style={{
            marginTop: '8px',
            background: 'transparent',
            border: '1px solid #ff4444',
            color: '#ff4444',
            padding: '4px 8px',
            cursor: 'pointer',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  /**
   * Handle loading state
   */
  if (metricsManager.isLoading || !metricsManager.isInitialized) {
    return (
      <NetworkDisplay interfaces={[]} isLoading={true} className={className} />
    );
  }

  /**
   * Handle no data state
   */
  if (!metricsManager.metrics.networks.length) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No network data available</div>
        <button
          onClick={metricsManager.refresh}
          style={{
            marginTop: '8px',
            background: 'transparent',
            border: '1px solid currentColor',
            color: 'inherit',
            padding: '4px 8px',
            cursor: 'pointer',
          }}
        >
          Refresh
        </button>
      </div>
    );
  }

  // Render with live data
  const networkData = transformNetworkData();

  return (
    <NetworkDisplay
      interfaces={networkData}
      isLoading={metricsManager.isFetching}
      className={className}
    />
  );
};
