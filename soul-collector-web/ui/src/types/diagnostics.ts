/**
 * Re-export diagnostic types from WASM bridge to ensure consistency
 */

// Define types locally since they're simple
export interface ValidationStep {
  step_name: string;
  description: string;
  success: boolean;
  duration_ms: number;
  error?: string;
  details?: any;
  recommendations?: string[];
}

export interface WasmDiagnosticInfo {
  // Add diagnostic info structure as needed
  [key: string]: any;
}

export interface BrowserCapabilities {
  [key: string]: any;
}

export interface DataFlowStatus {
  [key: string]: any;
}

export interface DiagnosticError {
  [key: string]: any;
}

export interface MetricsAvailability {
  [key: string]: any;
}

export interface DataFlowValidationResult {
  [key: string]: any;
}

export interface DetailedErrorInfo {
  [key: string]: any;
}

export interface IndividualMetricsTestResult {
  [key: string]: any;
}

export interface InitializationDiagnostics {
  [key: string]: any;
}

export interface StepByStepValidation {
  [key: string]: any;
}

export interface SystemCapabilitiesResult {
  [key: string]: any;
}
