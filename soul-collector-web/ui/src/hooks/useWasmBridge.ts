/**
 * WASM Bridge Hook
 *
 * React hook for managing WASM bridge lifecycle and providing
 * a clean interface for components to interact with the WASM module.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createDefaultWasmBridgeConfig,
  createWasmBridge,
  WasmBridge,
  WasmBridgeConfig,
} from '../wasm-bridge';

// Simple error class for WASM bridge errors
export class WasmBridgeError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'WasmBridgeError';
  }
}

/**
 * WASM bridge hook state interface
 */
interface UseWasmBridgeState {
  bridge: WasmBridge | null;
  isInitialized: boolean;
  isInitializing: boolean;
  error: WasmBridgeError | null;
  isSupported: boolean;
}

/**
 * WASM bridge hook return interface
 */
interface UseWasmBridgeReturn extends UseWasmBridgeState {
  initialize: () => Promise<void>;
  cleanup: () => void;
  clearError: () => void;
}

/**
 * Hook for managing WASM bridge lifecycle
 *
 * Provides initialization, cleanup, and error handling for the WASM bridge.
 * Automatically handles cleanup on component unmount.
 *
 * @param config - Optional WASM bridge configuration
 * @returns WASM bridge state and control functions
 */
export const useWasmBridge = (
  config?: Partial<WasmBridgeConfig>
): UseWasmBridgeReturn => {
  const [state, setState] = useState<UseWasmBridgeState>({
    bridge: null,
    isInitialized: false,
    isInitializing: false,
    error: null,
    isSupported: typeof WebAssembly === 'object',
  });

  // Use ref to store bridge instance to avoid stale closures
  const bridgeRef = useRef<WasmBridge | null>(null);
  const configRef = useRef<WasmBridgeConfig>();

  // Initialize config on first render
  useEffect(() => {
    const defaultConfig = createDefaultWasmBridgeConfig();
    configRef.current = { ...defaultConfig, ...config };
  }, [config]);

  /**
   * Initialize WASM bridge
   */
  const initialize = useCallback(async (): Promise<void> => {
    if (state.isInitializing || state.isInitialized) {
      return;
    }

    if (!state.isSupported) {
      const error = new WasmBridgeError(
        'WebAssembly is not supported in this environment',
        'WASM_NOT_SUPPORTED'
      );
      setState(prev => ({ ...prev, error }));
      return;
    }

    setState(prev => ({
      ...prev,
      isInitializing: true,
      error: null,
    }));

    try {
      const bridge = createWasmBridge(configRef.current!);
      await bridge.initialize();

      bridgeRef.current = bridge;
      setState(prev => ({
        ...prev,
        bridge,
        isInitialized: true,
        isInitializing: false,
        error: null,
      }));

      console.log('WASM bridge initialized successfully');
    } catch (error) {
      const wasmError =
        error instanceof WasmBridgeError
          ? error
          : new WasmBridgeError(
              `Failed to initialize WASM bridge: ${error}`,
              'INITIALIZATION_FAILED',
              error instanceof Error ? error : undefined
            );

      setState(prev => ({
        ...prev,
        bridge: null,
        isInitialized: false,
        isInitializing: false,
        error: wasmError,
      }));

      console.error('WASM bridge initialization failed:', wasmError);
    }
  }, [state.isInitializing, state.isInitialized, state.isSupported]);

  /**
   * Cleanup WASM bridge
   */
  const cleanup = useCallback((): void => {
    if (bridgeRef.current) {
      try {
        bridgeRef.current.cleanup();
        console.log('WASM bridge cleaned up');
      } catch (error) {
        console.error('Error during WASM bridge cleanup:', error);
      }
      bridgeRef.current = null;
    }

    setState(prev => ({
      ...prev,
      bridge: null,
      isInitialized: false,
      isInitializing: false,
    }));
  }, []);

  /**
   * Clear error state
   */
  const clearError = useCallback((): void => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    ...state,
    initialize,
    cleanup,
    clearError,
  };
};

/**
 * Hook for checking WASM support
 *
 * Simple utility hook to check if WebAssembly is supported
 * in the current environment.
 *
 * @returns boolean indicating WASM support
 */
export const useWasmSupport = (): boolean => {
  return (
    typeof WebAssembly === 'object' &&
    typeof WebAssembly.instantiate === 'function'
  );
};
