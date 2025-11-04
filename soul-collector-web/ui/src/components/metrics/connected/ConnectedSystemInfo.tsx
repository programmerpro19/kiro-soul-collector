/**
 * Connected System Info Component
 *
 * System Info component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time system information.
 */

import React from 'react';
import { useMetricsManager } from '../../../hooks';
import { SystemData, SystemInfo } from '../system-info';

/**
 * Connected System Info Props
 */
export interface ConnectedSystemInfoProps {
  /** Custom class name */
  className?: string;
  /** Whether to show load average if available */
  showLoadAverage?: boolean;
  /** Whether to show process count */
  showProcessCount?: boolean;
}

/**
 * Connected System Info Component
 *
 * Wraps the SystemInfo component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedSystemInfo: React.FC<ConnectedSystemInfoProps> = ({
  className,
  showLoadAverage = true,
  showProcessCount = true,
}) => {
  const metricsManager = useMetricsManager({
    pollingInterval: 5000, // Slower polling for system info (less frequently changing)
    enableMonitoring: true,
  });

  /**
   * Transform WASM system data to component format
   */
  const transformSystemData = (): SystemData => {
    const { systemInfo, memory } = metricsManager.metrics;

    if (!systemInfo) {
      return {
        osName: 'Unknown',
        osVersion: 'Unknown',
        kernelVersion: 'Unknown',
        hostname: 'Unknown',
        uptime: 0,
        architecture: 'Unknown',
        cpuCores: 0,
        totalMemory: 0,
        bootTime: 0,
        loadAverage: [0, 0, 0],
        processCount: 0,
        timezone: 'Unknown',
      };
    }

    return {
      osName: systemInfo.os_name,
      osVersion: systemInfo.os_version,
      kernelVersion: systemInfo.kernel_version,
      hostname: systemInfo.hostname,
      uptime: systemInfo.uptime,
      architecture: systemInfo.cpu_arch,
      cpuCores: systemInfo.cpu_count,
      totalMemory: memory?.total || 0,
      bootTime: systemInfo.boot_time,
      loadAverage:
        showLoadAverage && systemInfo.load_average
          ? systemInfo.load_average
          : [0, 0, 0],
      processCount: showProcessCount ? systemInfo.process_count : 0,
      timezone: 'Unknown', // Not available in WASM data
    };
  };

  /**
   * Handle error state
   */
  if (metricsManager.hasErrors && metricsManager.error) {
    return (
      <div className={`crt-error ${className || ''}`}>
        <div className="crt-text" style={{ color: '#ff4444' }}>
          System Info Error: {metricsManager.error.message}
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
      <SystemInfo
        system={{
          osName: 'Loading...',
          osVersion: 'Loading...',
          kernelVersion: 'Loading...',
          hostname: 'Loading...',
          uptime: 0,
          architecture: 'Loading...',
          cpuCores: 0,
          totalMemory: 0,
          bootTime: 0,
          loadAverage: [0, 0, 0],
          processCount: 0,
          timezone: 'Loading...',
        }}
        isLoading={true}
        className={className}
      />
    );
  }

  /**
   * Handle no data state
   */
  if (!metricsManager.metrics.systemInfo) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No system information available</div>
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
  const systemData = transformSystemData();

  return (
    <SystemInfo
      system={systemData}
      isLoading={metricsManager.isFetching}
      className={className}
    />
  );
};
