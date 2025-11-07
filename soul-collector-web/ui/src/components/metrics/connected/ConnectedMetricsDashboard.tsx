/**
 * Connected Metrics Dashboard Component
 *
 * Complete metrics dashboard that displays all system metrics using live WASM data.
 * Provides a comprehensive view of system health with real-time updates.
 */

import React, { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';
import { useMetricsContext } from '../../../context/MetricsContext';
import { useTheme } from '../../themes';
import {
  ConnectedCpuMonitor,
  ConnectedDiskMonitor,
  ConnectedGpuMonitor,
  ConnectedMemoryDisplay,
  ConnectedNetworkDisplay,
  ConnectedSystemInfo,
} from './index';

/**
 * Dashboard container with CRT styling
 */
const DashboardContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  min-height: 100vh;
  background: ${props => props.theme.colors.background};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};

  /* CRT screen effects */
  position: relative;

  &::before {
    content: '';
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      transparent 50%,
      ${props => props.theme.colors.scanline} 50%
    );
    background-size: 100% 4px;
    pointer-events: none;
    opacity: ${props => props.theme.effects.scanlineOpacity};
    z-index: 1000;
  }
`;

/**
 * Dashboard header with status and controls
 */
const DashboardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.3);
  margin-bottom: 8px;
`;

const DashboardTitle = styled.h1`
  margin: 0;
  font-size: 24px;
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  letter-spacing: 2px;
`;

const StatusIndicator = styled.div<{
  $status: 'healthy' | 'warning' | 'error' | 'loading';
}>`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;

  &::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${props => {
      switch (props.$status) {
        case 'healthy':
          return '#00ff00';
        case 'warning':
          return '#ffff00';
        case 'error':
          return '#ff0000';
        case 'loading':
          return '#888888';
        default:
          return '#888888';
      }
    }};
    animation: ${props =>
      props.$status === 'loading' ? 'pulse 1s infinite' : 'none'};
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.3;
    }
  }
`;

const ControlsContainer = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const ControlButton = styled.button`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 6px 12px;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

/**
 * Metrics grid layout
 */
const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: 16px;
  width: 100%;

  /* Responsive breakpoints */
  @media (max-width: 1200px) {
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  @media (max-width: 480px) {
    gap: 8px;
  }
`;

/**
 * Error display component
 */
const ErrorDisplay = styled.div`
  padding: 20px;
  border: 1px solid #ff4444;
  background: rgba(255, 68, 68, 0.1);
  color: #ff4444;
  text-align: center;
  margin: 20px 0;
`;

/**
 * Connected Metrics Dashboard Props
 */
export interface ConnectedMetricsDashboardProps {
  /** Custom class name */
  className?: string;
  /** Whether to show GPU monitor (default: true) */
  showGpu?: boolean;
  /** Whether to show system info (default: true) */
  showSystemInfo?: boolean;
  /** Polling interval in milliseconds (default: 1000) */
  pollingInterval?: number;
}

/**
 * Connected Metrics Dashboard Component
 *
 * Complete dashboard showing all system metrics with live data from WASM bridge.
 * Includes status indicators, controls, and error handling.
 */
export const ConnectedMetricsDashboard: React.FC<
  ConnectedMetricsDashboardProps
> = ({
  className,
  showGpu = true,
  showSystemInfo = true,
  pollingInterval: _pollingInterval = 1000,
}) => {
  const { themeConfig } = useTheme();
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Get metrics manager from context
  const { metricsManager, metricsStatus } = useMetricsContext();

  // Ensure monitoring is started on mount
  useEffect(() => {
    if (
      metricsManager.isInitialized &&
      !metricsManager.isMonitoring &&
      autoRefresh
    ) {
      metricsManager.startMonitoring().catch(error => {
        console.error('Failed to start monitoring on mount:', error);
      });
    }
  }, [
    metricsManager.isInitialized,
    metricsManager.isMonitoring,
    autoRefresh,
    metricsManager,
  ]);

  /**
   * Get status indicator type
   */
  const getStatusType = (): 'healthy' | 'warning' | 'error' | 'loading' => {
    if (metricsManager.isLoading || metricsManager.isInitializing) {
      return 'loading';
    }
    if (metricsManager.hasErrors) {
      return 'error';
    }
    if (metricsStatus.hasActiveAlerts) {
      return 'warning';
    }
    if (metricsStatus.isHealthy) {
      return 'healthy';
    }
    return 'warning';
  };

  /**
   * Get status text
   */
  const getStatusText = (): string => {
    if (metricsManager.isInitializing) {
      return 'Initializing...';
    }
    if (metricsManager.isLoading) {
      return 'Loading metrics...';
    }
    if (metricsManager.hasErrors) {
      return `Error: ${metricsManager.error?.message || 'Unknown error'}`;
    }
    if (metricsStatus.hasActiveAlerts) {
      return `${metricsStatus.alertCount} active alerts`;
    }
    if (metricsManager.isMonitoring) {
      return 'Monitoring active';
    }
    if (metricsStatus.isHealthy) {
      return 'System healthy';
    }
    return 'Monitoring paused';
  };

  /**
   * Toggle auto-refresh
   */
  const handleToggleAutoRefresh = useCallback(async () => {
    if (autoRefresh) {
      await metricsManager.stopMonitoring();
      setAutoRefresh(false);
    } else {
      await metricsManager.startMonitoring();
      setAutoRefresh(true);
    }
  }, [autoRefresh, metricsManager]);

  /**
   * Manual refresh
   */
  const handleRefresh = useCallback(async () => {
    await metricsManager.refresh();
  }, [metricsManager]);

  /**
   * Clear errors
   */
  const handleClearErrors = useCallback(() => {
    metricsManager.clearErrors();
  }, [metricsManager]);

  return (
    <DashboardContainer className={className} theme={themeConfig}>
      <DashboardHeader theme={themeConfig}>
        <DashboardTitle theme={themeConfig}>
          SOUL COLLECTOR - SYSTEM METRICS
        </DashboardTitle>

        <ControlsContainer>
          <StatusIndicator $status={getStatusType()}>
            {getStatusText()}
          </StatusIndicator>

          <ControlButton
            theme={themeConfig}
            onClick={handleToggleAutoRefresh}
            disabled={metricsManager.isInitializing}
          >
            {autoRefresh ? 'PAUSE' : 'RESUME'}
          </ControlButton>

          <ControlButton
            theme={themeConfig}
            onClick={handleRefresh}
            disabled={
              metricsManager.isInitializing || metricsManager.isFetching
            }
          >
            REFRESH
          </ControlButton>

          {metricsManager.hasErrors && (
            <ControlButton theme={themeConfig} onClick={handleClearErrors}>
              CLEAR ERRORS
            </ControlButton>
          )}
        </ControlsContainer>
      </DashboardHeader>

      {/* Critical error display */}
      {metricsManager.hasErrors && !metricsManager.isInitialized && (
        <ErrorDisplay>
          <div>Failed to initialize metrics system</div>
          <div style={{ fontSize: '14px', marginTop: '8px' }}>
            {metricsManager.error?.message}
          </div>
          <ControlButton
            theme={themeConfig}
            onClick={metricsManager.initialize}
            style={{ marginTop: '12px' }}
          >
            RETRY INITIALIZATION
          </ControlButton>
        </ErrorDisplay>
      )}

      {/* Metrics grid */}
      <MetricsGrid>
        <ConnectedCpuMonitor />
        <ConnectedMemoryDisplay />
        <ConnectedDiskMonitor />
        <ConnectedNetworkDisplay />
        {showGpu && <ConnectedGpuMonitor />}
        {showSystemInfo && <ConnectedSystemInfo />}
      </MetricsGrid>

      {/* Resource events summary */}
      {metricsStatus.hasActiveAlerts && (
        <div
          style={{
            padding: '12px',
            border: '1px solid #ffff44',
            background: 'rgba(255, 255, 68, 0.1)',
            color: '#ffff44',
            marginTop: '16px',
          }}
        >
          <div>Active Alerts: {metricsStatus.alertCount}</div>
          {metricsStatus.hasRecentActivity && (
            <div style={{ fontSize: '12px', marginTop: '4px' }}>
              Recent activity detected in system resources
            </div>
          )}
        </div>
      )}
    </DashboardContainer>
  );
};
