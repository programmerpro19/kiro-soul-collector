/**
 * Hooks Index
 *
 * Barrel exports for all custom React hooks used in the Soul Collector UI.
 */

// Theme hooks
export {
  clearTheme,
  getCurrentTheme,
  useThemePersistence,
} from './useThemePersistence';

// WASM bridge hooks
export { useWasmBridge, useWasmSupport } from './useWasmBridge';

// System metrics hooks
export { useMetricValues, useSystemMetrics } from './useSystemMetrics';

// Resource events hooks
export {
  useResourceEventFilters,
  useResourceEventStats,
  useResourceEvents,
} from './useResourceEvents';

// Comprehensive metrics management
export { useMetricsManager, useMetricsStatus } from './useMetricsManager';

// Diagnostic hooks
export {
  useDiagnosticStatus,
  useMetricsDiagnostics,
} from './useMetricsDiagnostics';

// Backend metrics hooks
export {
  useBackendMetrics,
  type UseBackendMetricsConfig,
  type UseBackendMetricsControls,
  type UseBackendMetricsReturn,
  type UseBackendMetricsState,
} from './useBackendMetrics';

// Unified metrics source hooks
export {
  useBackendAvailability,
  useMetricsSource,
  type MetricsSourceControls,
  type MetricsSourceState,
  type MetricsSourceType,
  type UseMetricsSourceConfig,
  type UseMetricsSourceReturn,
} from './useMetricsSource';

// Process monitoring hooks
export {
  useTopProcesses,
  type UseTopProcessesConfig,
  type UseTopProcessesControls,
  type UseTopProcessesReturn,
  type UseTopProcessesState,
} from './useTopProcesses';

// Re-export hook types for external use
// Note: Hook types are defined within the hook files
// Components should use the hooks directly rather than importing these types
