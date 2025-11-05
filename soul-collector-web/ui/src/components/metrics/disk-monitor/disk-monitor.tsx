/**
 * Disk Monitor Component
 * Displays real-time disk usage with CRT styling and theme integration
 */

import React from 'react';
import { useTheme } from '../../themes';
import {
  DiskContainer,
  DiskHeader,
  DiskInfo,
  DiskIOItem,
  DiskIOLabel,
  DiskIOStats,
  DiskIOValue,
  DiskItem,
  DiskList,
  DiskName,
  DiskPath,
  DiskStatItem,
  DiskStatLabel,
  DiskStats,
  DiskStatValue,
  DiskUsageBar,
  DiskUsageFill,
} from './disk-monitor.styles';

/**
 * Disk Usage Data Interface
 */
export interface DiskData {
  /** Disk name/identifier */
  name: string;
  /** Mount point path */
  mountPoint: string;
  /** File system type */
  fileSystem: string;
  /** Total space in bytes */
  totalSpace: number;
  /** Used space in bytes */
  usedSpace: number;
  /** Available space in bytes */
  availableSpace: number;
  /** Read bytes per second (optional) */
  readBytesPerSec?: number;
  /** Write bytes per second (optional) */
  writeBytesPerSec?: number;
  /** Read operations per second (optional) */
  readOpsPerSec?: number;
  /** Write operations per second (optional) */
  writeOpsPerSec?: number;
}

/**
 * Error information for disk monitoring
 */
export interface DiskError {
  /** Error type */
  type:
    | 'initialization'
    | 'collection'
    | 'unavailable'
    | 'permission'
    | 'timeout';
  /** Error message */
  message: string;
  /** Detailed error information */
  details?: string;
  /** Whether this error is retryable */
  retryable: boolean;
  /** Timestamp when error occurred */
  timestamp: number;
  /** Specific disk that failed (if applicable) */
  diskName?: string;
}

/**
 * Availability status for disk metrics
 */
export interface DiskAvailability {
  /** Whether disk metrics are available */
  available: boolean;
  /** Reason if not available */
  reason?: string;
  /** Last time availability was checked */
  lastChecked: number;
  /** Supported features */
  supportedFeatures: {
    basicUsage: boolean;
    ioStats: boolean;
    realTimeMonitoring: boolean;
  };
}

/**
 * Disk Monitor Props
 */
export interface DiskMonitorProps {
  /** Array of disk usage data */
  disks: DiskData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Error information */
  error?: DiskError | null;
  /** Availability status */
  availability?: DiskAvailability | null;
  /** Whether to show diagnostic information */
  showDiagnostics?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback for retry attempts */
  onRetry?: () => void;
  /** Callback for clearing errors */
  onClearError?: () => void;
  /** Callback for running diagnostics */
  onRunDiagnostics?: () => void;
}

/**
 * Disk Monitor Component
 * Renders disk usage data with theme-aware CRT styling
 */
export const DiskMonitor: React.FC<DiskMonitorProps> = React.memo(
  ({
    disks = [],
    isLoading = false,
    error = null,
    availability = null,
    showDiagnostics = false,
    className,
    onRetry,
    onClearError,
    onRunDiagnostics,
  }) => {
    const { themeConfig } = useTheme();

    /**
     * Format bytes to human readable format
     */
    const formatBytes = (bytes: number): string => {
      if (bytes === 0) return '0 B';

      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));

      return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
    };

    /**
     * Format bytes per second for I/O display
     */
    const formatBytesPerSec = (bytesPerSec: number): string => {
      return `${formatBytes(bytesPerSec)}/s`;
    };

    /**
     * Calculate usage percentage
     */
    const getUsagePercentage = (used: number, total: number): number => {
      if (total === 0) return 0;
      return (used / total) * 100;
    };

    /**
     * Get usage color based on percentage
     */
    const getUsageColor = (percentage: number): string => {
      if (percentage >= 95) return '#ff4444'; // Critical - red
      if (percentage >= 85) return '#ffaa44'; // High - orange
      if (percentage >= 75) return '#ffff44'; // Medium-high - yellow
      return themeConfig.colors.primary; // Normal - theme color
    };

    /**
     * Truncate long paths for display
     */
    const truncatePath = (path: string, maxLength: number = 20): string => {
      if (path.length <= maxLength) return path;
      return `...${path.slice(-(maxLength - 3))}`;
    };

    /**
     * Get error severity color
     */
    const getErrorColor = (errorType: DiskError['type']): string => {
      switch (errorType) {
        case 'initialization':
        case 'collection':
          return '#ff4444'; // Critical - red
        case 'timeout':
          return '#ffaa44'; // Warning - orange
        case 'unavailable':
        case 'permission':
          return '#ffff44'; // Info - yellow
        default:
          return themeConfig.colors.primary;
      }
    };

    /**
     * Format error message for display
     */
    const formatErrorMessage = (error: DiskError): string => {
      const baseMessage = error.message;
      if (error.diskName) {
        return `${error.diskName}: ${baseMessage}`;
      }
      return baseMessage;
    };

    /**
     * Render error state with detailed information
     */
    const renderErrorState = () => {
      if (!error) return null;

      const errorColor = getErrorColor(error.type);
      const canRetry = error.retryable && onRetry;

      return (
        <div
          className="crt-error-panel"
          style={{
            border: `1px solid ${errorColor}`,
            padding: '12px',
            margin: '8px 0',
            backgroundColor: `${errorColor}10`,
          }}
        >
          <div
            className="crt-text"
            style={{ color: errorColor, fontWeight: 'bold' }}
          >
            DISK MONITOR ERROR
          </div>

          <div className="crt-text" style={{ margin: '8px 0' }}>
            {formatErrorMessage(error)}
          </div>

          {error.details && (
            <div
              className="crt-text"
              style={{
                fontSize: '12px',
                opacity: 0.8,
                margin: '4px 0',
                fontFamily: 'monospace',
              }}
            >
              Details: {error.details}
            </div>
          )}

          <div
            className="crt-text"
            style={{ fontSize: '11px', opacity: 0.6, margin: '4px 0' }}
          >
            Error Type: {error.type.toUpperCase()} | Time:{' '}
            {new Date(error.timestamp).toLocaleTimeString()} | Retryable:{' '}
            {error.retryable ? 'YES' : 'NO'}
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            {canRetry && (
              <button
                onClick={onRetry}
                className="crt-interactive"
                style={{
                  background: 'transparent',
                  border: `1px solid ${errorColor}`,
                  color: errorColor,
                  padding: '4px 12px',
                  cursor: 'pointer',
                  fontSize: '12px',
                }}
              >
                RETRY
              </button>
            )}

            {onClearError && (
              <button
                onClick={onClearError}
                className="crt-interactive"
                style={{
                  background: 'transparent',
                  border: `1px solid ${themeConfig.colors.secondary}`,
                  color: themeConfig.colors.secondary,
                  padding: '4px 12px',
                  cursor: 'pointer',
                  fontSize: '12px',
                }}
              >
                DISMISS
              </button>
            )}

            {onRunDiagnostics && (
              <button
                onClick={onRunDiagnostics}
                className="crt-interactive"
                style={{
                  background: 'transparent',
                  border: `1px solid ${themeConfig.colors.accent}`,
                  color: themeConfig.colors.accent,
                  padding: '4px 12px',
                  cursor: 'pointer',
                  fontSize: '12px',
                }}
              >
                DIAGNOSE
              </button>
            )}
          </div>
        </div>
      );
    };

    /**
     * Render availability status
     */
    const renderAvailabilityStatus = () => {
      if (!availability || !showDiagnostics) return null;

      const statusColor = availability.available
        ? themeConfig.colors.primary
        : '#ffaa44';

      return (
        <div
          className="crt-availability-panel"
          style={{
            border: `1px solid ${statusColor}`,
            padding: '8px',
            margin: '8px 0',
            backgroundColor: `${statusColor}08`,
          }}
        >
          <div
            className="crt-text"
            style={{ color: statusColor, fontSize: '12px', fontWeight: 'bold' }}
          >
            DISK METRICS AVAILABILITY
          </div>

          <div
            className="crt-text"
            style={{ fontSize: '11px', margin: '4px 0' }}
          >
            Status: {availability.available ? 'AVAILABLE' : 'LIMITED'}
            {availability.reason && ` (${availability.reason})`}
          </div>

          <div className="crt-text" style={{ fontSize: '10px', opacity: 0.7 }}>
            Features: Basic Usage:{' '}
            {availability.supportedFeatures.basicUsage ? 'YES' : 'NO'} | I/O
            Stats: {availability.supportedFeatures.ioStats ? 'YES' : 'NO'} |
            Real-time:{' '}
            {availability.supportedFeatures.realTimeMonitoring ? 'YES' : 'NO'}
          </div>

          <div className="crt-text" style={{ fontSize: '10px', opacity: 0.6 }}>
            Last Checked:{' '}
            {new Date(availability.lastChecked).toLocaleTimeString()}
          </div>
        </div>
      );
    };

    /**
     * Render progressive loading state
     */
    if (isLoading) {
      return (
        <DiskContainer className={`crt-loading ${className || ''}`}>
          <DiskHeader>DISK MONITOR</DiskHeader>
          <div className="crt-text">
            {error
              ? 'Retrying disk metrics collection...'
              : 'Collecting disk metrics...'}
          </div>
          {error && renderErrorState()}
          {renderAvailabilityStatus()}
        </DiskContainer>
      );
    }

    return (
      <DiskContainer className={className}>
        <DiskHeader>DISK MONITOR</DiskHeader>

        {/* Error State Display */}
        {error && renderErrorState()}

        {/* Availability Status */}
        {renderAvailabilityStatus()}

        <DiskList>
          {disks.map((disk, index) => {
            const usagePercentage = getUsagePercentage(
              disk.usedSpace,
              disk.totalSpace
            );
            const usageColor = getUsageColor(usagePercentage);

            return (
              <DiskItem key={`${disk.name}-${index}`}>
                {/* Disk Information */}
                <DiskInfo>
                  <DiskName>{disk.name}</DiskName>
                  <DiskPath title={disk.mountPoint}>
                    {truncatePath(disk.mountPoint)} ({disk.fileSystem})
                  </DiskPath>
                </DiskInfo>

                {/* Usage Bar */}
                <DiskUsageBar>
                  <DiskUsageFill
                    $progress={usagePercentage}
                    $color={usageColor}
                  />
                </DiskUsageBar>

                {/* Disk Statistics */}
                <DiskStats>
                  <DiskStatItem>
                    <DiskStatLabel>USED:</DiskStatLabel>
                    <DiskStatValue $critical={usagePercentage >= 85}>
                      {formatBytes(disk.usedSpace)}
                    </DiskStatValue>
                  </DiskStatItem>

                  <DiskStatItem>
                    <DiskStatLabel>FREE:</DiskStatLabel>
                    <DiskStatValue $critical={false}>
                      {formatBytes(disk.availableSpace)}
                    </DiskStatValue>
                  </DiskStatItem>

                  <DiskStatItem>
                    <DiskStatLabel>TOTAL:</DiskStatLabel>
                    <DiskStatValue $critical={false}>
                      {formatBytes(disk.totalSpace)}
                    </DiskStatValue>
                  </DiskStatItem>

                  <DiskStatItem>
                    <DiskStatLabel>USAGE:</DiskStatLabel>
                    <DiskStatValue $critical={usagePercentage >= 85}>
                      {Math.round(usagePercentage)}%
                    </DiskStatValue>
                  </DiskStatItem>
                </DiskStats>

                {/* I/O Statistics (if available) */}
                {(disk.readBytesPerSec !== undefined ||
                  disk.writeBytesPerSec !== undefined) && (
                  <DiskIOStats>
                    {disk.readBytesPerSec !== undefined && (
                      <DiskIOItem>
                        <DiskIOLabel>READ:</DiskIOLabel>
                        <DiskIOValue>
                          {formatBytesPerSec(disk.readBytesPerSec)}
                        </DiskIOValue>
                      </DiskIOItem>
                    )}

                    {disk.writeBytesPerSec !== undefined && (
                      <DiskIOItem>
                        <DiskIOLabel>write:</DiskIOLabel>
                        <DiskIOValue>
                          {formatBytesPerSec(disk.writeBytesPerSec)}
                        </DiskIOValue>
                      </DiskIOItem>
                    )}

                    {disk.readOpsPerSec !== undefined && (
                      <DiskIOItem>
                        <DiskIOLabel>r-ops:</DiskIOLabel>
                        <DiskIOValue>
                          {Math.round(disk.readOpsPerSec)}/s
                        </DiskIOValue>
                      </DiskIOItem>
                    )}

                    {disk.writeOpsPerSec !== undefined && (
                      <DiskIOItem>
                        <DiskIOLabel>w-ops:</DiskIOLabel>
                        <DiskIOValue>
                          {Math.round(disk.writeOpsPerSec)}/s
                        </DiskIOValue>
                      </DiskIOItem>
                    )}
                  </DiskIOStats>
                )}
              </DiskItem>
            );
          })}
        </DiskList>

        {disks.length === 0 && !error && (
          <div
            className="crt-no-data-panel"
            style={{
              textAlign: 'center',
              padding: '20px',
              border: `1px solid ${themeConfig.colors.secondary}`,
              backgroundColor: `${themeConfig.colors.secondary}08`,
            }}
          >
            <div className="crt-text" style={{ marginBottom: '8px' }}>
              No disk data available
            </div>
            <div
              className="crt-text"
              style={{ fontSize: '12px', opacity: 0.7 }}
            >
              {availability?.available === false
                ? 'Disk monitoring not supported in this environment'
                : 'Waiting for disk metrics...'}
            </div>
            {onRetry && (
              <button
                onClick={onRetry}
                className="crt-interactive"
                style={{
                  background: 'transparent',
                  border: `1px solid ${themeConfig.colors.primary}`,
                  color: themeConfig.colors.primary,
                  padding: '4px 12px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  marginTop: '8px',
                }}
              >
                REFRESH
              </button>
            )}
          </div>
        )}
      </DiskContainer>
    );
  },
  (prevProps, nextProps) => {
    // Custom comparison for performance optimization
    return (
      prevProps.isLoading === nextProps.isLoading &&
      prevProps.className === nextProps.className &&
      prevProps.showDiagnostics === nextProps.showDiagnostics &&
      prevProps.error === nextProps.error &&
      prevProps.availability === nextProps.availability &&
      prevProps.onRetry === nextProps.onRetry &&
      prevProps.onClearError === nextProps.onClearError &&
      prevProps.onRunDiagnostics === nextProps.onRunDiagnostics &&
      prevProps.disks.length === nextProps.disks.length &&
      prevProps.disks.every((disk, index) => {
        const nextDisk = nextProps.disks[index];
        return (
          nextDisk &&
          disk.name === nextDisk.name &&
          disk.mountPoint === nextDisk.mountPoint &&
          disk.fileSystem === nextDisk.fileSystem &&
          disk.totalSpace === nextDisk.totalSpace &&
          disk.usedSpace === nextDisk.usedSpace &&
          disk.availableSpace === nextDisk.availableSpace &&
          disk.readBytesPerSec === nextDisk.readBytesPerSec &&
          disk.writeBytesPerSec === nextDisk.writeBytesPerSec &&
          disk.readOpsPerSec === nextDisk.readOpsPerSec &&
          disk.writeOpsPerSec === nextDisk.writeOpsPerSec
        );
      })
    );
  }
);
