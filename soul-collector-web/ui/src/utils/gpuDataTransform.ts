/**
 * GPU Data Transformation Utilities
 *
 * Utilities for transforming GPU data from different sources (WASM, backend)
 * to the enhanced GPU monitor format with proper null/zero value handling.
 */

import type {
  EnhancedGpuData,
  GpuDisplayConfig,
} from '../components/metrics/gpu-monitor';
import type { SystemMetrics } from '../wasm-bridge';

/**
 * Transform WASM GPU data to enhanced format
 *
 * @param systemMetrics - System metrics from WASM
 * @param displayConfig - Display configuration for optional metrics
 * @returns Array of enhanced GPU data
 */
export const transformWasmGpuData = (
  systemMetrics: SystemMetrics | null,
  displayConfig?: Partial<GpuDisplayConfig>
): EnhancedGpuData[] => {
  if (!systemMetrics?.gpu) {
    return [];
  }

  const gpu = systemMetrics.gpu;

  return [
    {
      name: gpu.name,
      utilization: gpu.utilization,
      memoryUsed: gpu.memory_used,
      memoryTotal: gpu.memory_total,
      // Apply conditional logic for optional metrics
      temperature: shouldIncludeMetric(
        gpu.temperature,
        displayConfig?.showTemperature
      )
        ? gpu.temperature
        : null,
      powerUsage: shouldIncludeMetric(
        gpu.power_usage,
        displayConfig?.showPowerUsage
      )
        ? gpu.power_usage
        : null,
      clockSpeed: shouldIncludeMetric(
        gpu.clock_speed,
        displayConfig?.showClockSpeed
      )
        ? gpu.clock_speed
        : null,
      memoryClockSpeed: null, // Not available in WASM data
      vendor: 'Unknown', // Not available in WASM data
    },
  ];
};

/**
 * Transform backend GPU data to enhanced format
 *
 * @param systemMetrics - System metrics from backend
 * @param displayConfig - Display configuration for optional metrics
 * @returns Array of enhanced GPU data
 */
export const transformBackendGpuData = (
  systemMetrics: SystemMetrics | null,
  displayConfig?: Partial<GpuDisplayConfig>
): EnhancedGpuData[] => {
  if (!systemMetrics?.gpu) {
    return [];
  }

  const gpu = systemMetrics.gpu;

  return [
    {
      name: gpu.name,
      utilization: gpu.utilization,
      memoryUsed: gpu.memory_used,
      memoryTotal: gpu.memory_total,
      // Apply conditional logic for optional metrics
      temperature: shouldIncludeMetric(
        gpu.temperature,
        displayConfig?.showTemperature
      )
        ? gpu.temperature
        : null,
      powerUsage: shouldIncludeMetric(
        gpu.power_usage,
        displayConfig?.showPowerUsage
      )
        ? gpu.power_usage
        : null,
      clockSpeed: shouldIncludeMetric(
        gpu.clock_speed,
        displayConfig?.showClockSpeed
      )
        ? gpu.clock_speed
        : null,
      memoryClockSpeed: null, // Not available in current backend data
      vendor: 'Unknown', // Not available in current backend data
    },
  ];
};

/**
 * Check if a metric should be included based on value and configuration
 *
 * @param value - The metric value (can be undefined, null, or number)
 * @param showConfig - Whether to show this metric type (default: true)
 * @returns Whether the metric should be included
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
 * Create display configuration with defaults
 *
 * @param config - Partial display configuration
 * @returns Complete display configuration
 */
export const createGpuDisplayConfig = (
  config: Partial<GpuDisplayConfig> = {}
): GpuDisplayConfig => {
  return {
    showTemperature: config.showTemperature ?? true,
    showPowerUsage: config.showPowerUsage ?? true,
    showClockSpeed: config.showClockSpeed ?? true,
    showMemoryClockSpeed: config.showMemoryClockSpeed ?? true,
  };
};

/**
 * Validate GPU data for common issues
 *
 * @param gpuData - GPU data to validate
 * @returns Validation result with issues found
 */
export const validateGpuData = (
  gpuData: EnhancedGpuData[]
): {
  isValid: boolean;
  issues: string[];
  warnings: string[];
} => {
  const issues: string[] = [];
  const warnings: string[] = [];

  if (gpuData.length === 0) {
    warnings.push('No GPU data available');
    return { isValid: true, issues, warnings };
  }

  gpuData.forEach((gpu, index) => {
    // Check required fields
    if (!gpu.name || gpu.name.trim() === '') {
      issues.push(`GPU ${index}: Missing or empty name`);
    }

    if (gpu.utilization < 0 || gpu.utilization > 100) {
      issues.push(
        `GPU ${index}: Invalid utilization value (${gpu.utilization})`
      );
    }

    if (gpu.memoryUsed < 0) {
      issues.push(
        `GPU ${index}: Invalid memory used value (${gpu.memoryUsed})`
      );
    }

    if (gpu.memoryTotal <= 0) {
      issues.push(
        `GPU ${index}: Invalid memory total value (${gpu.memoryTotal})`
      );
    }

    if (gpu.memoryUsed > gpu.memoryTotal) {
      warnings.push(`GPU ${index}: Memory used exceeds total memory`);
    }

    // Check optional fields for reasonable values
    if (gpu.temperature !== null && gpu.temperature !== undefined) {
      if (gpu.temperature < 0 || gpu.temperature > 150) {
        warnings.push(
          `GPU ${index}: Unusual temperature value (${gpu.temperature}°C)`
        );
      }
    }

    if (gpu.powerUsage !== null && gpu.powerUsage !== undefined) {
      if (gpu.powerUsage < 0 || gpu.powerUsage > 1000) {
        warnings.push(
          `GPU ${index}: Unusual power usage value (${gpu.powerUsage}W)`
        );
      }
    }

    if (gpu.clockSpeed !== null && gpu.clockSpeed !== undefined) {
      if (gpu.clockSpeed < 0 || gpu.clockSpeed > 5000) {
        warnings.push(
          `GPU ${index}: Unusual clock speed value (${gpu.clockSpeed}MHz)`
        );
      }
    }
  });

  return {
    isValid: issues.length === 0,
    issues,
    warnings,
  };
};

/**
 * Get GPU data summary for debugging
 *
 * @param gpuData - GPU data to summarize
 * @returns Summary object
 */
export const getGpuDataSummary = (
  gpuData: EnhancedGpuData[]
): {
  count: number;
  hasTemperature: boolean;
  hasPowerUsage: boolean;
  hasClockSpeed: boolean;
  totalMemory: number;
  totalMemoryUsed: number;
  averageUtilization: number;
} => {
  if (gpuData.length === 0) {
    return {
      count: 0,
      hasTemperature: false,
      hasPowerUsage: false,
      hasClockSpeed: false,
      totalMemory: 0,
      totalMemoryUsed: 0,
      averageUtilization: 0,
    };
  }

  const hasTemperature = gpuData.some(
    gpu =>
      gpu.temperature !== null &&
      gpu.temperature !== undefined &&
      gpu.temperature > 0
  );

  const hasPowerUsage = gpuData.some(
    gpu =>
      gpu.powerUsage !== null &&
      gpu.powerUsage !== undefined &&
      gpu.powerUsage > 0
  );

  const hasClockSpeed = gpuData.some(
    gpu =>
      gpu.clockSpeed !== null &&
      gpu.clockSpeed !== undefined &&
      gpu.clockSpeed > 0
  );

  const totalMemory = gpuData.reduce((sum, gpu) => sum + gpu.memoryTotal, 0);
  const totalMemoryUsed = gpuData.reduce((sum, gpu) => sum + gpu.memoryUsed, 0);
  const averageUtilization =
    gpuData.reduce((sum, gpu) => sum + gpu.utilization, 0) / gpuData.length;

  return {
    count: gpuData.length,
    hasTemperature,
    hasPowerUsage,
    hasClockSpeed,
    totalMemory,
    totalMemoryUsed,
    averageUtilization,
  };
};
