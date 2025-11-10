/**
 * Connected Enhanced GPU Monitor Component
 *
 * Enhanced GPU Monitor component connected to live data through metrics hooks.
 * Uses improved GPU data transformation logic with proper null/zero value handling.
 */

import React, { useCallback, useMemo } from 'react';
import { useMetricsContext } from '../../../context/MetricsContext';
import {
  createGpuDisplayConfig,
  getGpuDataSummary,
  validateGpuData,
} from '../../../utils/gpuDataTransform';
import {
  EnhancedGpuMonitor,
  type EnhancedGpuData,
  type GpuDisplayConfig,
} from '../gpu-monitor';

/**
 * Connected Enhanced GPU Monitor Props
 */
export interface ConnectedEnhancedGpuMonitorProps {
  /** Custom class name */
  className?: string;
  /** Display configuration for optional metrics */
  displayConfig?: Partial<GpuDisplayConfig>;
  /** Whether to log validation warnings */
  enableValidation?: boolean;
  /** Whether to log data summaries for debugging */
  enableDebugLogging?: boolean;
}

/**
 * Check if a metric should be included based on value and configuration
 */
const shouldIncludeMetric = (
  value: number | undefined | null,
  showConfig: boolean = true
): boolean => {
  // Don't include if configuration says not to show
  if (!showConfig) {
    return false;
  }

  // Don't include if value is null or undefined
  if (value === null || value === undefined) {
    return false;
  }

  // Don't include if value is 0 (indicates unavailable data)
  if (value === 0) {
    return false;
  }

  return true;
};

/**
 * Connected Enhanced GPU Monitor Component
 *
 * Wraps the EnhancedGpuMonitor component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation with improved logic
 * for handling null/zero temperature and other optional metric values.
 */
export const ConnectedEnhancedGpuMonitor: React.FC<
  ConnectedEnhancedGpuMonitorProps
> = ({
  className,
  displayConfig = {},
  enableValidation = true,
  enableDebugLogging = false,
}) => {
  const { metricsManager } = useMetricsContext();

  // Create complete display configuration
  const fullDisplayConfig = useMemo(
    () => createGpuDisplayConfig(displayConfig),
    [displayConfig]
  );

  /**
   * Transform GPU data using enhanced transformation logic
   */
  const transformGpuData = useCallback((): EnhancedGpuData[] => {
    const gpu = metricsManager.metrics.gpu;

    if (!gpu) {
      return [];
    }

    // Transform the GPU data directly since it's already in the right format
    const gpuData: EnhancedGpuData[] = [
      {
        name: gpu.name,
        utilization: gpu.utilization,
        memoryUsed: gpu.memory_used,
        memoryTotal: gpu.memory_total,
        // Apply conditional logic for optional metrics
        temperature: shouldIncludeMetric(
          gpu.temperature,
          fullDisplayConfig.showTemperature
        )
          ? gpu.temperature
          : null,
        powerUsage: shouldIncludeMetric(
          gpu.power_usage,
          fullDisplayConfig.showPowerUsage
        )
          ? gpu.power_usage
          : null,
        clockSpeed: shouldIncludeMetric(
          gpu.clock_speed,
          fullDisplayConfig.showClockSpeed
        )
          ? gpu.clock_speed
          : null,
        memoryClockSpeed: null, // Not available in WASM data
        vendor: 'Unknown', // Not available in WASM data
      },
    ];

    // Validate data if enabled
    if (enableValidation && gpuData.length > 0) {
      const validation = validateGpuData(gpuData);

      if (validation.issues.length > 0) {
        console.warn('GPU data validation issues:', validation.issues);
      }

      if (validation.warnings.length > 0) {
        console.warn('GPU data validation warnings:', validation.warnings);
      }
    }

    // Log data summary if debug logging is enabled
    if (enableDebugLogging) {
      const summary = getGpuDataSummary(gpuData);
      console.log('GPU data summary:', summary);
    }

    return gpuData;
  }, [
    metricsManager.metrics.gpu,
    fullDisplayConfig,
    enableValidation,
    enableDebugLogging,
  ]);

  /**
   * Create error information from metrics manager state
   */
  const createErrorInfo = useCallback((): Error | null => {
    if (!metricsManager.hasErrors || !metricsManager.error) {
      return null;
    }

    return metricsManager.error;
  }, [metricsManager.hasErrors, metricsManager.error]);

  /**
   * Handle retry attempts
   */
  const handleRetry = useCallback(async () => {
    try {
      metricsManager.clearErrors();
      await metricsManager.fetchMetrics();
    } catch (error) {
      console.error('Enhanced GPU monitor retry failed:', error);
    }
  }, [metricsManager]);

  /**
   * Handle error clearing
   */
  const handleClearError = useCallback(() => {
    metricsManager.clearErrors();
  }, [metricsManager]);

  // Memoize computed values
  const gpuData = useMemo(() => transformGpuData(), [transformGpuData]);
  const errorInfo = useMemo(() => createErrorInfo(), [createErrorInfo]);

  return (
    <EnhancedGpuMonitor
      gpus={gpuData}
      isLoading={
        metricsManager.isLoading ||
        metricsManager.isFetching ||
        !metricsManager.isInitialized
      }
      error={errorInfo}
      displayConfig={fullDisplayConfig}
      className={className}
      onRetry={handleRetry}
      onClearError={handleClearError}
    />
  );
};
