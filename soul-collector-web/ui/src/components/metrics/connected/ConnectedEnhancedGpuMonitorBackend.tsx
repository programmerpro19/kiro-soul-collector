/**
 * Connected Enhanced GPU Monitor Component for Backend Data
 *
 * Enhanced GPU Monitor component connected to backend data through WebSocket.
 * Uses improved GPU data transformation logic with proper null/zero value handling.
 */

import React, { useCallback, useMemo } from 'react';
import { useBackendMetrics } from '../../../hooks/useBackendMetrics';
import {
  createGpuDisplayConfig,
  getGpuDataSummary,
  transformBackendGpuData,
  validateGpuData,
} from '../../../utils/gpuDataTransform';
import {
  EnhancedGpuMonitor,
  type EnhancedGpuData,
  type GpuDisplayConfig,
} from '../gpu-monitor';

/**
 * Connected Enhanced GPU Monitor Backend Props
 */
export interface ConnectedEnhancedGpuMonitorBackendProps {
  /** Custom class name */
  className?: string;
  /** Display configuration for optional metrics */
  displayConfig?: Partial<GpuDisplayConfig>;
  /** Whether to log validation warnings */
  enableValidation?: boolean;
  /** Whether to log data summaries for debugging */
  enableDebugLogging?: boolean;
  /** WebSocket URL for backend connection */
  wsUrl?: string;
}

/**
 * Connected Enhanced GPU Monitor Component for Backend Data
 *
 * Wraps the EnhancedGpuMonitor component with live data from the backend server.
 * Handles loading states, errors, and data transformation with improved logic
 * for handling null/zero temperature and other optional metric values.
 */
export const ConnectedEnhancedGpuMonitorBackend: React.FC<
  ConnectedEnhancedGpuMonitorBackendProps
> = ({
  className,
  displayConfig = {},
  enableValidation = true,
  enableDebugLogging = false,
  wsUrl,
}) => {
  const backendMetrics = useBackendMetrics({
    wsUrl,
    autoConnect: true,
  });

  // Create complete display configuration
  const fullDisplayConfig = useMemo(
    () => createGpuDisplayConfig(displayConfig),
    [displayConfig]
  );

  /**
   * Transform GPU data using enhanced transformation logic
   */
  const transformGpuData = useCallback((): EnhancedGpuData[] => {
    const systemMetrics = backendMetrics.metrics;

    // Use the enhanced transformation logic for backend data
    const gpuData = transformBackendGpuData(systemMetrics, fullDisplayConfig);

    // Validate data if enabled
    if (enableValidation && gpuData.length > 0) {
      const validation = validateGpuData(gpuData);

      if (validation.issues.length > 0) {
        console.warn('Backend GPU data validation issues:', validation.issues);
      }

      if (validation.warnings.length > 0) {
        console.warn(
          'Backend GPU data validation warnings:',
          validation.warnings
        );
      }
    }

    // Log data summary if debug logging is enabled
    if (enableDebugLogging) {
      const summary = getGpuDataSummary(gpuData);
      console.log('Backend GPU data summary:', summary);
    }

    return gpuData;
  }, [
    backendMetrics.metrics,
    fullDisplayConfig,
    enableValidation,
    enableDebugLogging,
  ]);

  /**
   * Create error information from backend metrics state
   */
  const createErrorInfo = useCallback((): Error | null => {
    return backendMetrics.error;
  }, [backendMetrics.error]);

  /**
   * Handle retry attempts
   */
  const handleRetry = useCallback(async () => {
    try {
      backendMetrics.clearError();
      backendMetrics.connect();
    } catch (error) {
      console.error('Enhanced GPU monitor backend retry failed:', error);
    }
  }, [backendMetrics]);

  /**
   * Handle error clearing
   */
  const handleClearError = useCallback(() => {
    backendMetrics.clearError();
  }, [backendMetrics]);

  // Memoize computed values
  const gpuData = useMemo(() => transformGpuData(), [transformGpuData]);
  const errorInfo = useMemo(() => createErrorInfo(), [createErrorInfo]);

  return (
    <EnhancedGpuMonitor
      gpus={gpuData}
      isLoading={backendMetrics.isConnecting || !backendMetrics.isConnected}
      error={errorInfo}
      displayConfig={fullDisplayConfig}
      className={className}
      onRetry={handleRetry}
      onClearError={handleClearError}
    />
  );
};
