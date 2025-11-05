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
// Define types locally since they're simple
interface ValidationStep {
  step_name: string;
  description: string;
  success: boolean;
  duration_ms: number;
  error?: string;
  details?: any;
  recommendations?: string[];
}

interface WasmDiagnosticInfo {
  // Add diagnostic info structure as needed
  [key: string]: any;
}
