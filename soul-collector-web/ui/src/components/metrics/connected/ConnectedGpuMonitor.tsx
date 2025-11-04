/**
 * Connected GPU Monitor Component
 *
 * GPU Monitor component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time GPU usage data.
 */

import React from 'react';
import { useMetricsManager } from '../../../hooks';
import { GpuData, GpuMonitor } from '../gpu-monitor';

/**
 * Connected GPU Monitor Props
 */
export interface ConnectedGpuMonitorProps {
  /** Custom class name */
  className?: string;
  /** Whether to show temperature if available */
  showTemperature?: boolean;
  /** Whether to show power usage if available */
  showPowerUsage?: boolean;
}

/**
 * Connected GPU Monitor Component
 *
 * Wraps the GpuMonitor component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedGpuMonitor: React.FC<ConnectedGpuMonitorProps> = ({
  className,
  showTemperature = true,
  showPowerUsage = true,
}) => {
  const metricsManager = useMetricsManager({
    pollingInterval: 1500, // Moderate polling for GPU metrics
    enableMonitoring: true,
  });

  /**
   * Transform WASM GPU data to component format
   */
  const transformGpuData = (): GpuData[] => {
    const { gpu } = metricsManager.metrics;

    if (!gpu) {
      return [];
    }

    return [
      {
        name: gpu.name,
        utilization: gpu.utilization,
        memoryUsed: gpu.memory_used,
        memoryTotal: gpu.memory_total,
        temperature: showTemperature ? gpu.temperature : undefined,
        powerUsage: showPowerUsage ? gpu.power_usage : undefined,
        clockSpeed: gpu.clock_speed,
        memoryClockSpeed: undefined, // Not available in WASM data
        vendor: 'Unknown', // Not available in WASM data
      },
    ];
  };

  /**
   * Handle error state
   */
  if (metricsManager.hasErrors && metricsManager.error) {
    return (
      <div className={`crt-error ${className || ''}`}>
        <div className="crt-text" style={{ color: '#ff4444' }}>
          GPU Monitor Error: {metricsManager.error.message}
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
    return <GpuMonitor gpus={[]} isLoading={true} className={className} />;
  }

  /**
   * Handle no data state (GPU not available)
   */
  if (!metricsManager.metrics.gpu) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No GPU data available</div>
        <div
          className="crt-text"
          style={{ fontSize: '12px', opacity: 0.7, marginTop: '4px' }}
        >
          GPU monitoring may not be supported on this system
        </div>
      </div>
    );
  }

  // Render with live data
  const gpuData = transformGpuData();

  return (
    <GpuMonitor
      gpus={gpuData}
      isLoading={metricsManager.isFetching}
      className={className}
    />
  );
};
