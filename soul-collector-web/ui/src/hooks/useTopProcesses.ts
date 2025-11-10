/**
 * Top Processes Hook
 *
 * React hook for managing top resource-consuming processes from the backend server.
 * Provides process data fetching, transformation, and state management.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ProcessMetric } from '../components/process';
import { useBackendMetrics } from './useBackendMetrics';

/**
 * Top processes hook configuration
 */
export interface UseTopProcessesConfig {
  /** Maximum number of processes to return (default: 10) */
  maxProcesses?: number;
  /** Refresh interval in milliseconds (default: 2000) */
  refreshInterval?: number;
  /** Whether to auto-start fetching on mount (default: true) */
  autoStart?: boolean;
  /** Minimum CPU usage threshold to include process (default: 0.1) */
  minCpuThreshold?: number;
  /** Minimum memory usage threshold in bytes to include process (default: 10MB) */
  minMemoryThreshold?: number;
}

/**
 * Top processes hook state
 */
export interface UseTopProcessesState {
  /** Array of top processes sorted by resource consumption */
  processes: ProcessMetric[];
  /** Whether currently loading process data */
  isLoading: boolean;
  /** Current error if any */
  error: Error | null;
  /** Last successful update timestamp */
  lastUpdate: number | null;
  /** Total number of processes available */
  totalProcessCount: number;
  /** Whether the backend connection is active */
  isConnected: boolean;
}

/**
 * Top processes hook controls
 */
export interface UseTopProcessesControls {
  /** Manually refresh process data */
  refresh: () => void;
  /** Clear error state */
  clearError: () => void;
  /** Start auto-refresh */
  start: () => void;
  /** Stop auto-refresh */
  stop: () => void;
}

/**
 * Top processes hook return interface
 */
export interface UseTopProcessesReturn
  extends UseTopProcessesState,
    UseTopProcessesControls {}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<UseTopProcessesConfig> = {
  maxProcesses: 10,
  refreshInterval: 2000,
  autoStart: true,
  minCpuThreshold: 0.1,
  minMemoryThreshold: 10 * 1024 * 1024, // 10MB
};

/**
 * Hook for managing top processes data from backend
 *
 * Connects to the backend metrics system and extracts process information.
 * Since the current SystemMetrics interface doesn't include process data,
 * this hook will need to be updated when the backend is enhanced to include
 * process metrics (as specified in task 10.1).
 *
 * @param config - Configuration options
 * @returns Top processes state and control functions
 */
export const useTopProcesses = (
  config: UseTopProcessesConfig = {}
): UseTopProcessesReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  // State
  const [processes, setProcesses] = useState<ProcessMetric[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(fullConfig.autoStart);

  // Backend metrics connection
  const {
    metrics,
    isConnected,
    error: backendError,
  } = useBackendMetrics({
    autoConnect: true,
  });

  /**
   * Transform backend metrics to process data
   *
   * NOTE: This is a placeholder implementation since the current SystemMetrics
   * interface doesn't include process data. This will be updated when task 10.1
   * is implemented to add process data to the backend API.
   */
  const transformMetricsToProcesses = useCallback(
    (systemMetrics: any): ProcessMetric[] => {
      // TODO: Update this when backend includes process data (task 10.1)
      // For now, return mock data to demonstrate the component structure

      if (!systemMetrics) return [];

      // Mock process data based on system metrics
      // This will be replaced with real process data from the backend
      const mockProcesses: ProcessMetric[] = [
        {
          pid: 1234,
          name: 'soul-web-server',
          cpu_usage: Math.random() * 15 + 5, // 5-20% CPU
          memory_usage: Math.random() * 500 * 1024 * 1024 + 100 * 1024 * 1024, // 100-600MB
          disk_usage: {
            read_bytes: Math.floor(Math.random() * 1000000),
            write_bytes: Math.floor(Math.random() * 500000),
          },
          start_time: Date.now() - Math.random() * 86400000, // Started within last day
          status: 'Running' as const,
        },
        {
          pid: 5678,
          name: 'system-monitor',
          cpu_usage: Math.random() * 10 + 2, // 2-12% CPU
          memory_usage: Math.random() * 200 * 1024 * 1024 + 50 * 1024 * 1024, // 50-250MB
          disk_usage: {
            read_bytes: Math.floor(Math.random() * 2000000),
            write_bytes: Math.floor(Math.random() * 100000),
          },
          start_time: Date.now() - Math.random() * 3600000, // Started within last hour
          status: 'Running' as const,
        },
        {
          pid: 9012,
          name: 'background-task',
          cpu_usage: Math.random() * 5 + 1, // 1-6% CPU
          memory_usage: Math.random() * 100 * 1024 * 1024 + 20 * 1024 * 1024, // 20-120MB
          disk_usage: {
            read_bytes: Math.floor(Math.random() * 500000),
            write_bytes: Math.floor(Math.random() * 1500000),
          },
          start_time: Date.now() - Math.random() * 7200000, // Started within last 2 hours
          status: 'Sleeping' as const,
        },
      ];

      return mockProcesses;
    },
    []
  );

  /**
   * Calculate combined resource score for sorting
   * CPU usage (70%) + Memory usage percentage (30%)
   */
  const calculateResourceScore = useCallback(
    (process: ProcessMetric, totalSystemMemory: number): number => {
      const memoryPercentage =
        totalSystemMemory > 0
          ? (process.memory_usage / totalSystemMemory) * 100
          : 0;

      // Weighted score: CPU usage (70%) + Memory usage (30%)
      return process.cpu_usage * 0.7 + memoryPercentage * 0.3;
    },
    []
  );

  /**
   * Filter and sort processes by resource consumption
   */
  const processFilteredAndSorted = useMemo(() => {
    if (!metrics) return [];

    const rawProcesses = transformMetricsToProcesses(metrics);

    // Filter processes by thresholds
    const filteredProcesses = rawProcesses.filter(
      process =>
        process.cpu_usage >= fullConfig.minCpuThreshold ||
        process.memory_usage >= fullConfig.minMemoryThreshold
    );

    // Estimate total system memory from metrics
    const totalSystemMemory = metrics.memory?.total || 8 * 1024 * 1024 * 1024; // Default 8GB

    // Calculate scores and sort
    const processesWithScores = filteredProcesses.map(process => ({
      process,
      score: calculateResourceScore(process, totalSystemMemory),
    }));

    // Sort by score in descending order
    processesWithScores.sort((a, b) => b.score - a.score);

    // Return top processes
    return processesWithScores
      .slice(0, fullConfig.maxProcesses)
      .map(item => item.process);
  }, [
    metrics,
    fullConfig.minCpuThreshold,
    fullConfig.minMemoryThreshold,
    fullConfig.maxProcesses,
    transformMetricsToProcesses,
    calculateResourceScore,
  ]);

  /**
   * Update processes when metrics change
   */
  useEffect(() => {
    if (isActive && metrics) {
      setIsLoading(true);
      setError(null);

      try {
        const newProcesses = processFilteredAndSorted;
        setProcesses(newProcesses);
        setLastUpdate(Date.now());
      } catch (err) {
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    }
  }, [isActive, metrics, processFilteredAndSorted]);

  /**
   * Handle backend errors
   */
  useEffect(() => {
    if (backendError) {
      setError(backendError);
      setIsLoading(false);
    }
  }, [backendError]);

  /**
   * Manually refresh process data
   */
  const refresh = useCallback(() => {
    if (metrics) {
      setIsLoading(true);
      setError(null);

      try {
        const newProcesses = processFilteredAndSorted;
        setProcesses(newProcesses);
        setLastUpdate(Date.now());
      } catch (err) {
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    }
  }, [metrics, processFilteredAndSorted]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Start auto-refresh
   */
  const start = useCallback(() => {
    setIsActive(true);
  }, []);

  /**
   * Stop auto-refresh
   */
  const stop = useCallback(() => {
    setIsActive(false);
    setIsLoading(false);
  }, []);

  // Calculate total process count from system info
  const totalProcessCount = metrics?.system_info?.process_count || 0;

  return {
    // State
    processes,
    isLoading: isLoading && isActive,
    error,
    lastUpdate,
    totalProcessCount,
    isConnected,

    // Controls
    refresh,
    clearError,
    start,
    stop,
  };
};
