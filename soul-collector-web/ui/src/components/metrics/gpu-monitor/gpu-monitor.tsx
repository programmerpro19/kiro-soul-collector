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
 * Error information for GPU monitoring
 */
export interface GpuError {
  /** Error type */
  type:
    | 'initialization'
    | 'collection'
    | 'unavailable'
    | 'permission'
    | 'timeout'
    | 'unsupported';
  /** Error message */
  message: string;
  /** Detailed error information */
  details?: string;
  /** Whether this error is retryable */
  retryable: boolean;
  /** Timestamp when error occurred */
  timestamp: number;
  /** Specific GPU that failed (if applicable) */
  gpuName?: string;
}

/**
 * Availability status for GPU metrics
 */
export interface GpuAvailability {
  /** Whether GPU metrics are available */
  available: boolean;
  /** Reason if not available */
  reason?: string;
  /** Last time availability was checked */
  lastChecked: number;
  /** Supported features */
  supportedFeatures: {
    basicInfo: boolean;
    utilization: boolean;
    memoryStats: boolean;
    temperature: boolean;
    powerUsage: boolean;
  };
  /** Browser limitations */
  browserLimitations: {
    webglAvailable: boolean;
    webgpuAvailable: boolean;
    performanceApi: boolean;
    directGpuAccess: boolean;
  };
  /** Detected GPU information */
  detectedGpus: {
    webglRenderer?: string;
    webglVendor?: string;
    webgpuAdapters?: string[];
  };
}

/**
 * GPU Monitor Props
 */
export interface GpuMonitorProps {
  /** Array of GPU data */
  gpus: GpuData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Error information */
  error?: GpuError | null;
  /** Availability status */
  availability?: GpuAvailability | null;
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
 * GPU Monitor Component
 * Renders GPU usage data with theme-aware CRT styling
 */
export const GpuMonitor: React.FC<GpuMonitorProps> = ({
  gpus = [],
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
   * Get error severity color
   */
  const getErrorColor = (errorType: GpuError['type']): string => {
    switch (errorType) {
      case 'initialization':
      case 'collection':
        return '#ff4444'; // Critical - red
      case 'timeout':
        return '#ffaa44'; // Warning - orange
      case 'unavailable':
      case 'permission':
      case 'unsupported':
        return '#ffff44'; // Info - yellow
      default:
        return themeConfig.colors.primary;
    }
  };

  /**
   * Format error message for display
   */
  const formatErrorMessage = (error: GpuError): string => {
    const baseMessage = error.message;
    if (error.gpuName) {
      return `${error.gpuName}: ${baseMessage}`;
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
          GPU MONITOR ERROR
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
   * Render availability status with GPU limitations explanation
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
          GPU MONITORING CAPABILITIES
        </div>

        <div className="crt-text" style={{ fontSize: '11px', margin: '4px 0' }}>
          Status: {availability.available ? 'AVAILABLE' : 'LIMITED'}
          {availability.reason && ` (${availability.reason})`}
        </div>

        <div
          className="crt-text"
          style={{ fontSize: '10px', opacity: 0.7, margin: '2px 0' }}
        >
          Features: Basic Info:{' '}
          {availability.supportedFeatures.basicInfo ? 'YES' : 'NO'} |
          Utilization:{' '}
          {availability.supportedFeatures.utilization ? 'YES' : 'NO'} | Memory:{' '}
          {availability.supportedFeatures.memoryStats ? 'YES' : 'NO'} |
          Temperature:{' '}
          {availability.supportedFeatures.temperature ? 'YES' : 'NO'} | Power:{' '}
          {availability.supportedFeatures.powerUsage ? 'YES' : 'NO'}
        </div>

        <div
          className="crt-text"
          style={{ fontSize: '10px', opacity: 0.7, margin: '2px 0' }}
        >
          Browser APIs: WebGL:{' '}
          {availability.browserLimitations.webglAvailable ? 'YES' : 'NO'} |
          WebGPU:{' '}
          {availability.browserLimitations.webgpuAvailable ? 'YES' : 'NO'} |
          Performance:{' '}
          {availability.browserLimitations.performanceApi ? 'YES' : 'NO'} |
          Direct Access:{' '}
          {availability.browserLimitations.directGpuAccess ? 'YES' : 'NO'}
        </div>

        {availability.detectedGpus.webglRenderer && (
          <div
            className="crt-text"
            style={{ fontSize: '10px', opacity: 0.8, margin: '2px 0' }}
          >
            Detected: {availability.detectedGpus.webglVendor}{' '}
            {availability.detectedGpus.webglRenderer}
          </div>
        )}

        {availability.detectedGpus.webgpuAdapters &&
          availability.detectedGpus.webgpuAdapters.length > 0 && (
            <div
              className="crt-text"
              style={{ fontSize: '10px', opacity: 0.8, margin: '2px 0' }}
            >
              WebGPU Adapters:{' '}
              {availability.detectedGpus.webgpuAdapters.join(', ')}
            </div>
          )}

        <div className="crt-text" style={{ fontSize: '10px', opacity: 0.6 }}>
          Last Checked:{' '}
          {new Date(availability.lastChecked).toLocaleTimeString()}
        </div>

        {!availability.available && (
          <div
            className="crt-text"
            style={{
              fontSize: '10px',
              opacity: 0.9,
              margin: '4px 0',
              color: '#ffaa44',
            }}
          >
            Note: Browser security restrictions limit GPU monitoring
            capabilities. Only basic GPU detection is possible in web
            environments.
          </div>
        )}
      </div>
    );
  };

  /**
   * Render progressive loading state
   */
  if (isLoading) {
    return (
      <GpuContainer className={`crt-loading ${className || ''}`}>
        <GpuHeader>GPU MONITOR</GpuHeader>
        <div className="crt-text">
          {error
            ? 'Retrying GPU metrics collection...'
            : 'Collecting GPU metrics...'}
        </div>
        {error && renderErrorState()}
        {renderAvailabilityStatus()}
      </GpuContainer>
    );
  }

  /**
   * Render no GPU data state with enhanced information
   */
  if (gpus.length === 0 && !error) {
    return (
      <GpuContainer className={className}>
        <GpuHeader>GPU MONITOR</GpuHeader>

        {/* Availability Status */}
        {renderAvailabilityStatus()}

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
            style={{ fontSize: '12px', opacity: 0.7, marginBottom: '8px' }}
          >
            {availability?.available === false
              ? availability.reason ||
                'GPU monitoring not supported in browser environment'
              : 'GPU detection in progress...'}
          </div>

          {availability?.browserLimitations.webglAvailable &&
            availability.detectedGpus.webglRenderer && (
              <div
                className="crt-text"
                style={{ fontSize: '11px', opacity: 0.8, marginBottom: '8px' }}
              >
                WebGL GPU detected: {availability.detectedGpus.webglVendor}{' '}
                {availability.detectedGpus.webglRenderer}
              </div>
            )}

          <div
            className="crt-text"
            style={{ fontSize: '11px', opacity: 0.6, marginBottom: '12px' }}
          >
            Browser limitations prevent detailed GPU monitoring. Only basic GPU
            detection is possible in web environments.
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
                marginRight: '8px',
              }}
            >
              REFRESH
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
              CHECK CAPABILITIES
            </button>
          )}
        </div>
      </GpuContainer>
    );
  }

  return (
    <GpuContainer className={className}>
      <GpuHeader>GPU MONITOR</GpuHeader>

      {/* Error State Display */}
      {error && renderErrorState()}

      {/* Availability Status */}
      {renderAvailabilityStatus()}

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
