/**
 * GPU Data Transformation Tests
 *
 * Tests for GPU data transformation utilities to ensure proper handling
 * of null/zero temperature and other optional metric values.
 */

import type { SystemMetrics } from '../wasm-bridge';
import {
  createGpuDisplayConfig,
  getGpuDataSummary,
  transformBackendGpuData,
  transformWasmGpuData,
  validateGpuData,
} from './gpuDataTransform';

describe('GPU Data Transformation', () => {
  const mockSystemMetricsWithGpu: SystemMetrics = {
    timestamp: Date.now(),
    metadata: {
      collection_time_ms: 10,
      metrics_count: 1,
      library_version: '1.0.0',
      platform: 'test',
      collection_interval_ms: 1000,
    },
    cpu_usage: [50],
    memory: {
      total: 8000000000,
      used: 4000000000,
      available: 4000000000,
      free: 4000000000,
      swap_total: 0,
      swap_used: 0,
      swap_free: 0,
      usage_percentage: 50,
    },
    disk: [],
    network: [],
    gpu: {
      name: 'Test GPU',
      memory_used: 2000000000,
      memory_total: 8000000000,
      utilization: 75,
      temperature: 65,
      power_usage: 150,
      clock_speed: 1500,
    },
    system_info: {
      os_name: 'Test OS',
      os_version: '1.0',
      kernel_version: '1.0',
      hostname: 'test',
      uptime: 3600,
      boot_time: Date.now() - 3600000,
      cpu_count: 4,
      cpu_arch: 'x64',
      process_count: 100,
    },
  };

  const mockSystemMetricsWithNullTemperature: SystemMetrics = {
    ...mockSystemMetricsWithGpu,
    gpu: {
      ...mockSystemMetricsWithGpu.gpu!,
      temperature: null,
      power_usage: null,
      clock_speed: null,
    },
  };

  const mockSystemMetricsWithZeroTemperature: SystemMetrics = {
    ...mockSystemMetricsWithGpu,
    gpu: {
      ...mockSystemMetricsWithGpu.gpu!,
      temperature: 0,
      power_usage: 0,
      clock_speed: 0,
    },
  };

  describe('transformWasmGpuData', () => {
    it('should transform valid GPU data correctly', () => {
      const result = transformWasmGpuData(mockSystemMetricsWithGpu);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Test GPU',
        utilization: 75,
        memoryUsed: 2000000000,
        memoryTotal: 8000000000,
        temperature: 65,
        powerUsage: 150,
        clockSpeed: 1500,
        memoryClockSpeed: null,
        vendor: 'Unknown',
      });
    });

    it('should handle null temperature values', () => {
      const result = transformWasmGpuData(mockSystemMetricsWithNullTemperature);

      expect(result).toHaveLength(1);
      expect(result[0].temperature).toBeNull();
      expect(result[0].powerUsage).toBeNull();
      expect(result[0].clockSpeed).toBeNull();
    });

    it('should handle zero temperature values', () => {
      const result = transformWasmGpuData(mockSystemMetricsWithZeroTemperature);

      expect(result).toHaveLength(1);
      expect(result[0].temperature).toBeNull();
      expect(result[0].powerUsage).toBeNull();
      expect(result[0].clockSpeed).toBeNull();
    });

    it('should return empty array when no GPU data', () => {
      const noGpuMetrics = { ...mockSystemMetricsWithGpu, gpu: undefined };
      const result = transformWasmGpuData(noGpuMetrics);

      expect(result).toHaveLength(0);
    });

    it('should respect display configuration', () => {
      const displayConfig = {
        showTemperature: false,
        showPowerUsage: true,
        showClockSpeed: true,
      };

      const result = transformWasmGpuData(
        mockSystemMetricsWithGpu,
        displayConfig
      );

      expect(result[0].temperature).toBeNull();
      expect(result[0].powerUsage).toBe(150);
      expect(result[0].clockSpeed).toBe(1500);
    });

    it('should handle partial display configuration', () => {
      const displayConfig = {
        showTemperature: true,
        showPowerUsage: false,
      };

      const result = transformWasmGpuData(
        mockSystemMetricsWithGpu,
        displayConfig
      );

      expect(result[0].temperature).toBe(65);
      expect(result[0].powerUsage).toBeNull();
      expect(result[0].clockSpeed).toBe(1500); // Default to showing
    });

    it('should handle GPU data with missing optional fields', () => {
      const gpuWithMissingFields = {
        ...mockSystemMetricsWithGpu,
        gpu: {
          name: 'Minimal GPU',
          memory_used: 1000000000,
          memory_total: 4000000000,
          utilization: 50,
          temperature: null,
          power_usage: undefined,
          clock_speed: undefined,
        },
      };

      const result = transformWasmGpuData(gpuWithMissingFields);

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Minimal GPU');
      expect(result[0].temperature).toBeNull();
      expect(result[0].powerUsage).toBeNull();
      expect(result[0].clockSpeed).toBeNull();
    });
  });

  describe('transformBackendGpuData', () => {
    it('should transform backend GPU data correctly', () => {
      const result = transformBackendGpuData(mockSystemMetricsWithGpu);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Test GPU',
        utilization: 75,
        memoryUsed: 2000000000,
        memoryTotal: 8000000000,
        temperature: 65,
        powerUsage: 150,
        clockSpeed: 1500,
        memoryClockSpeed: null,
        vendor: 'Unknown',
      });
    });

    it('should handle null values in backend data', () => {
      const result = transformBackendGpuData(
        mockSystemMetricsWithNullTemperature
      );

      expect(result[0].temperature).toBeNull();
      expect(result[0].powerUsage).toBeNull();
      expect(result[0].clockSpeed).toBeNull();
    });
  });

  describe('createGpuDisplayConfig', () => {
    it('should create default configuration', () => {
      const config = createGpuDisplayConfig();

      expect(config).toEqual({
        showTemperature: true,
        showPowerUsage: true,
        showClockSpeed: true,
        showMemoryClockSpeed: true,
      });
    });

    it('should merge partial configuration with defaults', () => {
      const config = createGpuDisplayConfig({
        showTemperature: false,
        showPowerUsage: false,
      });

      expect(config).toEqual({
        showTemperature: false,
        showPowerUsage: false,
        showClockSpeed: true,
        showMemoryClockSpeed: true,
      });
    });
  });

  describe('validateGpuData', () => {
    it('should validate correct GPU data', () => {
      const gpuData = transformWasmGpuData(mockSystemMetricsWithGpu);
      const validation = validateGpuData(gpuData);

      expect(validation.isValid).toBe(true);
      expect(validation.issues).toHaveLength(0);
    });

    it('should detect invalid utilization values', () => {
      const gpuData = transformWasmGpuData(mockSystemMetricsWithGpu);
      gpuData[0].utilization = 150; // Invalid value > 100

      const validation = validateGpuData(gpuData);

      expect(validation.isValid).toBe(false);
      expect(validation.issues).toContain(
        'GPU 0: Invalid utilization value (150)'
      );
    });

    it('should detect missing GPU name', () => {
      const gpuData = transformWasmGpuData(mockSystemMetricsWithGpu);
      gpuData[0].name = '';

      const validation = validateGpuData(gpuData);

      expect(validation.isValid).toBe(false);
      expect(validation.issues).toContain('GPU 0: Missing or empty name');
    });

    it('should handle empty GPU data array', () => {
      const validation = validateGpuData([]);

      expect(validation.isValid).toBe(true);
      expect(validation.warnings).toContain('No GPU data available');
    });
  });

  describe('getGpuDataSummary', () => {
    it('should create summary for valid GPU data', () => {
      const gpuData = transformWasmGpuData(mockSystemMetricsWithGpu);
      const summary = getGpuDataSummary(gpuData);

      expect(summary).toEqual({
        count: 1,
        hasTemperature: true,
        hasPowerUsage: true,
        hasClockSpeed: true,
        totalMemory: 8000000000,
        totalMemoryUsed: 2000000000,
        averageUtilization: 75,
      });
    });

    it('should handle GPU data without optional metrics', () => {
      const gpuData = transformWasmGpuData(
        mockSystemMetricsWithNullTemperature
      );
      const summary = getGpuDataSummary(gpuData);

      expect(summary.hasTemperature).toBe(false);
      expect(summary.hasPowerUsage).toBe(false);
      expect(summary.hasClockSpeed).toBe(false);
    });

    it('should handle empty GPU data array', () => {
      const summary = getGpuDataSummary([]);

      expect(summary).toEqual({
        count: 0,
        hasTemperature: false,
        hasPowerUsage: false,
        hasClockSpeed: false,
        totalMemory: 0,
        totalMemoryUsed: 0,
        averageUtilization: 0,
      });
    });
  });
});
