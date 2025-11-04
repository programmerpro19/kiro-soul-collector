/**
 * Connected Process List Component
 *
 * Process List component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time process information.
 */

import React from 'react';
import { useMetricsManager } from '../../../hooks';
import { ProcessData, ProcessList } from '../process-list';

/**
 * Connected Process List Props
 */
export interface ConnectedProcessListProps {
  /** Custom class name */
  className?: string;
  /** Maximum number of processes to display */
  maxProcesses?: number;
  /** Sort criteria for processes */
  sortBy?: 'cpu' | 'memory' | 'name' | 'pid';
  /** Sort order */
  sortOrder?: 'asc' | 'desc';
  /** Minimum CPU usage to display (percentage) */
  minCpuUsage?: number;
  /** Minimum memory usage to display (bytes) */
  minMemoryUsage?: number;
}

/**
 * Connected Process List Component
 *
 * Wraps the ProcessList component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedProcessList: React.FC<ConnectedProcessListProps> = ({
  className,
}) => {
  const metricsManager = useMetricsManager({
    pollingInterval: 2000, // Moderate polling for process data
    enableMonitoring: true,
    wasmConfig: {
      enable_process_monitoring: true,
    },
  });

  /**
   * Transform and filter WASM process data to component format
   */
  const transformProcessData = (): ProcessData[] => {
    // Note: Process data is not currently available in the WASM SystemMetrics
    // This would need to be added to the WASM interface
    // For now, return empty array
    return [];

    // TODO: When process data is available in WASM:
    /*
    const processes = metricsManager.metrics.processes || [];
    
    return processes
      .filter(process => 
        process.cpu_usage >= minCpuUsage && 
        process.memory_usage >= minMemoryUsage
      )
      .sort((a, b) => {
        let comparison = 0;
        switch (sortBy) {
          case 'cpu':
            comparison = a.cpu_usage - b.cpu_usage;
            break;
          case 'memory':
            comparison = a.memory_usage - b.memory_usage;
            break;
          case 'name':
            comparison = a.name.localeCompare(b.name);
            break;
          case 'pid':
            comparison = a.pid - b.pid;
            break;
        }
        return sortOrder === 'desc' ? -comparison : comparison;
      })
      .slice(0, maxProcesses)
      .map(process => ({
        pid: process.pid,
        name: process.name,
        cpuUsage: process.cpu_usage,
        memoryUsage: process.memory_usage,
        status: process.status,
        startTime: process.start_time,
        diskRead: process.disk_usage.read_bytes,
        diskWrite: process.disk_usage.write_bytes
      }));
    */
  };

  /**
   * Handle error state
   */
  if (metricsManager.hasErrors && metricsManager.error) {
    return (
      <div className={`crt-error ${className || ''}`}>
        <div className="crt-text" style={{ color: '#ff4444' }}>
          Process Monitor Error: {metricsManager.error.message}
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
      <ProcessList processes={[]} isLoading={true} className={className} />
    );
  }

  /**
   * Handle no data state
   */
  const processData = transformProcessData();
  if (!processData.length) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No process data available</div>
        <div
          className="crt-text"
          style={{ fontSize: '12px', opacity: 0.7, marginTop: '4px' }}
        >
          Process monitoring is not yet implemented in the WASM bridge
        </div>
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
  return (
    <ProcessList
      processes={processData}
      isLoading={metricsManager.isFetching}
      className={className}
    />
  );
};
