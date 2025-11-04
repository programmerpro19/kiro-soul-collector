/**
 * Connected Disk Monitor Component
 *
 * Disk Monitor component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time disk usage data.
 */

import React from 'react';
import { useMetricsManager } from '../../../hooks';
import { DiskData, DiskMonitor } from '../disk-monitor';

/**
 * Connected Disk Monitor Props
 */
export interface ConnectedDiskMonitorProps {
  /** Custom class name */
  className?: string;
  /** Maximum number of disks to display */
  maxDisks?: number;
}

/**
 * Connected Disk Monitor Component
 *
 * Wraps the DiskMonitor component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedDiskMonitor: React.FC<ConnectedDiskMonitorProps> = ({
  className,
  maxDisks = 10,
}) => {
  const metricsManager = useMetricsManager({
    pollingInterval: 2000, // Slightly slower for disk metrics
    enableMonitoring: true,
  });

  /**
   * Transform WASM disk data to component format
   */
  const transformDiskData = (): DiskData[] => {
    const { disks } = metricsManager.metrics;

    if (!disks.length) {
      return [];
    }

    return disks.slice(0, maxDisks).map(disk => ({
      name: disk.name,
      mountPoint: disk.mount_point,
      fileSystem: disk.file_system,
      totalSpace: disk.total_space,
      usedSpace: disk.used_space,
      availableSpace: disk.available_space,
      readBytesPerSec: disk.read_bytes, // Note: WASM provides total bytes, not per-second
      writeBytesPerSec: disk.write_bytes, // Note: WASM provides total bytes, not per-second
      readOpsPerSec: 0, // Not available in WASM data
      writeOpsPerSec: 0, // Not available in WASM data
    }));
  };

  /**
   * Handle error state
   */
  if (metricsManager.hasErrors && metricsManager.error) {
    return (
      <div className={`crt-error ${className || ''}`}>
        <div className="crt-text" style={{ color: '#ff4444' }}>
          Disk Monitor Error: {metricsManager.error.message}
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
    return <DiskMonitor disks={[]} isLoading={true} className={className} />;
  }

  /**
   * Handle no data state
   */
  if (!metricsManager.metrics.disks.length) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No disk data available</div>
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
  const diskData = transformDiskData();

  return (
    <DiskMonitor
      disks={diskData}
      isLoading={metricsManager.isFetching}
      className={className}
    />
  );
};
