/**
 * Network Display Component
 * Displays real-time network usage with CRT styling and theme integration
 */

import React from 'react';
import { useTheme } from '../../themes';
import {
  NetworkActivity,
  NetworkActivityDot,
  NetworkContainer,
  NetworkHeader,
  NetworkInfo,
  NetworkItem,
  NetworkList,
  NetworkName,
  NetworkStatItem,
  NetworkStatLabel,
  NetworkStats,
  NetworkStatus,
  NetworkStatValue,
  NetworkTrafficBar,
  NetworkTrafficBars,
  NetworkTrafficFill,
  NetworkTrafficLabel,
} from './network-display.styles';

/**
 * Network Interface Data Interface
 */
export interface NetworkData {
  /** Interface name */
  name: string;
  /** Interface status */
  status: 'up' | 'down' | 'unknown';
  /** Bytes received */
  bytesReceived: number;
  /** Bytes transmitted */
  bytesTransmitted: number;
  /** Packets received */
  packetsReceived: number;
  /** Packets transmitted */
  packetsTransmitted: number;
  /** Receive rate in bytes per second (optional) */
  receiveRate?: number;
  /** Transmit rate in bytes per second (optional) */
  transmitRate?: number;
  /** Interface type (optional) */
  interfaceType?: string;
  /** IP address (optional) */
  ipAddress?: string;
}

/**
 * Error information for network monitoring
 */
export interface NetworkError {
  /** Error type */
  type:
    | 'initialization'
    | 'collection'
    | 'unavailable'
    | 'permission'
    | 'timeout';
  /** Error message */
  message: string;
  /** Detailed error information */
  details?: string;
  /** Whether this error is retryable */
  retryable: boolean;
  /** Timestamp when error occurred */
  timestamp: number;
  /** Specific interface that failed (if applicable) */
  interfaceName?: string;
}

/**
 * Availability status for network metrics
 */
export interface NetworkAvailability {
  /** Whether network metrics are available */
  available: boolean;
  /** Reason if not available */
  reason?: string;
  /** Last time availability was checked */
  lastChecked: number;
  /** Supported features */
  supportedFeatures: {
    basicStats: boolean;
    realTimeRates: boolean;
    interfaceDetails: boolean;
    networkInfo: boolean;
  };
  /** Available browser APIs */
  browserApis: {
    networkInformation: boolean;
    performanceApi: boolean;
    navigatorConnection: boolean;
  };
}

/**
 * Network Display Props
 */
export interface NetworkDisplayProps {
  /** Array of network interface data */
  interfaces: NetworkData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Error information */
  error?: NetworkError | null;
  /** Availability status */
  availability?: NetworkAvailability | null;
  /** Whether to show diagnostic information */
  showDiagnostics?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback for retry attempts */
  onRetry?: () => void;
  /** Callback for clearing errors */
  onClearError?: () => void;
  /** Callback for running diagnostics */
  onRunDiagnostics?: () => void;
}

/**
 * Network Display Component
 * Renders network interface data with theme-aware CRT styling
 */
export const NetworkDisplay: React.FC<NetworkDisplayProps> = ({
  interfaces = [],
  isLoading = false,
  error = null,
  availability = null,
  showDiagnostics = false,
  className,
  onRetry,
  onClearError,
  onRunDiagnostics,
}) => {
  const { themeConfig } = useTheme();

  /**
   * Format bytes to human readable format
   */
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  /**
   * Format bytes per second for rate display
   */
  const formatBytesPerSec = (bytesPerSec: number): string => {
    return `${formatBytes(bytesPerSec)}/s`;
  };

  /**
   * Format packet count
   */
  const formatPackets = (packets: number): string => {
    if (packets < 1000) return packets.toString();
    if (packets < 1000000) return `${(packets / 1000).toFixed(1)}K`;
    if (packets < 1000000000) return `${(packets / 1000000).toFixed(1)}M`;
    return `${(packets / 1000000000).toFixed(1)}B`;
  };

  /**
   * Get traffic intensity color based on rate
   */
  const getTrafficColor = (rate: number): string => {
    if (rate > 100 * 1024 * 1024) return '#ff4444'; // > 100MB/s - red
    if (rate > 10 * 1024 * 1024) return '#ffaa44'; // > 10MB/s - orange
    if (rate > 1024 * 1024) return '#ffff44'; // > 1MB/s - yellow
    return themeConfig.colors.primary; // Normal - theme color
  };

  /**
   * Calculate traffic bar percentage (max 100MB/s = 100%)
   */
  const getTrafficPercentage = (rate: number): number => {
    const maxRate = 100 * 1024 * 1024; // 100MB/s
    return Math.min(100, (rate / maxRate) * 100);
  };

  /**
   * Get error severity color
   */
  const getErrorColor = (errorType: NetworkError['type']): string => {
    switch (errorType) {
      case 'initialization':
      case 'collection':
        return '#ff4444'; // Critical - red
      case 'timeout':
        return '#ffaa44'; // Warning - orange
      case 'unavailable':
      case 'permission':
        return '#ffff44'; // Info - yellow
      default:
        return themeConfig.colors.primary;
    }
  };

  /**
   * Format error message for display
   */
  const formatErrorMessage = (error: NetworkError): string => {
    const baseMessage = error.message;
    if (error.interfaceName) {
      return `${error.interfaceName}: ${baseMessage}`;
    }
    return baseMessage;
  };

  /**
   * Render error state with detailed information
   */
  const renderErrorState = () => {
    if (!error) return null;

    const errorColor = getErrorColor(error.type);
    const canRetry = error.retryable && onRetry;

    return (
      <div
        className="crt-error-panel"
        style={{
          border: `1px solid ${errorColor}`,
          padding: '12px',
          margin: '8px 0',
          backgroundColor: `${errorColor}10`,
        }}
      >
        <div
          className="crt-text"
          style={{ color: errorColor, fontWeight: 'bold' }}
        >
          NETWORK MONITOR ERROR
        </div>

        <div className="crt-text" style={{ margin: '8px 0' }}>
          {formatErrorMessage(error)}
        </div>

        {error.details && (
          <div
            className="crt-text"
            style={{
              fontSize: '12px',
              opacity: 0.8,
              margin: '4px 0',
              fontFamily: 'monospace',
            }}
          >
            Details: {error.details}
          </div>
        )}

        <div
          className="crt-text"
          style={{ fontSize: '11px', opacity: 0.6, margin: '4px 0' }}
        >
          Error Type: {error.type.toUpperCase()} | Time:{' '}
          {new Date(error.timestamp).toLocaleTimeString()} | Retryable:{' '}
          {error.retryable ? 'YES' : 'NO'}
        </div>

        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          {canRetry && (
            <button
              onClick={onRetry}
              className="crt-interactive"
              style={{
                background: 'transparent',
                border: `1px solid ${errorColor}`,
                color: errorColor,
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              RETRY
            </button>
          )}

          {onClearError && (
            <button
              onClick={onClearError}
              className="crt-interactive"
              style={{
                background: 'transparent',
                border: `1px solid ${themeConfig.colors.secondary}`,
                color: themeConfig.colors.secondary,
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              DISMISS
            </button>
          )}

          {onRunDiagnostics && (
            <button
              onClick={onRunDiagnostics}
              className="crt-interactive"
              style={{
                background: 'transparent',
                border: `1px solid ${themeConfig.colors.accent}`,
                color: themeConfig.colors.accent,
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              DIAGNOSE
            </button>
          )}
        </div>
      </div>
    );
  };

  /**
   * Render availability status with browser API information
   */
  const renderAvailabilityStatus = () => {
    if (!availability || !showDiagnostics) return null;

    const statusColor = availability.available
      ? themeConfig.colors.primary
      : '#ffaa44';

    return (
      <div
        className="crt-availability-panel"
        style={{
          border: `1px solid ${statusColor}`,
          padding: '8px',
          margin: '8px 0',
          backgroundColor: `${statusColor}08`,
        }}
      >
        <div
          className="crt-text"
          style={{ color: statusColor, fontSize: '12px', fontWeight: 'bold' }}
        >
          NETWORK METRICS AVAILABILITY
        </div>

        <div className="crt-text" style={{ fontSize: '11px', margin: '4px 0' }}>
          Status: {availability.available ? 'AVAILABLE' : 'LIMITED'}
          {availability.reason && ` (${availability.reason})`}
        </div>

        <div
          className="crt-text"
          style={{ fontSize: '10px', opacity: 0.7, margin: '2px 0' }}
        >
          Features: Basic Stats:{' '}
          {availability.supportedFeatures.basicStats ? 'YES' : 'NO'} | Real-time
          Rates: {availability.supportedFeatures.realTimeRates ? 'YES' : 'NO'} |
          Interface Details:{' '}
          {availability.supportedFeatures.interfaceDetails ? 'YES' : 'NO'} |
          Network Info:{' '}
          {availability.supportedFeatures.networkInfo ? 'YES' : 'NO'}
        </div>

        <div
          className="crt-text"
          style={{ fontSize: '10px', opacity: 0.7, margin: '2px 0' }}
        >
          Browser APIs: Network Info:{' '}
          {availability.browserApis.networkInformation ? 'YES' : 'NO'} |
          Performance: {availability.browserApis.performanceApi ? 'YES' : 'NO'}{' '}
          | Navigator Connection:{' '}
          {availability.browserApis.navigatorConnection ? 'YES' : 'NO'}
        </div>

        <div className="crt-text" style={{ fontSize: '10px', opacity: 0.6 }}>
          Last Checked:{' '}
          {new Date(availability.lastChecked).toLocaleTimeString()}
        </div>
      </div>
    );
  };

  /**
   * Render progressive loading state
   */
  if (isLoading) {
    return (
      <NetworkContainer className={`crt-loading ${className || ''}`}>
        <NetworkHeader>NETWORK MONITOR</NetworkHeader>
        <div className="crt-text">
          {error
            ? 'Retrying network metrics collection...'
            : 'Collecting network metrics...'}
        </div>
        {error && renderErrorState()}
        {renderAvailabilityStatus()}
      </NetworkContainer>
    );
  }

  return (
    <NetworkContainer className={className}>
      <NetworkHeader>NETWORK MONITOR</NetworkHeader>

      {/* Error State Display */}
      {error && renderErrorState()}

      {/* Availability Status */}
      {renderAvailabilityStatus()}

      <NetworkList>
        {interfaces.map((iface, index) => (
          <NetworkItem key={`${iface.name}-${index}`}>
            {/* Interface Information */}
            <NetworkInfo>
              <NetworkName>
                {iface.name}
                <NetworkActivity>
                  <NetworkActivityDot
                    $active={
                      iface.status === 'up' && (iface.receiveRate || 0) > 0
                    }
                    $color={themeConfig.colors.accent}
                  />
                </NetworkActivity>
              </NetworkName>
              <NetworkStatus $status={iface.status}>
                {iface.status.toUpperCase()}
                {iface.ipAddress && ` • ${iface.ipAddress}`}
                {iface.interfaceType && ` • ${iface.interfaceType}`}
              </NetworkStatus>
            </NetworkInfo>

            {/* Traffic Bars */}
            {(iface.receiveRate !== undefined ||
              iface.transmitRate !== undefined) && (
              <NetworkTrafficBars>
                {/* Receive Traffic */}
                {iface.receiveRate !== undefined && (
                  <NetworkTrafficBar>
                    <NetworkTrafficLabel>RX:</NetworkTrafficLabel>
                    <NetworkTrafficFill
                      $progress={getTrafficPercentage(iface.receiveRate)}
                      $color={getTrafficColor(iface.receiveRate)}
                      $direction="rx"
                    />
                    <NetworkTrafficLabel>
                      {formatBytesPerSec(iface.receiveRate)}
                    </NetworkTrafficLabel>
                  </NetworkTrafficBar>
                )}

                {/* Transmit Traffic */}
                {iface.transmitRate !== undefined && (
                  <NetworkTrafficBar>
                    <NetworkTrafficLabel>TX:</NetworkTrafficLabel>
                    <NetworkTrafficFill
                      $progress={getTrafficPercentage(iface.transmitRate)}
                      $color={getTrafficColor(iface.transmitRate)}
                      $direction="tx"
                    />
                    <NetworkTrafficLabel>
                      {formatBytesPerSec(iface.transmitRate)}
                    </NetworkTrafficLabel>
                  </NetworkTrafficBar>
                )}
              </NetworkTrafficBars>
            )}

            {/* Network Statistics */}
            <NetworkStats>
              <NetworkStatItem>
                <NetworkStatLabel>RX BYTES:</NetworkStatLabel>
                <NetworkStatValue>
                  {formatBytes(iface.bytesReceived)}
                </NetworkStatValue>
              </NetworkStatItem>

              <NetworkStatItem>
                <NetworkStatLabel>TX BYTES:</NetworkStatLabel>
                <NetworkStatValue>
                  {formatBytes(iface.bytesTransmitted)}
                </NetworkStatValue>
              </NetworkStatItem>

              <NetworkStatItem>
                <NetworkStatLabel>RX PACKETS:</NetworkStatLabel>
                <NetworkStatValue>
                  {formatPackets(iface.packetsReceived)}
                </NetworkStatValue>
              </NetworkStatItem>

              <NetworkStatItem>
                <NetworkStatLabel>TX PACKETS:</NetworkStatLabel>
                <NetworkStatValue>
                  {formatPackets(iface.packetsTransmitted)}
                </NetworkStatValue>
              </NetworkStatItem>
            </NetworkStats>
          </NetworkItem>
        ))}
      </NetworkList>

      {interfaces.length === 0 && !error && (
        <div
          className="crt-no-data-panel"
          style={{
            textAlign: 'center',
            padding: '20px',
            border: `1px solid ${themeConfig.colors.secondary}`,
            backgroundColor: `${themeConfig.colors.secondary}08`,
          }}
        >
          <div className="crt-text" style={{ marginBottom: '8px' }}>
            No network interfaces available
          </div>
          <div className="crt-text" style={{ fontSize: '12px', opacity: 0.7 }}>
            {availability?.available === false
              ? 'Network monitoring limited in browser environment'
              : 'Waiting for network interface data...'}
          </div>
          {availability?.browserApis && (
            <div
              className="crt-text"
              style={{ fontSize: '11px', opacity: 0.6, marginTop: '4px' }}
            >
              Browser support:{' '}
              {availability.browserApis.networkInformation
                ? 'Network Info API available'
                : 'Limited API support'}
            </div>
          )}
          {onRetry && (
            <button
              onClick={onRetry}
              className="crt-interactive"
              style={{
                background: 'transparent',
                border: `1px solid ${themeConfig.colors.primary}`,
                color: themeConfig.colors.primary,
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: '12px',
                marginTop: '8px',
              }}
            >
              REFRESH
            </button>
          )}
        </div>
      )}
    </NetworkContainer>
  );
};
