/**
 * Enhanced Connection Status Component
 *
 * Provides detailed connection status information with real-time updates
 * based on WebSocket connection state and data freshness tracking.
 */

import React from 'react';
import styled from 'styled-components';
import { ThemedProps } from '../../styles/styled-components';
import { useTheme } from '../themes';

/**
 * Connection status types based on requirements
 */
export type ConnectionStatus =
  | 'online' // Connected AND receiving data
  | 'connected-no-data' // Connected BUT no recent data
  | 'connecting' // Connection attempt in progress
  | 'offline' // Not connected
  | 'error'; // Connection failed with error

/**
 * Enhanced connection status props
 */
export interface EnhancedConnectionStatusProps {
  /** Whether WebSocket is connected */
  isConnected: boolean;
  /** Whether connection attempt is in progress */
  isConnecting: boolean;
  /** Whether connection has failed */
  isFailed: boolean;
  /** Timestamp of last data update (null if no data received) */
  lastDataUpdate?: number | null;
  /** Current error if any */
  error?: Error | null;
  /** Data freshness threshold in milliseconds (default: 5000) */
  dataFreshnessThreshold?: number;
  /** Additional CSS class name */
  className?: string;
}

/**
 * Connection state derived from props
 */
interface ConnectionState {
  status: ConnectionStatus;
  displayText: string;
  indicator: 'green' | 'yellow' | 'red' | 'gray' | 'blue';
  lastUpdateText?: string;
}

/**
 * Styled components
 */
const StatusContainer = styled.div<ThemedProps>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
`;

const StatusIndicator = styled.div<ThemedProps & { $color: string }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => props.$color};
  box-shadow: 0 0 6px ${props => props.$color}80;
  animation: ${props =>
    props.$color === '#ffff00' || props.$color === '#0088ff'
      ? 'pulse 1.5s infinite'
      : 'none'};

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.6;
      transform: scale(0.8);
    }
  }
`;

const StatusText = styled.span<ThemedProps>`
  color: ${props => props.theme.colors.primary};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  flex: 1;
`;

const LastUpdateText = styled.span<ThemedProps>`
  color: ${props => props.theme.colors.secondary};
  font-size: ${props => props.theme.typography.fontSize.small};
  opacity: 0.8;
`;

/**
 * Get indicator color based on status
 */
const getIndicatorColor = (indicator: ConnectionState['indicator']): string => {
  switch (indicator) {
    case 'green':
      return '#00ff00';
    case 'yellow':
      return '#ffff00';
    case 'red':
      return '#ff4444';
    case 'blue':
      return '#0088ff';
    case 'gray':
      return '#888888';
    default:
      return '#888888';
  }
};

/**
 * Format time difference for display
 */
const formatTimeDifference = (timestamp: number): string => {
  const now = Date.now();
  const diff = now - timestamp;

  if (diff < 1000) return 'just now';
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return `${Math.floor(diff / 3600000)}h ago`;
};

/**
 * Derive connection state from props
 */
const deriveConnectionState = (
  props: EnhancedConnectionStatusProps
): ConnectionState => {
  const {
    isConnected,
    isConnecting,
    isFailed,
    lastDataUpdate,
    error,
    dataFreshnessThreshold = 5000,
  } = props;

  // Error state takes precedence
  if (error || isFailed) {
    return {
      status: 'error',
      displayText: error?.message || 'Connection failed',
      indicator: 'red',
    };
  }

  // Connecting state
  if (isConnecting) {
    return {
      status: 'connecting',
      displayText: 'Connecting...',
      indicator: 'blue',
    };
  }

  // Offline state
  if (!isConnected) {
    return {
      status: 'offline',
      displayText: 'Server offline',
      indicator: 'gray',
    };
  }

  // Connected states - check data freshness
  if (lastDataUpdate === null || lastDataUpdate === undefined) {
    return {
      status: 'connected-no-data',
      displayText: 'Connected - No data',
      indicator: 'yellow',
    };
  }

  const now = Date.now();
  const dataAge = now - lastDataUpdate;

  if (dataAge <= dataFreshnessThreshold) {
    return {
      status: 'online',
      displayText: 'Online',
      indicator: 'green',
      lastUpdateText: formatTimeDifference(lastDataUpdate),
    };
  } else {
    return {
      status: 'connected-no-data',
      displayText: 'Connected - No data',
      indicator: 'yellow',
      lastUpdateText: formatTimeDifference(lastDataUpdate),
    };
  }
};

/**
 * Enhanced Connection Status Component
 *
 * Displays detailed connection status with real-time updates based on
 * WebSocket connection state and data freshness.
 */
export const EnhancedConnectionStatus: React.FC<
  EnhancedConnectionStatusProps
> = props => {
  const { themeConfig } = useTheme();
  const connectionState = deriveConnectionState(props);
  const indicatorColor = getIndicatorColor(connectionState.indicator);

  return (
    <StatusContainer
      theme={themeConfig}
      className={props.className}
      data-testid="enhanced-connection-status"
      data-status={connectionState.status}
    >
      <StatusIndicator
        theme={themeConfig}
        $color={indicatorColor}
        data-testid="status-indicator"
      />
      <StatusText theme={themeConfig} data-testid="status-text">
        {connectionState.displayText}
      </StatusText>
      {connectionState.lastUpdateText && (
        <LastUpdateText theme={themeConfig} data-testid="last-update-text">
          {connectionState.lastUpdateText}
        </LastUpdateText>
      )}
    </StatusContainer>
  );
};

/**
 * Hook for enhanced connection status logic
 *
 * Provides the connection state derivation logic as a reusable hook
 * for components that need to determine connection status.
 */
export const useEnhancedConnectionStatus = (
  props: EnhancedConnectionStatusProps
): ConnectionState => {
  return deriveConnectionState(props);
};
