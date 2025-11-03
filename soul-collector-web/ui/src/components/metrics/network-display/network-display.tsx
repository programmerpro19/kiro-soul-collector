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
 * Network Display Props
 */
export interface NetworkDisplayProps {
  /** Array of network interface data */
  interfaces: NetworkData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
}

/**
 * Network Display Component
 * Renders network interface data with theme-aware CRT styling
 */
export const NetworkDisplay: React.FC<NetworkDisplayProps> = ({
  interfaces = [],
  isLoading = false,
  className,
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
   * Render loading state
   */
  if (isLoading) {
    return (
      <NetworkContainer className={`crt-loading ${className || ''}`}>
        <NetworkHeader>NETWORK MONITOR</NetworkHeader>
        <div className="crt-text">Collecting network metrics...</div>
      </NetworkContainer>
    );
  }

  return (
    <NetworkContainer className={className}>
      <NetworkHeader>NETWORK MONITOR</NetworkHeader>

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

      {interfaces.length === 0 && (
        <div
          className="crt-text"
          style={{ textAlign: 'center', padding: '20px' }}
        >
          No network interfaces available
        </div>
      )}
    </NetworkContainer>
  );
};
