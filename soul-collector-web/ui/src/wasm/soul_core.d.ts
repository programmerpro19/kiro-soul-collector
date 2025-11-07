/* tslint:disable */
/* eslint-disable */
/**
 * WASM export function to test metrics collection for a specific type
 */
export function test_metrics_collection(metrics_type: string): any;
/**
 * Process system data with resource threshold monitoring
 * This function demonstrates the FFI callback protocol for resource logging
 */
export function process_system_data_with_logging(data_size_bytes: bigint): number;
/**
 * WASM export function to validate the complete data flow
 */
export function validate_metrics_data_flow(): any;
/**
 * WASM exported function to start monitoring with specified interval
 * Returns Result<(), JsValue> following FFI protocol
 */
export function start_monitoring(interval_ms: number): void;
/**
 * WASM export function to check system capabilities and metrics availability
 */
export function check_system_capabilities(): any;
/**
 * Check if monitoring is currently active
 */
export function is_monitoring_active(): boolean;
/**
 * WASM exported function to stop monitoring
 * Returns Result<(), JsValue> following FFI protocol
 */
export function stop_monitoring(): void;
/**
 * WASM export function to check availability of specific metrics types
 */
export function check_metrics_type_availability(metrics_type: string): any;
/**
 * WASM export function to test individual metrics collection with detailed logging
 */
export function test_individual_metrics(): any;
/**
 * Initialize the WASM module
 */
export function init(): void;
/**
 * Simple test function to verify WASM exports work
 */
export function test_wasm_export(): string;
/**
 * WASM exported function to get system metrics with enhanced error handling
 * Returns serialized SystemMetrics as JsValue using serde-wasm-bindgen
 */
export function get_system_metrics(): any;
/**
 * WASM export function to get detailed error information with specific failure reasons
 */
export function get_detailed_error_info(): any;
/**
 * WASM exported function to get individual GPU metrics with detailed error handling
 */
export function get_gpu_metrics(): any;
/**
 * Get current monitoring interval in milliseconds
 */
export function get_monitoring_interval(): number | undefined;
/**
 * WASM exported function to get individual disk metrics with detailed error handling
 */
export function get_disk_metrics(): any;
/**
 * WASM export function to get comprehensive error information and recovery suggestions
 */
export function get_error_recovery_info(error_type: string): any;
/**
 * WASM exported function to get individual network metrics with detailed error handling
 */
export function get_network_metrics(): any;
/**
 * WASM export function to get comprehensive diagnostic information
 */
export function get_diagnostic_info(): any;
/**
 * Check if WebGL GPU detection is available
 */
export function is_webgl_gpu_detection_available(): boolean;
/**
 * WASM export function to get detailed GPU information via WebGL
 */
export function get_webgl_gpu_info(): any;
/**
 * WASM export function to get disk metrics with proper error handling
 */
export function get_disk_metrics_async(): Promise<any>;
/**
 * WASM export function to get network metrics with detailed connection info
 */
export function get_network_connection_details(): any;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly check_metrics_type_availability: (a: number, b: number, c: number) => void;
  readonly check_system_capabilities: (a: number) => void;
  readonly get_detailed_error_info: (a: number) => void;
  readonly get_diagnostic_info: (a: number) => void;
  readonly get_disk_metrics: (a: number) => void;
  readonly get_disk_metrics_async: () => number;
  readonly get_error_recovery_info: (a: number, b: number, c: number) => void;
  readonly get_gpu_metrics: (a: number) => void;
  readonly get_monitoring_interval: () => number;
  readonly get_network_connection_details: (a: number) => void;
  readonly get_network_metrics: (a: number) => void;
  readonly get_system_metrics: (a: number) => void;
  readonly get_webgl_gpu_info: (a: number) => void;
  readonly init: () => void;
  readonly is_monitoring_active: () => number;
  readonly is_webgl_gpu_detection_available: () => number;
  readonly process_system_data_with_logging: (a: number, b: bigint) => void;
  readonly start_monitoring: (a: number, b: number) => void;
  readonly stop_monitoring: (a: number) => void;
  readonly test_individual_metrics: (a: number) => void;
  readonly test_metrics_collection: (a: number, b: number, c: number) => void;
  readonly test_wasm_export: (a: number) => void;
  readonly validate_metrics_data_flow: (a: number) => void;
  readonly __wasm_bindgen_func_elem_415: (a: number, b: number, c: number) => void;
  readonly __wasm_bindgen_func_elem_403: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_835: (a: number, b: number, c: number, d: number) => void;
  readonly __wbindgen_export: (a: number, b: number) => number;
  readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
  readonly __wbindgen_export3: (a: number) => void;
  readonly __wbindgen_export4: (a: number, b: number, c: number) => void;
  readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
  readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;
/**
* Instantiates the given `module`, which can either be bytes or
* a precompiled `WebAssembly.Module`.
*
* @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
*
* @returns {InitOutput}
*/
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
* If `module_or_path` is {RequestInfo} or {URL}, makes a request and
* for everything else, calls `WebAssembly.instantiate` directly.
*
* @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
*
* @returns {Promise<InitOutput>}
*/
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
