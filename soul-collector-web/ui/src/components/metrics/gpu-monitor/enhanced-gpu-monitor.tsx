/**
 * Enhanced GPU Monitor Component
 *
 * Enhanced version of the GPU monitor that implements conditional temperature display logic.
 * Shows temperature only if temperature > 0 and not null, removes the metric entirely when unavailable.
 * Applies same logic to other optional GPU metrics (power, clock speed).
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
 * Enhanced GPU Data Interface
 */
export interface EnhancedGpuData {
  /** GPU name/model */
  name: string;
  /** GPU utilization percentage */
  utilization: number;
  /** Memory used in bytes */
  memoryUsed: number;
  /** Total memory in bytes */
  memoryTotal: number;
  /** GPU temperature in Celsius (optional) */
  temperature?: number | null;
  /** GPU power usage in watts (optional) */
  powerUsage?: number | null;
  /** GPU clock speed in MHz (optional) */
  clockSpeed?: number | null;
  /** Memory clock speed in MHz (optional) */
  memoryClockSpeed?: number | null;
  /** GPU vendor (optional) */
  vendor?: string;
}

/**
 * GPU Display Configuration
 */
export interface GpuDisplayConfig {
  /** Whether to show temperature if available */
  showTemperature: boolean;
  /** Whether to show power usage if available */
  showPowerUsage: boolean;
  /** Whether to show clock speed if available */
  showClockSpeed: boolean;
  /** Whether to show memory clock speed if available */
  showMemoryClockSpeed: boolean;
}

/**
 * Enhanced GPU Monitor Props
 */
export interface EnhancedGpuMonitorProps {
  /** Array of GPU data */
  gpus: EnhancedGpuData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Error information */
  error?: Error | null;
  /** Display configuration */
  displayConfig?: Partial<GpuDisplayConfig>;
  /** Custom class name */
  className?: string;
  /** Callback for retry attempts */
  onRetry?: () => void;
  /** Callback for clearing errors */
  onClearError?: () => void;
}

/**
 * Default display configuration
 */
const DEFAULT_DISPLAY_CONFIG: GpuDisplayConfig = {
  showTemperature: true,
  showPowerUsage: true,
  showClockSpeed: true,
  showMemoryClockSpeed: true,
};

/**
 * Enhanced GPU Monitor Component
 *
 * Implements conditional display logic for optional GPU metrics:
 * - Temperature: Show only if temperature > 0 and not null
 * - Power Usage: Show only if power_usage > 0 and not null
 * - Clock Speed: Show only if clock_speed > 0 and not null
 */
export const EnhancedGpuMonitor: React.FC<EnhancedGpuMonitorProps> = ({
  gpus = [],
  isLoading = false,
  error = null,
  displayConfig = {},
  className,
  onRetry,
  onClearError,
}) => {
  const { themeConfig } = useTheme();
  const config = { ...DEFAULT_DISPLAY_CONFIG, ...displayConfig };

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
   * Check if temperature should be displayed
   * Only show if temperature > 0 and not null/undefined
   */
  const shouldShowTemperature = (temperature?: number | null): boolean => {
    return (
      config.showTemperature &&
      temperature !== null &&
      temperature !== undefined &&
      temperature > 0
    );
  };

  /**
   * Check if power usage should be displayed
   * Only show if power_usage > 0 and not null/undefined
   */
  const shouldShowPowerUsage = (powerUsage?: number | null): boolean => {
    return (
      config.showPowerUsage &&
      powerUsage !== null &&
      powerUsage !== undefined &&
      powerUsage > 0
    );
  };

  /**
   * Check if clock speed should be displayed
   * Only show if clock_speed > 0 and not null/undefined
   */
  const shouldShowClockSpeed = (clockSpeed?: number | null): boolean => {
    return (
      config.showClockSpeed &&
      clockSpeed !== null &&
      clockSpeed !== undefined &&
      clockSpeed > 0
    );
  };

  /**
   * Check if memory clock speed should be displayed
   * Only show if memory_clock_speed > 0 and not null/undefined
   */
  const shouldShowMemoryClockSpeed = (
    memoryClockSpeed?: number | null
  ): boolean => {
    return (
      config.showMemoryClockSpeed &&
      memoryClockSpeed !== null &&
      memoryClockSpeed !== undefined &&
      memoryClockSpeed > 0
    );
  };

  /**
   * Render error state
   */
  const renderErrorState = () => {
    if (!error) return null;

    return (
      <div
        className="crt-error-panel"
        style={{
          border: `1px solid #ff4444`,
          padding: '12px',
          margin: '8px 0',
          backgroundColor: '#ff444410',
        }}
      >
        <div
          className="crt-text"
          style={{ color: '#ff4444', fontWeight: 'bold' }}
        >
          ENHANCED GPU MONITOR ERROR
        </div>

        <div className="crt-text" style={{ margin: '8px 0' }}>
          {error.message}
        </div>

        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          {onRetry && (
            <button
              onClick={onRetry}
              className="crt-interactive"
              style={{
                background: 'transparent',
                border: `1px solid #ff4444`,
                color: '#ff4444',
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
        </div>
      </div>
    );
  };

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <GpuContainer className={`crt-loading ${className || ''}`}>
        <GpuHeader>ENHANCED GPU MONITOR</GpuHeader>
        <div className="crt-text">Collecting GPU metrics...</div>
        {error && renderErrorState()}
      </GpuContainer>
    );
  }

  /**
   * Render no GPU data state
   */
  if (gpus.length === 0 && !error) {
    return (
      <GpuContainer className={className}>
        <GpuHeader>ENHANCED GPU MONITOR</GpuHeader>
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
            No GPU data available
          </div>
          <div
            className="crt-text"
            style={{ fontSize: '12px', opacity: 0.7, marginBottom: '12px' }}
          >
            GPU monitoring may not be supported in this environment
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
              }}
            >
              REFRESH
            </button>
          )}
        </div>
      </GpuContainer>
    );
  }

  return (
    <GpuContainer className={className}>
      <GpuHeader>ENHANCED GPU MONITOR</GpuHeader>

      {/* Error State Display */}
      {error && renderErrorState()}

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
                  {shouldShowClockSpeed(gpu.clockSpeed) &&
                    ` • ${gpu.clockSpeed}MHz`}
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

              {/* GPU Statistics - Only show available metrics */}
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

                {/* Only show power usage if available and > 0 */}
                {shouldShowPowerUsage(gpu.powerUsage) && (
                  <GpuStatItem>
                    <GpuStatLabel>POWER:</GpuStatLabel>
                    <GpuStatValue $critical={false}>
                      {Math.round(gpu.powerUsage!)}W
                    </GpuStatValue>
                  </GpuStatItem>
                )}

                {/* Only show memory clock speed if available and > 0 */}
                {shouldShowMemoryClockSpeed(gpu.memoryClockSpeed) && (
                  <GpuStatItem>
                    <GpuStatLabel>MEM CLK:</GpuStatLabel>
                    <GpuStatValue $critical={false}>
                      {gpu.memoryClockSpeed}MHz
                    </GpuStatValue>
                  </GpuStatItem>
                )}
              </GpuStats>

              {/* Temperature Display - Only show if temperature > 0 and not null */}
              {shouldShowTemperature(gpu.temperature) && (
                <GpuTemperature
                  $temperature={gpu.temperature!}
                  $color={getTemperatureColor(gpu.temperature!)}
                >
                  TEMP: {Math.round(gpu.temperature!)}°C
                </GpuTemperature>
              )}
            </GpuItem>
          );
        })}
      </GpuList>
    </GpuContainer>
  );
};
