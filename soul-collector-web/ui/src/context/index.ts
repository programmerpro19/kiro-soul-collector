/**
 * Context Index
 *
 * Barrel exports for all React contexts used in the Soul Collector UI.
 */

// Metrics Context
export {
  MetricsProvider,
  useAppSettings,
  useCacheConfig,
  useConnectionState,
  useMetricsContext,
  usePerformanceStats,
} from './MetricsContext';

export type {
  AppSettings,
  MetricsCacheConfig,
  MetricsContextState,
} from './MetricsContext';

// Metrics Cache Context
export {
  MetricsCacheProvider,
  useCacheOperations,
  useMetricsAnalysis,
  useMetricsCache,
  useOfflineSupport,
} from './MetricsCache';

export type {
  CacheStats,
  CachedMetricsEntry,
  MetricsAggregation,
  MetricsCacheState,
} from './MetricsCache';
