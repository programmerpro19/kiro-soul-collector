/**
 * Connected GPU Monitor Component
 *
 * GPU Monitor component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time GPU usage data.
 */

import React, { useCallback, useMemo } from 'react';
import { useMetricsContext } from '../../../context/MetricsContext';
import type { GpuAvailability, GpuError } from '../gpu-monitor';
import { GpuData, GpuMonitor } from '../gpu-monitor';

/**
 * Connected GPU Monitor Props
 */
export interface ConnectedGpuMonitorProps {
  /** Custom class name */
  className?: string;
  /** Whether to show temperature if available */
  showTemperature?: boolean;
  /** Whether to show power usage if available */
  showPowerUsage?: boolean;
  /** Whether to show diagnostic information */
  showDiagnostics?: boolean;
}

/**
 * Connected GPU Monitor Component
 *
 * Wraps the GpuMonitor component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedGpuMonitor: React.FC<ConnectedGpuMonitorProps> = ({
  className,
  showTemperature = true,
  showPowerUsage = true,
  showDiagnostics = false,
}) => {
  const { metricsManager } = useMetricsContext();

  /**
   * Transform WASM GPU data to component format
   */
  const transformGpuData = useCallback((): GpuData[] => {
    const { gpu } = metricsManager.metrics;

    if (!gpu) {
      return [];
    }

    return [
      {
        name: gpu.name,
        utilization: gpu.utilization,
        memoryUsed: gpu.memory_used,
        memoryTotal: gpu.memory_total,
        temperature: showTemperature ? gpu.temperature : undefined,
        powerUsage: showPowerUsage ? gpu.power_usage : undefined,
        clockSpeed: gpu.clock_speed,
        memoryClockSpeed: undefined, // Not available in WASM data
        vendor: 'Unknown', // Not available in WASM data
      },
    ];
  }, [metricsManager.metrics, showTemperature, showPowerUsage]);

  /**
   * Create error information from metrics manager state
   */
  const createErrorInfo = useCallback((): GpuError | null => {
    if (!metricsManager.hasErrors || !metricsManager.error) {
      return null;
    }

    const error = metricsManager.error;

    // Determine error type based on error message and context
    let errorType: GpuError['type'] = 'collection';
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
    } else if (
      error.message.includes('unsupported') ||
      error.message.includes('browser')
    ) {
      errorType = 'unsupported';
    }

    return {
      type: errorType,
      message: error.message,
      details: error.stack || undefined,
      retryable:
        errorType !== 'unavailable' &&
        errorType !== 'permission' &&
        errorType !== 'unsupported',
      timestamp: Date.now(),
    };
  }, [metricsManager.hasErrors, metricsManager.error]);

  /**
   * Check WebGL and WebGPU capabilities
   */
  const checkGpuCapabilities = useCallback(() => {
    const capabilities = {
      webglAvailable: false,
      webgpuAvailable: false,
      performanceApi: 'performance' in window,
      directGpuAccess: false, // Never available in browser
    };

    const detectedGpus: GpuAvailability['detectedGpus'] = {};

    // Check WebGL
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl && 'getExtension' in gl) {
        capabilities.webglAvailable = true;
        const webglContext = gl as WebGLRenderingContext;
        const debugInfo = webglContext.getExtension(
          'WEBGL_debug_renderer_info'
        );
        if (debugInfo) {
          detectedGpus.webglVendor = webglContext.getParameter(
            debugInfo.UNMASKED_VENDOR_WEBGL
          );
          detectedGpus.webglRenderer = webglContext.getParameter(
            debugInfo.UNMASKED_RENDERER_WEBGL
          );
        }
      }
    } catch (error) {
      console.warn('WebGL detection failed:', error);
    }

    // Check WebGPU
    try {
      if ('gpu' in navigator) {
        capabilities.webgpuAvailable = true;
        // Note: WebGPU adapter enumeration requires async calls
        // This is a simplified check for availability
      }
    } catch (error) {
      console.warn('WebGPU detection failed:', error);
    }

    return { capabilities, detectedGpus };
  }, []);

  /**
   * Create availability status from metrics manager
   */
  const createAvailabilityStatus = useCallback((): GpuAvailability | null => {
    const availability = metricsManager.metricsAvailability;
    const { capabilities, detectedGpus } = checkGpuCapabilities();

    if (!availability) {
      return null;
    }

    return {
      available: availability.gpu,
      reason: availability.gpu
        ? undefined
        : 'GPU monitoring not available in browser environment',
      lastChecked: availability.lastChecked,
      supportedFeatures: {
        basicInfo: capabilities.webglAvailable || capabilities.webgpuAvailable,
        utilization: false, // Not available in browser
        memoryStats: false, // Not available in browser
        temperature: false, // Not available in browser
        powerUsage: false, // Not available in browser
      },
      browserLimitations: capabilities,
      detectedGpus,
    };
  }, [metricsManager.metricsAvailability, checkGpuCapabilities]);

  /**
   * Handle retry attempts
   */
  const handleRetry = useCallback(async () => {
    try {
      metricsManager.clearErrors();
      await metricsManager.fetchMetrics();
    } catch (error) {
      console.error('GPU monitor retry failed:', error);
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
      console.log('GPU diagnostics completed');
    } catch (error) {
      console.error('Failed to run GPU diagnostics:', error);
    }
  }, [metricsManager]);

  // Memoize computed values
  const gpuData = useMemo(() => transformGpuData(), [transformGpuData]);
  const errorInfo = useMemo(() => createErrorInfo(), [createErrorInfo]);
  const availabilityStatus = useMemo(
    () => createAvailabilityStatus(),
    [createAvailabilityStatus]
  );

  // Always render the enhanced GPU monitor with all state information
  return (
    <GpuMonitor
      gpus={gpuData}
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
