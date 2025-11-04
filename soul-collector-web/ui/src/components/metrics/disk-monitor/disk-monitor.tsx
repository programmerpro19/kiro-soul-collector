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
 * Disk Monitor Props
 */
export interface DiskMonitorProps {
  /** Array of disk usage data */
  disks: DiskData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
}

/**
 * Disk Monitor Component
 * Renders disk usage data with theme-aware CRT styling
 */
export const DiskMonitor: React.FC<DiskMonitorProps> = React.memo(
  ({ disks = [], isLoading = false, className }) => {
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
     * Render loading state
     */
    if (isLoading) {
      return (
        <DiskContainer className={`crt-loading ${className || ''}`}>
          <DiskHeader>DISK MONITOR</DiskHeader>
          <div className="crt-text">Collecting disk metrics...</div>
        </DiskContainer>
      );
    }

    return (
      <DiskContainer className={className}>
        <DiskHeader>DISK MONITOR</DiskHeader>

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

        {disks.length === 0 && (
          <div
            className="crt-text"
            style={{ textAlign: 'center', padding: '20px' }}
          >
            No disk data available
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
