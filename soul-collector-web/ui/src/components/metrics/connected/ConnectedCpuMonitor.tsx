/**
 * Connected CPU Monitor Component
 *
 * CPU Monitor component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time CPU usage data.
 */

import React from 'react';
import { useMetricsManager } from '../../../hooks';
import { CpuCoreData, CpuMonitor } from '../cpu-monitor';

/**
 * Connected CPU Monitor Props
 */
export interface ConnectedCpuMonitorProps {
  /** Custom class name */
  className?: string;
  /** Whether to show temperature if available */
  showTemperature?: boolean;
  /** Whether to show frequency if available */
  showFrequency?: boolean;
}

/**
 * Connected CPU Monitor Component
 *
 * Wraps the CpuMonitor component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedCpuMonitor: React.FC<ConnectedCpuMonitorProps> = ({
  className,
  showTemperature = true,
  showFrequency = true,
}) => {
  const metricsManager = useMetricsManager({
    pollingInterval: 1000,
    enableMonitoring: true,
  });

  /**
   * Transform WASM CPU data to component format
   */
  const transformCpuData = (): {
    cores: CpuCoreData[];
    overallUsage: number;
    temperature?: number;
    frequency?: number;
  } => {
    const { metrics } = metricsManager;

    // Transform CPU usage array to core data
    const cores: CpuCoreData[] = metrics.cpuUsage.map((usage, index) => ({
      coreId: index,
      usage: Math.round(usage * 100) / 100, // Round to 2 decimal places
    }));

    // Calculate overall usage
    const overallUsage = metrics.averageCpuUsage;

    // Extract temperature and frequency if available
    const temperature = showTemperature
      ? metrics.systemInfo?.temperature
      : undefined;
    const frequency = showFrequency ? undefined : undefined; // TODO: Add frequency to system info

    return {
      cores,
      overallUsage,
      temperature,
      frequency,
    };
  };

  /**
   * Handle error state
   */
  if (metricsManager.hasErrors && metricsManager.error) {
    return (
      <div className={`crt-error ${className || ''}`}>
        <div className="crt-text" style={{ color: '#ff4444' }}>
          CPU Monitor Error: {metricsManager.error.message}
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
      <CpuMonitor
        cores={[]}
        overallUsage={0}
        isLoading={true}
        className={className}
      />
    );
  }

  /**
   * Handle no data state
   */
  if (!metricsManager.metrics.cpuUsage.length) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No CPU data available</div>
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
  const cpuData = transformCpuData();

  return (
    <CpuMonitor
      cores={cpuData.cores}
      overallUsage={cpuData.overallUsage}
      temperature={cpuData.temperature}
      frequency={cpuData.frequency}
      isLoading={metricsManager.isFetching}
      className={className}
    />
  );
};
