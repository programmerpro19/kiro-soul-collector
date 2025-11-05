/**
 * Re-export diagnostic types from WASM bridge to ensure consistency
 */

export type {
  BrowserCapabilities,
  DataFlowStatus,
  DataFlowValidationResult,
  DetailedErrorInfo,
  DiagnosticError,
  DiagnosticPerformanceMetrics,
  IndividualMetricsTestResult,
  InitializationDiagnostics,
  InitializationStep,
  MetricAvailabilityStatus,
  MetricTestResult,
  MetricsAvailability,
  StepByStepValidation,
  SystemCapabilitiesResult,
  ValidationResult,
  ValidationStep,
  WasmDiagnosticInfo,
} from '../../../wasm-bridge/src/types';
