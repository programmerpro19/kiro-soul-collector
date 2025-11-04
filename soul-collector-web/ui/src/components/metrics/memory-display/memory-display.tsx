/**
 * Memory Display Component
 * Displays real-time memory usage with CRT styling and theme integration
 */

import React from 'react';
import { ResponsiveHeading, ResponsiveText } from '../../../styles/responsive';
import { useTheme } from '../../themes';
import {
  MemoryBreakdown,
  MemoryBreakdownColor,
  MemoryBreakdownItem,
  MemoryBreakdownLabel,
  MemoryBreakdownValue,
  MemoryContainer,
  MemoryHeader,
  MemoryStatItem,
  MemoryStatLabel,
  MemoryStatsGrid,
  MemoryStatValue,
  MemoryUsageBar,
  MemoryUsageFill,
  MemoryUsageLabel,
} from './memory-display.styles';

/**
 * Memory Usage Data Interface
 */
export interface MemoryData {
  /** Total memory in bytes */
  total: number;
  /** Used memory in bytes */
  used: number;
  /** Available memory in bytes */
  available: number;
  /** Free memory in bytes (optional) */
  free?: number;
  /** Cached memory in bytes (optional) */
  cached?: number;
  /** Buffer memory in bytes (optional) */
  buffers?: number;
  /** Shared memory in bytes (optional) */
  shared?: number;
  /** Swap total in bytes (optional) */
  swapTotal?: number;
  /** Swap used in bytes (optional) */
  swapUsed?: number;
  /** Swap free in bytes (optional) */
  swapFree?: number;
  /** Swap cached in bytes (optional) */
  swapCached?: number;
  /** Memory pressure percentage (optional) */
  pressure?: number;
  /** Page faults per second (optional) */
  pageFaults?: number;
}

/**
 * Memory Display Props
 */
export interface MemoryDisplayProps {
  /** Memory usage data */
  memory: MemoryData;
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
}

/**
 * Memory Display Component
 * Renders memory usage data with theme-aware CRT styling
 */
export const MemoryDisplay: React.FC<MemoryDisplayProps> = React.memo(
  ({ memory, isLoading = false, className }) => {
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
      if (percentage >= 90) return '#ff4444'; // Critical - red
      if (percentage >= 80) return '#ffaa44'; // High - orange
      if (percentage >= 70) return '#ffff44'; // Medium-high - yellow
      return themeConfig.colors.primary; // Normal - theme color
    };

    /**
     * Render loading state
     */
    if (isLoading) {
      return (
        <MemoryContainer className={`crt-loading ${className || ''}`}>
          <MemoryHeader>MEMORY MONITOR</MemoryHeader>
          <div className="crt-text">Collecting memory metrics...</div>
        </MemoryContainer>
      );
    }

    const usagePercentage = getUsagePercentage(memory.used, memory.total);
    const swapPercentage = memory.swapTotal
      ? getUsagePercentage(memory.swapUsed || 0, memory.swapTotal)
      : 0;

    return (
      <MemoryContainer className={className}>
        <ResponsiveHeading level={2} theme={themeConfig}>
          MEMORY MONITOR
        </ResponsiveHeading>

        {/* Main Memory Usage Bar */}
        <MemoryUsageBar>
          <MemoryUsageFill
            $progress={usagePercentage}
            $color={getUsageColor(usagePercentage)}
          />
          <MemoryUsageLabel>
            RAM: {formatBytes(memory.used)} / {formatBytes(memory.total)} (
            {Math.round(usagePercentage)}%)
          </MemoryUsageLabel>
        </MemoryUsageBar>

        {/* Memory Statistics Grid */}
        <MemoryStatsGrid>
          <MemoryStatItem>
            <MemoryStatLabel>TOTAL:</MemoryStatLabel>
            <MemoryStatValue $critical={false}>
              {formatBytes(memory.total)}
            </MemoryStatValue>
          </MemoryStatItem>

          <MemoryStatItem>
            <MemoryStatLabel>USED:</MemoryStatLabel>
            <MemoryStatValue $critical={usagePercentage >= 80}>
              {formatBytes(memory.used)}
            </MemoryStatValue>
          </MemoryStatItem>

          <MemoryStatItem>
            <MemoryStatLabel>AVAILABLE:</MemoryStatLabel>
            <MemoryStatValue $critical={false}>
              {formatBytes(memory.available)}
            </MemoryStatValue>
          </MemoryStatItem>

          {memory.free !== undefined && (
            <MemoryStatItem>
              <MemoryStatLabel>FREE:</MemoryStatLabel>
              <MemoryStatValue $critical={false}>
                {formatBytes(memory.free)}
              </MemoryStatValue>
            </MemoryStatItem>
          )}

          <MemoryStatItem>
            <MemoryStatLabel>USAGE:</MemoryStatLabel>
            <MemoryStatValue $critical={usagePercentage >= 80}>
              {Math.round(usagePercentage)}%
            </MemoryStatValue>
          </MemoryStatItem>

          {memory.pressure !== undefined && (
            <MemoryStatItem>
              <MemoryStatLabel>PRESSURE:</MemoryStatLabel>
              <MemoryStatValue $critical={memory.pressure >= 70}>
                {Math.round(memory.pressure)}%
              </MemoryStatValue>
            </MemoryStatItem>
          )}
        </MemoryStatsGrid>

        {/* Memory Breakdown */}
        {(memory.cached || memory.buffers || memory.shared) && (
          <MemoryBreakdown>
            {memory.cached && (
              <MemoryBreakdownItem>
                <MemoryBreakdownColor $color={themeConfig.colors.accent} />
                <MemoryBreakdownLabel>CACHED:</MemoryBreakdownLabel>
                <MemoryBreakdownValue>
                  {formatBytes(memory.cached)}
                </MemoryBreakdownValue>
              </MemoryBreakdownItem>
            )}

            {memory.buffers && (
              <MemoryBreakdownItem>
                <MemoryBreakdownColor $color={themeConfig.colors.secondary} />
                <MemoryBreakdownLabel>BUFFERS:</MemoryBreakdownLabel>
                <MemoryBreakdownValue>
                  {formatBytes(memory.buffers)}
                </MemoryBreakdownValue>
              </MemoryBreakdownItem>
            )}

            {memory.shared && (
              <MemoryBreakdownItem>
                <MemoryBreakdownColor $color="#ffaa44" />
                <MemoryBreakdownLabel>SHARED:</MemoryBreakdownLabel>
                <MemoryBreakdownValue>
                  {formatBytes(memory.shared)}
                </MemoryBreakdownValue>
              </MemoryBreakdownItem>
            )}
          </MemoryBreakdown>
        )}

        {/* Performance Metrics */}
        {memory.pageFaults !== undefined && (
          <div style={{ marginTop: '12px', textAlign: 'center' }}>
            <ResponsiveText theme={themeConfig} size="small">
              PAGE FAULTS: {Math.round(memory.pageFaults)}/s
            </ResponsiveText>
          </div>
        )}

        {/* Swap Memory (if available) */}
        {memory.swapTotal && memory.swapTotal > 0 && (
          <>
            <MemoryUsageBar style={{ marginTop: '16px' }}>
              <MemoryUsageFill
                $progress={swapPercentage}
                $color={getUsageColor(swapPercentage)}
              />
              <MemoryUsageLabel>
                SWAP: {formatBytes(memory.swapUsed || 0)} /{' '}
                {formatBytes(memory.swapTotal)} ({Math.round(swapPercentage)}%)
              </MemoryUsageLabel>
            </MemoryUsageBar>

            {/* Swap Details */}
            {(memory.swapFree !== undefined ||
              memory.swapCached !== undefined) && (
              <MemoryStatsGrid style={{ marginTop: '8px' }}>
                {memory.swapFree !== undefined && (
                  <MemoryStatItem>
                    <MemoryStatLabel>SWAP FREE:</MemoryStatLabel>
                    <MemoryStatValue $critical={false}>
                      {formatBytes(memory.swapFree)}
                    </MemoryStatValue>
                  </MemoryStatItem>
                )}
                {memory.swapCached !== undefined && (
                  <MemoryStatItem>
                    <MemoryStatLabel>SWAP CACHED:</MemoryStatLabel>
                    <MemoryStatValue $critical={false}>
                      {formatBytes(memory.swapCached)}
                    </MemoryStatValue>
                  </MemoryStatItem>
                )}
              </MemoryStatsGrid>
            )}
          </>
        )}
      </MemoryContainer>
    );
  },
  (prevProps, nextProps) => {
    // Custom comparison for performance optimization
    const prevMem = prevProps.memory;
    const nextMem = nextProps.memory;

    return (
      prevProps.isLoading === nextProps.isLoading &&
      prevProps.className === nextProps.className &&
      prevMem.total === nextMem.total &&
      prevMem.used === nextMem.used &&
      prevMem.available === nextMem.available &&
      prevMem.cached === nextMem.cached &&
      prevMem.buffers === nextMem.buffers &&
      prevMem.swapTotal === nextMem.swapTotal &&
      prevMem.swapUsed === nextMem.swapUsed
    );
  }
);
