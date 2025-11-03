/**
 * GPU Monitor Component
 * Displays real-time GPU usage with CRT styling and theme integration
 */

import React from 'react';
import { useTheme } from '../../themes';
import {
  GpuContainer,
  GpuHeader,
  GpuInfo,
  GpuItem,
  GpuList,
  GpuName,
  GpuNoData,
  GpuSpecs,
  GpuStatItem,
  GpuStatLabel,
  GpuStats,
  GpuStatValue,
  GpuTemperature,
  GpuUsageBar,
  GpuUsageBars,
  GpuUsageFill,
  GpuUsageLabel,
} from './gpu-monitor.styles';

/**
 * GPU Data Interface
 */
export interface GpuData {
  /** GPU name/model */
  name: string;
  /** GPU utilization percentage */
  utilization: number;
  /** Memory used in bytes */
  memoryUsed: number;
  /** Total memory in bytes */
  memoryTotal: number;
  /** GPU temperature in Celsius (optional) */
  temperature?: number;
  /** GPU power usage in watts (optional) */
  powerUsage?: number;
  /** GPU clock speed in MHz (optional) */
  clockSpeed?: number;
  /** Memory clock speed in MHz (optional) */
  memoryClockSpeed?: number;
  /** GPU vendor (optional) */
  vendor?: string;
}

/**
 * GPU Monitor Props
 */
export interface GpuMonitorProps {
  /** Array of GPU data */
  gpus: GpuData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
}

/**
 * GPU Monitor Component
 * Renders GPU usage data with theme-aware CRT styling
 */
export const GpuMonitor: React.FC<GpuMonitorProps> = ({
  gpus = [],
  isLoading = false,
  className,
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
   * Calculate memory usage percentage
   */
  const getMemoryPercentage = (used: number, total: number): number => {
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
   * Get temperature color
   */
  const getTemperatureColor = (temp: number): string => {
    if (temp >= 85) return '#ff4444'; // Critical - red
    if (temp >= 75) return '#ffaa44'; // High - orange
    if (temp >= 65) return '#ffff44'; // Warm - yellow
    return themeConfig.colors.primary; // Normal - theme color
  };

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <GpuContainer className={`crt-loading ${className || ''}`}>
        <GpuHeader>GPU MONITOR</GpuHeader>
        <div className="crt-text">Collecting GPU metrics...</div>
      </GpuContainer>
    );
  }

  /**
   * Render no GPU data state
   */
  if (gpus.length === 0) {
    return (
      <GpuContainer className={className}>
        <GpuHeader>GPU MONITOR</GpuHeader>
        <GpuNoData>
          <div className="crt-text">No GPU data available</div>
          <div
            className="crt-text"
            style={{ fontSize: '12px', opacity: 0.7, marginTop: '8px' }}
          >
            GPU monitoring may not be supported on this system
          </div>
        </GpuNoData>
      </GpuContainer>
    );
  }

  return (
    <GpuContainer className={className}>
      <GpuHeader>GPU MONITOR</GpuHeader>

      <GpuList>
        {gpus.map((gpu, index) => {
          const memoryPercentage = getMemoryPercentage(
            gpu.memoryUsed,
            gpu.memoryTotal
          );

          return (
            <GpuItem key={`${gpu.name}-${index}`}>
              {/* GPU Information */}
              <GpuInfo>
                <GpuName>{gpu.name}</GpuName>
                <GpuSpecs>
                  {gpu.vendor && `${gpu.vendor} • `}
                  {formatBytes(gpu.memoryTotal)} VRAM
                  {gpu.clockSpeed && ` • ${gpu.clockSpeed}MHz`}
                </GpuSpecs>
              </GpuInfo>

              {/* Usage Bars */}
              <GpuUsageBars>
                {/* GPU Utilization */}
                <GpuUsageBar>
                  <GpuUsageLabel>GPU:</GpuUsageLabel>
                  <GpuUsageFill
                    $progress={gpu.utilization}
                    $color={getUsageColor(gpu.utilization)}
                    $type="utilization"
                  />
                  <GpuUsageLabel>{Math.round(gpu.utilization)}%</GpuUsageLabel>
                </GpuUsageBar>

                {/* Memory Usage */}
                <GpuUsageBar>
                  <GpuUsageLabel>MEM:</GpuUsageLabel>
                  <GpuUsageFill
                    $progress={memoryPercentage}
                    $color={getUsageColor(memoryPercentage)}
                    $type="memory"
                  />
                  <GpuUsageLabel>
                    {formatBytes(gpu.memoryUsed)} /{' '}
                    {formatBytes(gpu.memoryTotal)}
                  </GpuUsageLabel>
                </GpuUsageBar>
              </GpuUsageBars>

              {/* GPU Statistics */}
              <GpuStats>
                <GpuStatItem>
                  <GpuStatLabel>UTILIZATION:</GpuStatLabel>
                  <GpuStatValue $critical={gpu.utilization >= 80}>
                    {Math.round(gpu.utilization)}%
                  </GpuStatValue>
                </GpuStatItem>

                <GpuStatItem>
                  <GpuStatLabel>MEMORY:</GpuStatLabel>
                  <GpuStatValue $critical={memoryPercentage >= 80}>
                    {Math.round(memoryPercentage)}%
                  </GpuStatValue>
                </GpuStatItem>

                {gpu.powerUsage && (
                  <GpuStatItem>
                    <GpuStatLabel>POWER:</GpuStatLabel>
                    <GpuStatValue $critical={false}>
                      {Math.round(gpu.powerUsage)}W
                    </GpuStatValue>
                  </GpuStatItem>
                )}

                {gpu.memoryClockSpeed && (
                  <GpuStatItem>
                    <GpuStatLabel>MEM CLK:</GpuStatLabel>
                    <GpuStatValue $critical={false}>
                      {gpu.memoryClockSpeed}MHz
                    </GpuStatValue>
                  </GpuStatItem>
                )}
              </GpuStats>

              {/* Temperature Display */}
              {gpu.temperature !== undefined && (
                <GpuTemperature
                  $temperature={gpu.temperature}
                  $color={getTemperatureColor(gpu.temperature)}
                >
                  TEMP: {Math.round(gpu.temperature)}°C
                </GpuTemperature>
              )}
            </GpuItem>
          );
        })}
      </GpuList>
    </GpuContainer>
  );
};
