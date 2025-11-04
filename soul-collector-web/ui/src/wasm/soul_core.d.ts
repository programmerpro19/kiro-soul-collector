/* tslint:disable */
/* eslint-disable */
/**
 * Initialize the WASM module
 */
export function init(): void;
/**
 * Check if monitoring is currently active
 */
export function is_monitoring_active(): boolean;
/**
 * WASM exported function to start monitoring with specified interval
 * Returns Result<(), JsValue> following FFI protocol
 */
export function start_monitoring(interval_ms: number): void;
/**
 * WASM exported function to stop monitoring
 * Returns Result<(), JsValue> following FFI protocol
 */
export function stop_monitoring(): void;
/**
 * WASM exported function to get system metrics
 * Returns serialized SystemMetrics as JsValue using serde-wasm-bindgen
 */
export function get_system_metrics(): any;
/**
 * Process system data with resource threshold monitoring
 * This function demonstrates the FFI callback protocol for resource logging
 */
export function process_system_data_with_logging(data_size_bytes: bigint): number;
/**
 * Get current monitoring interval in milliseconds
 */
export function get_monitoring_interval(): number | undefined;
/**
 * Simple test function to verify WASM exports work
 */
export function test_wasm_export(): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly get_monitoring_interval: () => number;
  readonly get_system_metrics: (a: number) => void;
  readonly init: () => void;
  readonly is_monitoring_active: () => number;
  readonly process_system_data_with_logging: (a: number, b: bigint) => void;
  readonly start_monitoring: (a: number, b: number) => void;
  readonly stop_monitoring: (a: number) => void;
  readonly test_wasm_export: (a: number) => void;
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
