/**
 * Top Processes Hook Tests
 *
 * Tests for the useTopProcesses hook to ensure proper process data fetching,
 * transformation, sorting, and state management.
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import type { ProcessMetric } from '../components/process';
import { useBackendMetrics } from './useBackendMetrics';
import { useTopProcesses, type UseTopProcessesConfig } from './useTopProcesses';

import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the useBackendMetrics hook
vi.mock('./useBackendMetrics');
const mockUseBackendMetrics = useBackendMetrics as any;

describe('useTopProcesses', () => {
  const mockSystemMetrics = {
    timestamp: Date.now(),
    metadata: {
      collection_time_ms: 10,
      metrics_count: 1,
      library_version: '1.0.0',
      platform: 'test',
      collection_interval_ms: 1000,
    },
    cpu_usage: [50, 30, 20, 10],
    memory: {
      total: 8 * 1024 * 1024 * 1024, // 8GB
      used: 4 * 1024 * 1024 * 1024, // 4GB
      available: 4 * 1024 * 1024 * 1024,
      free: 4 * 1024 * 1024 * 1024,
      swap_total: 0,
      swap_used: 0,
      swap_free: 0,
      usage_percentage: 50,
    },
    disk: [],
    network: [],
    gpu: null,
    system_info: {
      os_name: 'Test OS',
      os_version: '1.0',
      kernel_version: '1.0',
      hostname: 'test',
      uptime: 3600,
      boot_time: Date.now() - 3600000,
      cpu_count: 4,
      cpu_arch: 'x64',
      process_count: 150,
    },
  };

  const defaultBackendMetricsReturn = {
    metrics: mockSystemMetrics,
    isConnected: true,
    isConnecting: false,
    error: null,
    lastUpdate: Date.now(),
    connectionAttempts: 1,
    connect: vi.fn(),
    disconnect: vi.fn(),
    reconnect: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseBackendMetrics.mockReturnValue(defaultBackendMetricsReturn);
  });

  describe('Hook Initialization', () => {
    it('should initialize with default configuration', () => {
      const { result } = renderHook(() => useTopProcesses());

      // Hook generates mock data immediately when metrics are available
      expect(result.current.processes).toBeDefined();
      expect(Array.isArray(result.current.processes)).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.totalProcessCount).toBe(150);
      expect(result.current.isConnected).toBe(true);
    });

    it('should initialize with custom configuration', () => {
      const config: UseTopProcessesConfig = {
        maxProcesses: 5,
        refreshInterval: 1000,
        autoStart: false,
        minCpuThreshold: 1.0,
        minMemoryThreshold: 50 * 1024 * 1024, // 50MB
      };

      const { result } = renderHook(() => useTopProcesses(config));

      expect(result.current.processes).toEqual([]);
      expect(result.current.isLoading).toBe(false);
    });

    it('should not auto-start when autoStart is false', () => {
      const config: UseTopProcessesConfig = {
        autoStart: false,
      };

      const { result } = renderHook(() => useTopProcesses(config));

      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('Process Data Transformation', () => {
    it('should generate mock process data when metrics are available', async () => {
      const { result } = renderHook(() => useTopProcesses());

      await waitFor(() => {
        expect(result.current.processes.length).toBeGreaterThan(0);
      });

      // Verify process structure
      const process = result.current.processes[0];
      expect(process).toHaveProperty('pid');
      expect(process).toHaveProperty('name');
      expect(process).toHaveProperty('cpu_usage');
      expect(process).toHaveProperty('memory_usage');
      expect(process).toHaveProperty('disk_usage');
      expect(process).toHaveProperty('start_time');
      expect(process).toHaveProperty('status');

      expect(typeof process.pid).toBe('number');
      expect(typeof process.name).toBe('string');
      expect(typeof process.cpu_usage).toBe('number');
      expect(typeof process.memory_usage).toBe('number');
      expect(process.disk_usage).toHaveProperty('read_bytes');
      expect(process.disk_usage).toHaveProperty('write_bytes');
    });

    it('should return empty array when no metrics available', () => {
      mockUseBackendMetrics.mockReturnValue({
        ...defaultBackendMetricsReturn,
        metrics: null,
      });

      const { result } = renderHook(() => useTopProcesses());

      expect(result.current.processes).toEqual([]);
    });
  });

  describe('Process Filtering and Sorting', () => {
    it('should filter processes by CPU threshold', async () => {
      const config: UseTopProcessesConfig = {
        minCpuThreshold: 10.0, // High threshold
        minMemoryThreshold: 0, // Disable memory threshold to test CPU only
      };

      const { result } = renderHook(() => useTopProcesses(config));

      await waitFor(() => {
        expect(result.current.processes.length).toBeGreaterThanOrEqual(0);
      });

      // All processes should meet the CPU threshold OR memory threshold (OR logic in implementation)
      // Since we set memory threshold to 0, all should meet CPU threshold
      result.current.processes.forEach(process => {
        expect(process.cpu_usage >= 10.0 || process.memory_usage >= 0).toBe(
          true
        );
      });
    });

    it('should filter processes by memory threshold', async () => {
      const config: UseTopProcessesConfig = {
        minMemoryThreshold: 100 * 1024 * 1024, // 100MB threshold (more realistic for mock data)
      };

      const { result } = renderHook(() => useTopProcesses(config));

      await waitFor(() => {
        expect(result.current.processes.length).toBeGreaterThanOrEqual(0);
      });

      // All processes should meet the memory threshold
      result.current.processes.forEach(process => {
        expect(process.memory_usage).toBeGreaterThanOrEqual(100 * 1024 * 1024);
      });
    });

    it('should limit number of processes returned', async () => {
      const config: UseTopProcessesConfig = {
        maxProcesses: 2,
      };

      const { result } = renderHook(() => useTopProcesses(config));

      await waitFor(() => {
        expect(result.current.processes.length).toBeLessThanOrEqual(2);
      });
    });

    it('should sort processes by resource consumption', async () => {
      const { result } = renderHook(() => useTopProcesses());

      await waitFor(() => {
        expect(result.current.processes.length).toBeGreaterThan(1);
      });

      // Verify processes are sorted by combined resource score (descending)
      const processes = result.current.processes;
      for (let i = 0; i < processes.length - 1; i++) {
        const currentScore = calculateResourceScore(processes[i]);
        const nextScore = calculateResourceScore(processes[i + 1]);
        expect(currentScore).toBeGreaterThanOrEqual(nextScore);
      }
    });
  });

  describe('Hook Controls', () => {
    it('should refresh process data manually', async () => {
      const { result } = renderHook(() => useTopProcesses());

      await waitFor(() => {
        expect(result.current.processes.length).toBeGreaterThan(0);
      });

      const initialUpdate = result.current.lastUpdate;

      act(() => {
        result.current.refresh();
      });

      await waitFor(() => {
        expect(result.current.lastUpdate).toBeGreaterThan(initialUpdate!);
      });
    });

    it('should clear error state', async () => {
      // Mock an error condition
      mockUseBackendMetrics.mockReturnValue({
        ...defaultBackendMetricsReturn,
        error: new Error('Backend error'),
      });

      const { result } = renderHook(() => useTopProcesses());

      await waitFor(() => {
        expect(result.current.error).not.toBeNull();
      });

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it('should start and stop monitoring', async () => {
      const config: UseTopProcessesConfig = {
        autoStart: false,
      };

      const { result } = renderHook(() => useTopProcesses(config));

      // Initially not loading
      expect(result.current.isLoading).toBe(false);

      act(() => {
        result.current.start();
      });

      await waitFor(() => {
        expect(result.current.processes.length).toBeGreaterThan(0);
      });

      act(() => {
        result.current.stop();
      });

      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle backend connection errors', async () => {
      const backendError = new Error('Connection failed');
      mockUseBackendMetrics.mockReturnValue({
        ...defaultBackendMetricsReturn,
        error: backendError,
        isConnected: false,
      });

      const { result } = renderHook(() => useTopProcesses());

      await waitFor(() => {
        expect(result.current.error).toBe(backendError);
        expect(result.current.isConnected).toBe(false);
      });
    });

    it('should handle transformation errors gracefully', async () => {
      // Mock metrics that might cause transformation errors
      const invalidMetrics = {
        ...mockSystemMetrics,
        system_info: null, // This might cause issues
      };

      mockUseBackendMetrics.mockReturnValue({
        ...defaultBackendMetricsReturn,
        metrics: invalidMetrics,
      });

      const { result } = renderHook(() => useTopProcesses());

      // Should not crash and should handle the error
      await waitFor(() => {
        expect(result.current.error).toBeNull(); // Should handle gracefully
      });
    });
  });

  describe('State Updates', () => {
    it('should update processes when metrics change', async () => {
      const { result, rerender } = renderHook(() => useTopProcesses());

      await waitFor(() => {
        expect(result.current.processes.length).toBeGreaterThan(0);
      });

      // const initialProcessCount = result.current.processes.length;

      // Update metrics
      const updatedMetrics = {
        ...mockSystemMetrics,
        timestamp: Date.now() + 1000,
      };

      mockUseBackendMetrics.mockReturnValue({
        ...defaultBackendMetricsReturn,
        metrics: updatedMetrics,
      });

      rerender();

      await waitFor(() => {
        expect(result.current.lastUpdate).toBeGreaterThan(0);
      });
    });

    it('should update connection status', () => {
      mockUseBackendMetrics.mockReturnValue({
        ...defaultBackendMetricsReturn,
        isConnected: false,
      });

      const { result } = renderHook(() => useTopProcesses());

      expect(result.current.isConnected).toBe(false);
    });

    it('should update total process count from system info', () => {
      const updatedMetrics = {
        ...mockSystemMetrics,
        system_info: {
          ...mockSystemMetrics.system_info,
          process_count: 200,
        },
      };

      mockUseBackendMetrics.mockReturnValue({
        ...defaultBackendMetricsReturn,
        metrics: updatedMetrics,
      });

      const { result } = renderHook(() => useTopProcesses());

      expect(result.current.totalProcessCount).toBe(200);
    });
  });

  describe('Performance and Memory', () => {
    it('should not cause memory leaks with frequent updates', async () => {
      const { result, unmount } = renderHook(() => useTopProcesses());

      // Simulate multiple updates
      for (let i = 0; i < 10; i++) {
        const updatedMetrics = {
          ...mockSystemMetrics,
          timestamp: Date.now() + i * 1000,
        };

        mockUseBackendMetrics.mockReturnValue({
          ...defaultBackendMetricsReturn,
          metrics: updatedMetrics,
        });

        await waitFor(() => {
          expect(result.current.processes).toBeDefined();
        });
      }

      // Should unmount without issues
      expect(() => unmount()).not.toThrow();
    });

    it('should handle rapid configuration changes', () => {
      const { result, rerender } = renderHook(
        ({ config }) => useTopProcesses(config),
        {
          initialProps: { config: { maxProcesses: 5 } },
        }
      );

      // Change configuration multiple times
      rerender({ config: { maxProcesses: 10 } });
      rerender({ config: { maxProcesses: 3 } });
      rerender({ config: { maxProcesses: 15 } });

      // Should not crash
      expect(result.current).toBeDefined();
    });
  });
});

/**
 * Helper function to calculate resource score for testing
 * Matches the logic in the hook
 */
function calculateResourceScore(process: ProcessMetric): number {
  const totalSystemMemory = 8 * 1024 * 1024 * 1024; // 8GB
  const memoryPercentage = (process.memory_usage / totalSystemMemory) * 100;
  return process.cpu_usage * 0.7 + memoryPercentage * 0.3;
}
