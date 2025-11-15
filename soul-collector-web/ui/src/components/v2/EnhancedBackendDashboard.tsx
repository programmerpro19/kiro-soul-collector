/**
 * Enhanced Backend Dashboard V2 Component
 *
 * Enhanced v2 version of the backend dashboard with active network filtering
 * and all v2 improvements integrated.
 */

import React, { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';
import { useBackendMetrics } from '../../hooks/useBackendMetrics';
import { useTopProcesses } from '../../hooks/useTopProcesses';
import {
  BackendWebSocketClient,
  createBackendWebSocketClient,
} from '../../services';
import { ConnectedActiveNetworkDisplayBackend } from '../metrics/connected/ConnectedActiveNetworkDisplayBackend';
import { CpuMonitor } from '../metrics/cpu-monitor';
import { DiskMonitor } from '../metrics/disk-monitor';
import { EnhancedGpuMonitor } from '../metrics/gpu-monitor/enhanced-gpu-monitor';
import { MemoryDisplay } from '../metrics/memory-display';
import { SystemInfo } from '../metrics/system-info';
import { TopProcesses } from '../process';
import { useTheme } from '../themes';

/**
 * V2 Dashboard container with compact spacing
 */
const V2DashboardContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-v2-componentGap, 12px);
  padding: var(--spacing-v2-cardPadding, 14px);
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
 * V2 Dashboard header with compact spacing
 */
const V2DashboardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-v2-medium, 12px);
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.3);
  margin-bottom: var(--spacing-v2-small, 6px);
`;

const V2DashboardTitle = styled.h1`
  margin: 0;
  font-size: 20px; /* Slightly smaller for v2 */
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  letter-spacing: 1.5px; /* Slightly tighter for v2 */
`;

const V2StatusIndicator = styled.div<{
  $status: 'connected' | 'connecting' | 'disconnected' | 'failed';
}>`
  display: flex;
  align-items: center;
  gap: var(--spacing-v2-small, 6px);
  font-size: 13px; /* Slightly smaller for v2 */

  &::before {
    content: '';
    width: 7px; /* Slightly smaller for v2 */
    height: 7px;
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

const V2ControlsContainer = styled.div`
  display: flex;
  gap: var(--spacing-v2-small, 6px);
  align-items: center;
`;

const V2ControlButton = styled.button`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: var(--spacing-v2-small, 6px) var(--spacing-v2-medium, 12px);
  font-family: inherit;
  font-size: 11px; /* Smaller for v2 */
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
 * V2 Metrics grid with compact spacing
 */
const V2MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: var(--spacing-v2-componentGap, 12px);
  width: 100%;

  /* Responsive breakpoints */
  @media (max-width: 1200px) {
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: var(--spacing-v2-small, 6px);
  }

  @media (max-width: 480px) {
    gap: var(--spacing-v2-small, 6px);
  }
`;

/**
 * V2 Error display with compact spacing
 */
const V2ErrorDisplay = styled.div`
  padding: var(--spacing-v2-medium, 12px);
  border: 1px solid #ff4444;
  background: rgba(255, 68, 68, 0.1);
  color: #ff4444;
  text-align: center;
  margin: var(--spacing-v2-medium, 12px) 0;
`;

/**
 * V2 Connection info with compact spacing
 */
const V2ConnectionInfo = styled.div`
  padding: var(--spacing-v2-small, 6px) var(--spacing-v2-medium, 12px);
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.2);
  font-size: 11px; /* Smaller for v2 */
  margin-bottom: var(--spacing-v2-small, 6px);
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

/**
 * Enhanced Backend Dashboard V2 Props
 */
export interface EnhancedBackendDashboardProps {
  /** Custom class name */
  className?: string;
  /** Whether to show GPU monitor (default: true) */
  showGpu?: boolean;
  /** Whether to show system info (default: true) */
  showSystemInfo?: boolean;
  /** Whether to show diagnostic panel (default: true) */
  showDiagnostics?: boolean;
  /** Whether to show network filter controls (default: true) */
  showNetworkFilterControls?: boolean;
  /** Maximum number of network interfaces to display (default: 5) */
  maxNetworkInterfaces?: number;
  /** Whether to show top processes module (default: true) */
  showTopProcesses?: boolean;
  /** Maximum number of processes to display (default: 10) */
  maxProcesses?: number;
  /** Backend WebSocket URL (default: ws://localhost:8080/ws) */
  wsUrl?: string;
}

/**
 * Enhanced Backend Dashboard V2 Component
 *
 * Complete dashboard showing all system metrics with live data from backend server
 * and v2 enhancements:
 * - Active network interface filtering
 * - Enhanced GPU temperature handling
 * - Compact UI density
 * - Improved connection status
 */
export const EnhancedBackendDashboard: React.FC<
  EnhancedBackendDashboardProps
> = ({
  className,
  showGpu = true,
  showSystemInfo = true,
  showDiagnostics = true,
  showNetworkFilterControls = true,
  maxNetworkInterfaces = 5,
  showTopProcesses = true,
  maxProcesses = 10,
  wsUrl = 'ws://localhost:8080/ws',
}) => {
  const { themeConfig } = useTheme();

  // Create WebSocket client for network display
  const [wsClient, setWsClient] = useState<BackendWebSocketClient | null>(null);

  // Initialize WebSocket client for network display
  useEffect(() => {
    const client = createBackendWebSocketClient(wsUrl);
    setWsClient(client);
    client.connect();

    return () => {
      client.disconnect();
    };
  }, [wsUrl]);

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

  // Connect to top processes data
  const {
    processes,
    isLoading: processesLoading,
    // error: processesError,
    // totalProcessCount,
  } = useTopProcesses({
    maxProcesses,
    refreshInterval: 2000,
    autoStart: true,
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
   * Transform GPU data for enhanced GPU monitor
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
        powerUsage: metrics.gpu.power_usage,
        clockSpeed: metrics.gpu.clock_speed,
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
  const gpuData = getGpuData();
  const systemInfo = getSystemInfo();

  return (
    <V2DashboardContainer
      className={className}
      theme={themeConfig}
      data-testid="enhanced-backend-dashboard-v2"
    >
      <V2DashboardHeader theme={themeConfig}>
        <V2DashboardTitle theme={themeConfig}>
          SOUL COLLECTOR V2 - BACKEND MODE
        </V2DashboardTitle>

        <V2ControlsContainer>
          <V2StatusIndicator $status={getStatusType()}>
            {getStatusText()}
          </V2StatusIndicator>

          {!isConnected && (
            <V2ControlButton
              theme={themeConfig}
              onClick={handleReconnect}
              disabled={isConnecting}
            >
              {isConnecting ? 'CONNECTING...' : 'RECONNECT'}
            </V2ControlButton>
          )}

          {isConnected && (
            <V2ControlButton theme={themeConfig} onClick={disconnect}>
              DISCONNECT
            </V2ControlButton>
          )}

          {error && (
            <V2ControlButton theme={themeConfig} onClick={clearError}>
              CLEAR ERROR
            </V2ControlButton>
          )}
        </V2ControlsContainer>
      </V2DashboardHeader>

      {/* Connection info */}
      <V2ConnectionInfo theme={themeConfig}>
        <span>Backend Server: {wsUrl}</span>
        <span>
          {isConnected && lastUpdate
            ? `Last update: ${new Date(lastUpdate).toLocaleTimeString()}`
            : 'No data received'}
        </span>
      </V2ConnectionInfo>

      {/* Error display */}
      {error && (
        <V2ErrorDisplay>
          <div>Connection Error</div>
          <div style={{ fontSize: '13px', marginTop: '6px' }}>
            {error.message}
          </div>
          <V2ControlButton
            theme={themeConfig}
            onClick={handleReconnect}
            style={{ marginTop: '10px' }}
          >
            RETRY CONNECTION
          </V2ControlButton>
        </V2ErrorDisplay>
      )}

      {/* Disconnected state */}
      {!isConnected && !isConnecting && !error && (
        <V2ErrorDisplay>
          <div>Not Connected to Backend Server</div>
          <div style={{ fontSize: '13px', marginTop: '6px' }}>
            Make sure the soul-web-server is running on {wsUrl}
          </div>
          <V2ControlButton
            theme={themeConfig}
            onClick={connect}
            style={{ marginTop: '10px' }}
          >
            CONNECT
          </V2ControlButton>
        </V2ErrorDisplay>
      )}

      {/* Metrics grid */}
      {(isConnected || metrics) && (
        <V2MetricsGrid>
          <CpuMonitor
            cores={cpuData.cores}
            overallUsage={cpuData.overallUsage}
            isLoading={!metrics}
          />
          <MemoryDisplay memory={memoryData} isLoading={!metrics} />
          <DiskMonitor disks={diskData} isLoading={!metrics} />

          {/* Enhanced Active Network Display for Backend */}
          {wsClient && (
            <ConnectedActiveNetworkDisplayBackend
              wsClient={wsClient}
              maxInterfaces={maxNetworkInterfaces}
              showDiagnostics={showDiagnostics}
              showFilterControls={showNetworkFilterControls}
              filterConfig={{
                showOnlyActive: true,
                includeLoopback: false,
                fallbackInterfaces: [
                  'en0',
                  'eth0',
                  'wlan0',
                  'WiFi',
                  'Ethernet',
                ],
              }}
            />
          )}

          {showGpu && gpuData.length > 0 && (
            <EnhancedGpuMonitor gpus={gpuData} isLoading={!metrics} />
          )}

          {showTopProcesses && (
            <TopProcesses
              processes={processes}
              isLoading={processesLoading}
              maxProcesses={maxProcesses}
              showControls={true}
            />
          )}

          {showSystemInfo && systemInfo && (
            <SystemInfo system={systemInfo} isLoading={!metrics} />
          )}
        </V2MetricsGrid>
      )}

      {/* Diagnostic panel */}
      {showDiagnostics && isConnected && (
        <V2ConnectionInfo theme={themeConfig}>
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
        </V2ConnectionInfo>
      )}
    </V2DashboardContainer>
  );
};
