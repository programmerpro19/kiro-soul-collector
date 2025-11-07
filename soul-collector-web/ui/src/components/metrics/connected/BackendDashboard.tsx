/**
 * Backend Dashboard Component
 *
 * Complete metrics dashboard that displays all system metrics using backend server data.
 * Connects to soul-web-server via WebSocket for real-time native system access.
 */

import React, { useCallback } from 'react';
import styled from 'styled-components';
import { useBackendMetrics } from '../../../hooks/useBackendMetrics';
import { useTheme } from '../../themes';
import { CpuMonitor } from '../cpu-monitor';
import { DiskMonitor } from '../disk-monitor';
import { GpuMonitor } from '../gpu-monitor';
import { MemoryDisplay } from '../memory-display';
import { NetworkDisplay } from '../network-display';
import { SystemInfo } from '../system-info';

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
  $status: 'connected' | 'connecting' | 'disconnected' | 'failed';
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
        case 'connected':
          return '#00ff00';
        case 'connecting':
          return '#ffff00';
        case 'disconnected':
          return '#888888';
        case 'failed':
          return '#ff0000';
        default:
          return '#888888';
      }
    }};
    animation: ${props =>
      props.$status === 'connecting' ? 'pulse 1s infinite' : 'none'};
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
 * Connection info display
 */
const ConnectionInfo = styled.div`
  padding: 12px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.2);
  font-size: 12px;
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

/**
 * Backend Dashboard Props
 */
export interface BackendDashboardProps {
  /** Custom class name */
  className?: string;
  /** Whether to show GPU monitor (default: true) */
  showGpu?: boolean;
  /** Whether to show system info (default: true) */
  showSystemInfo?: boolean;
  /** Whether to show diagnostic panel (default: true) */
  showDiagnostics?: boolean;
  /** Backend WebSocket URL (default: ws://localhost:8080/ws) */
  wsUrl?: string;
}

/**
 * Backend Dashboard Component
 *
 * Complete dashboard showing all system metrics with live data from backend server.
 * Includes connection status, controls, and error handling.
 */
export const BackendDashboard: React.FC<BackendDashboardProps> = ({
  className,
  showGpu = true,
  showSystemInfo = true,
  showDiagnostics = true,
  wsUrl = 'ws://localhost:8080/ws',
}) => {
  const { themeConfig } = useTheme();

  // Connect to backend metrics
  const {
    metrics,
    connectionState,
    isConnected,
    isConnecting,
    isFailed,
    error,
    lastUpdate,
    reconnectAttempts,
    connect,
    disconnect,
    clearError,
    resetReconnectAttempts,
  } = useBackendMetrics({
    wsUrl,
    autoConnect: true,
  });

  /**
   * Get status indicator type
   */
  const getStatusType = ():
    | 'connected'
    | 'connecting'
    | 'disconnected'
    | 'failed' => {
    if (isConnected) return 'connected';
    if (isConnecting) return 'connecting';
    if (isFailed) return 'failed';
    return 'disconnected';
  };

  /**
   * Get status text
   */
  const getStatusText = (): string => {
    if (isConnected) {
      const timeSinceUpdate = lastUpdate ? Date.now() - lastUpdate : 0;
      return `Connected (updated ${Math.floor(timeSinceUpdate / 1000)}s ago)`;
    }
    if (isConnecting) {
      return reconnectAttempts > 0
        ? `Reconnecting... (attempt ${reconnectAttempts})`
        : 'Connecting...';
    }
    if (isFailed) {
      return 'Connection failed - max retries reached';
    }
    return 'Disconnected';
  };

  /**
   * Handle reconnect
   */
  const handleReconnect = useCallback(() => {
    resetReconnectAttempts();
    clearError();
    disconnect();
    setTimeout(() => connect(), 100);
  }, [resetReconnectAttempts, clearError, disconnect, connect]);

  /**
   * Transform CPU data
   */
  const getCpuData = () => {
    if (!metrics) return { cores: [], overallUsage: 0 };

    const cores = metrics.cpu_usage.map((usage, index) => ({
      coreId: index,
      usage: Math.round(usage * 100) / 100,
    }));

    const overallUsage =
      cores.reduce((sum, core) => sum + core.usage, 0) / cores.length;

    return { cores, overallUsage };
  };

  /**
   * Transform memory data
   */
  const getMemoryData = () => {
    if (!metrics?.memory) {
      return {
        total: 0,
        used: 0,
        available: 0,
      };
    }

    return {
      total: metrics.memory.total,
      used: metrics.memory.used,
      available: metrics.memory.available,
      swapTotal: metrics.memory.swap_total,
      swapUsed: metrics.memory.swap_used,
      swapFree: metrics.memory.swap_free,
    };
  };

  /**
   * Transform disk data
   */
  const getDiskData = () => {
    if (!metrics?.disk) return [];

    return metrics.disk.map(disk => ({
      name: disk.name,
      mountPoint: disk.mount_point,
      fileSystem: disk.file_system,
      totalSpace: disk.total_space,
      usedSpace: disk.used_space,
      availableSpace: disk.available_space,
      readBytesPerSec: disk.read_bytes,
      writeBytesPerSec: disk.write_bytes,
    }));
  };

  /**
   * Transform network data
   */
  const getNetworkData = () => {
    if (!metrics?.network) return [];

    return metrics.network.map(net => ({
      name: net.interface_name,
      status: net.is_up ? ('up' as const) : ('down' as const),
      bytesReceived: net.bytes_received,
      bytesTransmitted: net.bytes_transmitted,
      receiveRate: 0, // Backend doesn't provide per-second rates yet
      transmitRate: 0,
      packetsReceived: net.packets_received,
      packetsTransmitted: net.packets_transmitted,
    }));
  };

  /**
   * Transform GPU data
   */
  const getGpuData = () => {
    if (!metrics?.gpu) return [];

    return [
      {
        name: metrics.gpu.name,
        utilization: metrics.gpu.utilization,
        memoryUsed: metrics.gpu.memory_used,
        memoryTotal: metrics.gpu.memory_total,
        temperature: metrics.gpu.temperature,
      },
    ];
  };

  /**
   * Transform system info
   */
  const getSystemInfo = () => {
    if (!metrics?.system_info) return null;

    return {
      hostname: metrics.system_info.hostname,
      osName: metrics.system_info.os_name,
      osVersion: metrics.system_info.os_version,
      kernelVersion: metrics.system_info.kernel_version,
      uptime: metrics.system_info.uptime,
      architecture: 'unknown', // Backend doesn't provide this yet
      cpuCores: metrics.cpu_usage.length,
      totalMemory: metrics.memory.total,
      processCount: metrics.system_info.process_count,
      loadAverage: metrics.system_info.load_average,
    };
  };

  const cpuData = getCpuData();
  const memoryData = getMemoryData();
  const diskData = getDiskData();
  const networkData = getNetworkData();
  const gpuData = getGpuData();
  const systemInfo = getSystemInfo();

  return (
    <DashboardContainer className={className} theme={themeConfig}>
      <DashboardHeader theme={themeConfig}>
        <DashboardTitle theme={themeConfig}>
          SOUL COLLECTOR - BACKEND MODE
        </DashboardTitle>

        <ControlsContainer>
          <StatusIndicator $status={getStatusType()}>
            {getStatusText()}
          </StatusIndicator>

          {!isConnected && (
            <ControlButton
              theme={themeConfig}
              onClick={handleReconnect}
              disabled={isConnecting}
            >
              {isConnecting ? 'CONNECTING...' : 'RECONNECT'}
            </ControlButton>
          )}

          {isConnected && (
            <ControlButton theme={themeConfig} onClick={disconnect}>
              DISCONNECT
            </ControlButton>
          )}

          {error && (
            <ControlButton theme={themeConfig} onClick={clearError}>
              CLEAR ERROR
            </ControlButton>
          )}
        </ControlsContainer>
      </DashboardHeader>

      {/* Connection info */}
      <ConnectionInfo theme={themeConfig}>
        <span>Backend Server: {wsUrl}</span>
        <span>
          {isConnected && lastUpdate
            ? `Last update: ${new Date(lastUpdate).toLocaleTimeString()}`
            : 'No data received'}
        </span>
      </ConnectionInfo>

      {/* Error display */}
      {error && (
        <ErrorDisplay>
          <div>Connection Error</div>
          <div style={{ fontSize: '14px', marginTop: '8px' }}>
            {error.message}
          </div>
          <ControlButton
            theme={themeConfig}
            onClick={handleReconnect}
            style={{ marginTop: '12px' }}
          >
            RETRY CONNECTION
          </ControlButton>
        </ErrorDisplay>
      )}

      {/* Disconnected state */}
      {!isConnected && !isConnecting && !error && (
        <ErrorDisplay>
          <div>Not Connected to Backend Server</div>
          <div style={{ fontSize: '14px', marginTop: '8px' }}>
            Make sure the soul-web-server is running on {wsUrl}
          </div>
          <ControlButton
            theme={themeConfig}
            onClick={connect}
            style={{ marginTop: '12px' }}
          >
            CONNECT
          </ControlButton>
        </ErrorDisplay>
      )}

      {/* Metrics grid */}
      {(isConnected || metrics) && (
        <MetricsGrid>
          <CpuMonitor
            cores={cpuData.cores}
            overallUsage={cpuData.overallUsage}
            isLoading={!metrics}
          />
          <MemoryDisplay memory={memoryData} isLoading={!metrics} />
          <DiskMonitor disks={diskData} isLoading={!metrics} />
          <NetworkDisplay interfaces={networkData} isLoading={!metrics} />
          {showGpu && gpuData.length > 0 && (
            <GpuMonitor gpus={gpuData} isLoading={!metrics} />
          )}
          {showSystemInfo && systemInfo && (
            <SystemInfo system={systemInfo} isLoading={!metrics} />
          )}
        </MetricsGrid>
      )}

      {/* Diagnostic panel - TODO: Create backend-specific diagnostic panel */}
      {showDiagnostics && isConnected && (
        <ConnectionInfo theme={themeConfig}>
          <div>
            <strong>Connection State:</strong> {connectionState}
          </div>
          <div>
            <strong>Reconnect Attempts:</strong> {reconnectAttempts}
          </div>
          {error && (
            <div style={{ color: '#ff4444' }}>
              <strong>Error:</strong> {error.message}
            </div>
          )}
        </ConnectionInfo>
      )}
    </DashboardContainer>
  );
};
