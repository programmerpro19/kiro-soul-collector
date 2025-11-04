/**
 * Metrics Cache Context
 *
 * Provides data caching and history management for system metrics.
 * Handles offline storage, data retention, and historical analysis.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { SystemMetrics } from '../../../wasm-bridge/dist';
import { useMetricsContext } from './MetricsContext';

/**
 * Cached metrics entry
 */
export interface CachedMetricsEntry {
  id: string;
  timestamp: number;
  data: SystemMetrics;
  source: 'live' | 'cached' | 'offline';
}

/**
 * Metrics history aggregation
 */
export interface MetricsAggregation {
  timeRange: { start: number; end: number };
  averages: {
    cpuUsage: number;
    memoryUsage: number;
    diskUsage: number;
    networkTraffic: number;
  };
  peaks: {
    maxCpuUsage: number;
    maxMemoryUsage: number;
    maxDiskUsage: number;
    maxNetworkTraffic: number;
  };
  sampleCount: number;
}

/**
 * Cache statistics
 */
export interface CacheStats {
  totalEntries: number;
  cacheSize: number; // in bytes
  oldestEntry: number | null;
  newestEntry: number | null;
  hitRate: number;
  missRate: number;
}

/**
 * Metrics cache context state
 */
export interface MetricsCacheState {
  // Cache data
  history: CachedMetricsEntry[];
  currentData: SystemMetrics | null;

  // Cache operations
  addEntry: (
    data: SystemMetrics,
    source?: 'live' | 'cached' | 'offline'
  ) => void;
  getEntry: (id: string) => CachedMetricsEntry | null;
  getEntriesInRange: (start: number, end: number) => CachedMetricsEntry[];
  clearHistory: () => void;

  // Data analysis
  getAggregation: (timeRange: {
    start: number;
    end: number;
  }) => MetricsAggregation | null;
  getTrends: (
    metric: 'cpu' | 'memory' | 'disk' | 'network',
    duration: number
  ) => number[];

  // Cache management
  cacheStats: CacheStats;
  compactCache: () => void;
  exportCache: () => string;
  importCache: (data: string) => boolean;

  // Offline support
  isOfflineMode: boolean;
  offlineEntries: CachedMetricsEntry[];
  syncOfflineData: () => Promise<void>;
}

/**
 * Cache storage key
 */
const CACHE_STORAGE_KEY = 'soul-collector-metrics-cache';

/**
 * Generate unique ID for cache entries
 */
const generateEntryId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Create metrics cache context
 */
const MetricsCacheContext = createContext<MetricsCacheState | null>(null);

/**
 * Metrics Cache Provider Props
 */
export interface MetricsCacheProviderProps {
  children: React.ReactNode;
}

/**
 * Metrics Cache Provider Component
 *
 * Provides caching and history management for metrics data.
 * Handles offline storage, data retention, and performance optimization.
 */
export const MetricsCacheProvider: React.FC<MetricsCacheProviderProps> = ({
  children,
}) => {
  const { cacheConfig, isOnline } = useMetricsContext();

  // Cache state
  const [history, setHistory] = useState<CachedMetricsEntry[]>([]);
  const [currentData, setCurrentData] = useState<SystemMetrics | null>(null);
  const [offlineEntries, setOfflineEntries] = useState<CachedMetricsEntry[]>(
    []
  );
  const [cacheStats, setCacheStats] = useState<CacheStats>({
    totalEntries: 0,
    cacheSize: 0,
    oldestEntry: null,
    newestEntry: null,
    hitRate: 0,
    missRate: 0,
  });

  // Performance tracking
  const cacheHits = useRef(0);
  const cacheMisses = useRef(0);

  /**
   * Load cache from localStorage on mount
   */
  useEffect(() => {
    if (cacheConfig.persistCache) {
      try {
        const saved = localStorage.getItem(CACHE_STORAGE_KEY);
        if (saved) {
          const cachedData = JSON.parse(saved) as CachedMetricsEntry[];

          // Filter out expired entries
          const now = Date.now();
          const validEntries = cachedData.filter(
            entry => now - entry.timestamp < cacheConfig.cacheRetentionTime
          );

          setHistory(validEntries);
          console.log(`Loaded ${validEntries.length} cached metrics entries`);
        }
      } catch (error) {
        console.warn('Failed to load metrics cache from localStorage:', error);
      }
    }
  }, [cacheConfig.persistCache, cacheConfig.cacheRetentionTime]);

  /**
   * Persist cache to localStorage when history changes
   */
  useEffect(() => {
    if (cacheConfig.persistCache && history.length > 0) {
      try {
        localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(history));
      } catch (error) {
        console.warn('Failed to persist metrics cache to localStorage:', error);
      }
    }
  }, [history, cacheConfig.persistCache]);

  /**
   * Update cache statistics
   */
  useEffect(() => {
    const totalEntries = history.length + offlineEntries.length;
    const cacheSize =
      JSON.stringify(history).length + JSON.stringify(offlineEntries).length;
    const timestamps = history.map(entry => entry.timestamp);
    const oldestEntry = timestamps.length > 0 ? Math.min(...timestamps) : null;
    const newestEntry = timestamps.length > 0 ? Math.max(...timestamps) : null;
    const totalRequests = cacheHits.current + cacheMisses.current;
    const hitRate =
      totalRequests > 0 ? (cacheHits.current / totalRequests) * 100 : 0;
    const missRate =
      totalRequests > 0 ? (cacheMisses.current / totalRequests) * 100 : 0;

    setCacheStats({
      totalEntries,
      cacheSize,
      oldestEntry,
      newestEntry,
      hitRate: Math.round(hitRate * 100) / 100,
      missRate: Math.round(missRate * 100) / 100,
    });
  }, [history, offlineEntries]);

  /**
   * Add new metrics entry to cache
   */
  const addEntry = useCallback(
    (data: SystemMetrics, source: 'live' | 'cached' | 'offline' = 'live') => {
      const entry: CachedMetricsEntry = {
        id: generateEntryId(),
        timestamp: data.timestamp,
        data,
        source,
      };

      if (isOnline || source === 'live') {
        setHistory(prev => {
          const newHistory = [entry, ...prev];

          // Limit history size
          const trimmed = newHistory.slice(0, cacheConfig.maxHistorySize);

          // Remove expired entries
          const now = Date.now();
          const filtered = trimmed.filter(
            e => now - e.timestamp < cacheConfig.cacheRetentionTime
          );

          return filtered;
        });

        setCurrentData(data);
      } else {
        // Store offline for later sync
        setOfflineEntries(prev => [entry, ...prev]);
      }
    },
    [isOnline, cacheConfig.maxHistorySize, cacheConfig.cacheRetentionTime]
  );

  /**
   * Get specific cache entry by ID
   */
  const getEntry = useCallback(
    (id: string): CachedMetricsEntry | null => {
      const entry =
        history.find(e => e.id === id) || offlineEntries.find(e => e.id === id);

      if (entry) {
        cacheHits.current++;
        return entry;
      } else {
        cacheMisses.current++;
        return null;
      }
    },
    [history, offlineEntries]
  );

  /**
   * Get entries within time range
   */
  const getEntriesInRange = useCallback(
    (start: number, end: number): CachedMetricsEntry[] => {
      const allEntries = [...history, ...offlineEntries];
      return allEntries
        .filter(entry => entry.timestamp >= start && entry.timestamp <= end)
        .sort((a, b) => b.timestamp - a.timestamp);
    },
    [history, offlineEntries]
  );

  /**
   * Clear all cached data
   */
  const clearHistory = useCallback(() => {
    setHistory([]);
    setOfflineEntries([]);
    setCurrentData(null);

    if (cacheConfig.persistCache) {
      try {
        localStorage.removeItem(CACHE_STORAGE_KEY);
      } catch (error) {
        console.warn('Failed to clear cache from localStorage:', error);
      }
    }
  }, [cacheConfig.persistCache]);

  /**
   * Get aggregated metrics for time range
   */
  const getAggregation = useCallback(
    (timeRange: { start: number; end: number }): MetricsAggregation | null => {
      const entries = getEntriesInRange(timeRange.start, timeRange.end);

      if (entries.length === 0) {
        return null;
      }

      let totalCpu = 0,
        totalMemory = 0,
        totalDisk = 0,
        totalNetwork = 0;
      let maxCpu = 0,
        maxMemory = 0,
        maxDisk = 0,
        maxNetwork = 0;

      entries.forEach(entry => {
        const avgCpu =
          entry.data.cpu_usage.reduce(
            (sum: number, usage: number) => sum + usage,
            0
          ) / entry.data.cpu_usage.length;
        const memoryUsage = entry.data.memory.usage_percentage;
        const avgDisk =
          entry.data.disk.reduce(
            (sum: number, disk: any) => sum + disk.usage_percentage,
            0
          ) / entry.data.disk.length;
        const totalNetworkBytes = entry.data.network.reduce(
          (sum: number, net: any) =>
            sum + net.bytes_received + net.bytes_transmitted,
          0
        );

        totalCpu += avgCpu;
        totalMemory += memoryUsage;
        totalDisk += avgDisk;
        totalNetwork += totalNetworkBytes;

        maxCpu = Math.max(maxCpu, avgCpu);
        maxMemory = Math.max(maxMemory, memoryUsage);
        maxDisk = Math.max(maxDisk, avgDisk);
        maxNetwork = Math.max(maxNetwork, totalNetworkBytes);
      });

      return {
        timeRange,
        averages: {
          cpuUsage: totalCpu / entries.length,
          memoryUsage: totalMemory / entries.length,
          diskUsage: totalDisk / entries.length,
          networkTraffic: totalNetwork / entries.length,
        },
        peaks: {
          maxCpuUsage: maxCpu,
          maxMemoryUsage: maxMemory,
          maxDiskUsage: maxDisk,
          maxNetworkTraffic: maxNetwork,
        },
        sampleCount: entries.length,
      };
    },
    [getEntriesInRange]
  );

  /**
   * Get trend data for specific metric
   */
  const getTrends = useCallback(
    (
      metric: 'cpu' | 'memory' | 'disk' | 'network',
      duration: number
    ): number[] => {
      const end = Date.now();
      const start = end - duration;
      const entries = getEntriesInRange(start, end);

      return entries
        .map(entry => {
          switch (metric) {
            case 'cpu':
              return (
                entry.data.cpu_usage.reduce(
                  (sum: number, usage: number) => sum + usage,
                  0
                ) / entry.data.cpu_usage.length
              );
            case 'memory':
              return entry.data.memory.usage_percentage;
            case 'disk':
              return (
                entry.data.disk.reduce(
                  (sum: number, disk: any) => sum + disk.usage_percentage,
                  0
                ) / entry.data.disk.length
              );
            case 'network':
              return entry.data.network.reduce(
                (sum: number, net: any) =>
                  sum + net.bytes_received + net.bytes_transmitted,
                0
              );
            default:
              return 0;
          }
        })
        .reverse(); // Reverse to get chronological order
    },
    [getEntriesInRange]
  );

  /**
   * Compact cache by removing old entries
   */
  const compactCache = useCallback(() => {
    const now = Date.now();
    const cutoff = now - cacheConfig.cacheRetentionTime;

    setHistory(prev => prev.filter(entry => entry.timestamp > cutoff));
    setOfflineEntries(prev => prev.filter(entry => entry.timestamp > cutoff));
  }, [cacheConfig.cacheRetentionTime]);

  /**
   * Export cache data as JSON string
   */
  const exportCache = useCallback((): string => {
    const exportData = {
      history,
      offlineEntries,
      exportTimestamp: Date.now(),
      version: '1.0',
    };

    return JSON.stringify(exportData, null, 2);
  }, [history, offlineEntries]);

  /**
   * Import cache data from JSON string
   */
  const importCache = useCallback((data: string): boolean => {
    try {
      const importData = JSON.parse(data);

      if (
        importData.version === '1.0' &&
        importData.history &&
        importData.offlineEntries
      ) {
        setHistory(importData.history);
        setOfflineEntries(importData.offlineEntries);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to import cache data:', error);
      return false;
    }
  }, []);

  /**
   * Sync offline data when coming back online
   */
  const syncOfflineData = useCallback(async (): Promise<void> => {
    if (offlineEntries.length > 0) {
      console.log(`Syncing ${offlineEntries.length} offline entries`);

      // Move offline entries to main history
      setHistory(prev =>
        [...offlineEntries, ...prev].slice(0, cacheConfig.maxHistorySize)
      );
      setOfflineEntries([]);
    }
  }, [offlineEntries, cacheConfig.maxHistorySize]);

  /**
   * Auto-sync when coming back online
   */
  useEffect(() => {
    if (isOnline && offlineEntries.length > 0) {
      syncOfflineData();
    }
  }, [isOnline, offlineEntries.length, syncOfflineData]);

  /**
   * Context value
   */
  const contextValue: MetricsCacheState = {
    history,
    currentData,
    addEntry,
    getEntry,
    getEntriesInRange,
    clearHistory,
    getAggregation,
    getTrends,
    cacheStats,
    compactCache,
    exportCache,
    importCache,
    isOfflineMode: !isOnline,
    offlineEntries,
    syncOfflineData,
  };

  return (
    <MetricsCacheContext.Provider value={contextValue}>
      {children}
    </MetricsCacheContext.Provider>
  );
};

/**
 * Hook to use metrics cache context
 */
export const useMetricsCache = (): MetricsCacheState => {
  const context = useContext(MetricsCacheContext);

  if (!context) {
    throw new Error(
      'useMetricsCache must be used within a MetricsCacheProvider'
    );
  }

  return context;
};

/**
 * Hook for accessing only cache operations
 */
export const useCacheOperations = () => {
  const { addEntry, getEntry, getEntriesInRange, clearHistory } =
    useMetricsCache();
  return { addEntry, getEntry, getEntriesInRange, clearHistory };
};

/**
 * Hook for accessing only data analysis functions
 */
export const useMetricsAnalysis = () => {
  const { getAggregation, getTrends } = useMetricsCache();
  return { getAggregation, getTrends };
};

/**
 * Hook for accessing offline support
 */
export const useOfflineSupport = () => {
  const { isOfflineMode, offlineEntries, syncOfflineData } = useMetricsCache();
  return { isOfflineMode, offlineEntries, syncOfflineData };
};
