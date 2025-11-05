/**
 * Connected Disk Monitor Component
 *
 * Disk Monitor component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time disk usage data.
 */

import React, { useCallback, useMemo } from 'react';
import { useMetricsContext } from '../../../context/MetricsContext';
import type { DiskAvailability, DiskError } from '../disk-monitor';
import { DiskData, DiskMonitor } from '../disk-monitor';

/**
 * Connected Disk Monitor Props
 */
export interface ConnectedDiskMonitorProps {
  /** Custom class name */
  className?: string;
  /** Maximum number of disks to display */
  maxDisks?: number;
  /** Whether to show diagnostic information */
  showDiagnostics?: boolean;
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
  showDiagnostics = false,
}) => {
  const { metricsManager } = useMetricsContext();

  /**
   * Transform WASM disk data to component format
   */
  const transformDiskData = useCallback((): DiskData[] => {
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
  }, [metricsManager.metrics, maxDisks]);

  /**
   * Create error information from metrics manager state
   */
  const createErrorInfo = useCallback((): DiskError | null => {
    if (!metricsManager.hasErrors || !metricsManager.error) {
      return null;
    }

    const error = metricsManager.error;

    // Determine error type based on error message and context
    let errorType: DiskError['type'] = 'collection';
    if (
      error.message.includes('initialization') ||
      error.message.includes('WASM')
    ) {
      errorType = 'initialization';
    } else if (
      error.message.includes('unavailable') ||
      error.message.includes('not supported')
    ) {
      errorType = 'unavailable';
    } else if (
      error.message.includes('permission') ||
      error.message.includes('access')
    ) {
      errorType = 'permission';
    } else if (error.message.includes('timeout')) {
      errorType = 'timeout';
    }

    return {
      type: errorType,
      message: error.message,
      details: error.stack || undefined,
      retryable: errorType !== 'unavailable' && errorType !== 'permission',
      timestamp: Date.now(),
    };
  }, [metricsManager.hasErrors, metricsManager.error]);

  /**
   * Create availability status from metrics manager
   */
  const createAvailabilityStatus = useCallback((): DiskAvailability | null => {
    const availability = metricsManager.metricsAvailability;

    if (!availability) {
      return null;
    }

    return {
      available: availability.disk,
      reason: availability.disk
        ? undefined
        : 'Disk metrics not available in browser environment',
      lastChecked: availability.lastChecked,
      supportedFeatures: {
        basicUsage: availability.disk,
        ioStats: false, // I/O stats not available in browser WASM
        realTimeMonitoring: availability.disk,
      },
    };
  }, [metricsManager.metricsAvailability]);

  /**
   * Handle retry attempts
   */
  const handleRetry = useCallback(async () => {
    try {
      metricsManager.clearErrors();
      await metricsManager.fetchMetrics();
    } catch (error) {
      console.error('Disk monitor retry failed:', error);
    }
  }, [metricsManager]);

  /**
   * Handle error clearing
   */
  const handleClearError = useCallback(() => {
    metricsManager.clearErrors();
  }, [metricsManager]);

  /**
   * Handle diagnostic requests
   */
  const handleRunDiagnostics = useCallback(async () => {
    try {
      await metricsManager.runDiagnostics();
      console.log('Disk diagnostics completed');
    } catch (error) {
      console.error('Failed to run disk diagnostics:', error);
    }
  }, [metricsManager]);

  // Memoize computed values
  const diskData = useMemo(() => transformDiskData(), [transformDiskData]);
  const errorInfo = useMemo(() => createErrorInfo(), [createErrorInfo]);
  const availabilityStatus = useMemo(
    () => createAvailabilityStatus(),
    [createAvailabilityStatus]
  );

  // Always render the enhanced disk monitor with all state information
  return (
    <DiskMonitor
      disks={diskData}
      isLoading={
        metricsManager.isLoading ||
        metricsManager.isFetching ||
        !metricsManager.isInitialized
      }
      error={errorInfo}
      availability={availabilityStatus}
      showDiagnostics={showDiagnostics}
      className={className}
      onRetry={handleRetry}
      onClearError={handleClearError}
      onRunDiagnostics={handleRunDiagnostics}
    />
  );
};
