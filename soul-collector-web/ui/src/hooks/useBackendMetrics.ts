/**
 * Backend Metrics Hook
 *
 * React hook for managing real-time system metrics from the backend server
 * via WebSocket connection. Provides connection management, automatic reconnection,
 * and metrics state management.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackendWebSocketClient,
  ConnectionState,
  createBackendWebSocketClient,
} from '../services';
import type { SystemMetrics } from '../wasm-bridge';

/**
 * Backend metrics hook configuration
 */
export interface UseBackendMetricsConfig {
  /** WebSocket URL (default: ws://localhost:8080/ws) */
  wsUrl?: string;
  /** Reconnection interval in milliseconds (default: 3000) */
  reconnectInterval?: number;
  /** Maximum reconnection attempts (default: 10) */
  maxReconnectAttempts?: number;
  /** Heartbeat interval in milliseconds (default: 30000) */
  heartbeatInterval?: number;
  /** Whether to auto-connect on mount (default: true) */
  autoConnect?: boolean;
}

/**
 * Backend metrics hook state
 */
export interface UseBackendMetricsState {
  /** Current system metrics data */
  metrics: SystemMetrics | null;
  /** Connection state */
  connectionState: ConnectionState;
  /** Whether currently connected */
  isConnected: boolean;
  /** Whether currently connecting */
  isConnecting: boolean;
  /** Whether connection failed */
  isFailed: boolean;
  /** Current error if any */
  error: Error | null;
  /** Last successful metrics update timestamp */
  lastUpdate: number | null;
  /** Number of reconnection attempts */
  reconnectAttempts: number;
}

/**
 * Backend metrics hook controls
 */
export interface UseBackendMetricsControls {
  /** Manually connect to WebSocket */
  connect: () => void;
  /** Disconnect from WebSocket */
  disconnect: () => void;
  /** Clear error state */
  clearError: () => void;
  /** Reset reconnection attempts */
  resetReconnectAttempts: () => void;
}

/**
 * Backend metrics hook return interface
 */
export interface UseBackendMetricsReturn
  extends UseBackendMetricsState,
    UseBackendMetricsControls {}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<UseBackendMetricsConfig> = {
  wsUrl: 'ws://localhost:8080/ws',
  reconnectInterval: 3000,
  maxReconnectAttempts: 10,
  heartbeatInterval: 30000,
  autoConnect: true,
};

/**
 * Hook for managing backend metrics via WebSocket
 *
 * Connects to the soul-web-server backend via WebSocket and receives
 * real-time system metrics updates. Handles connection lifecycle,
 * automatic reconnection, and error recovery.
 *
 * @param config - Configuration options
 * @returns Backend metrics state and control functions
 */
export const useBackendMetrics = (
  config: UseBackendMetricsConfig = {}
): UseBackendMetricsReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  // State
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    ConnectionState.DISCONNECTED
  );
  const [error, setError] = useState<Error | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  // Refs for WebSocket client and cleanup
  const clientRef = useRef<BackendWebSocketClient | null>(null);
  const isUnmountedRef = useRef(false);

  /**
   * Initialize WebSocket client
   */
  const initializeClient = useCallback(() => {
    if (clientRef.current) {
      return clientRef.current;
    }

    const client = createBackendWebSocketClient(fullConfig.wsUrl, {
      reconnectInterval: fullConfig.reconnectInterval,
      maxReconnectAttempts: fullConfig.maxReconnectAttempts,
      heartbeatInterval: fullConfig.heartbeatInterval,
    });

    // Register metrics callback
    client.onMetrics(receivedMetrics => {
      if (!isUnmountedRef.current) {
        setMetrics(receivedMetrics);
        setLastUpdate(Date.now());
        setError(null);
      }
    });

    // Register error callback
    client.onError(err => {
      if (!isUnmountedRef.current) {
        console.error('Backend WebSocket error:', err);
        setError(err);
      }
    });

    // Register connect callback
    client.onConnect(() => {
      if (!isUnmountedRef.current) {
        const newState = client.getConnectionState();
        console.log(
          '[useBackendMetrics] Backend WebSocket connected, state:',
          newState
        );
        setConnectionState(newState);
        setError(null);
        setReconnectAttempts(0);
      }
    });

    // Register disconnect callback
    client.onDisconnect(() => {
      if (!isUnmountedRef.current) {
        const newState = client.getConnectionState();
        console.log(
          '[useBackendMetrics] Backend WebSocket disconnected, state:',
          newState
        );
        setConnectionState(newState);
        setReconnectAttempts(client.getReconnectAttempts());
      }
    });

    clientRef.current = client;
    return client;
  }, [
    fullConfig.wsUrl,
    fullConfig.reconnectInterval,
    fullConfig.maxReconnectAttempts,
    fullConfig.heartbeatInterval,
  ]);

  /**
   * Connect to WebSocket
   */
  const connect = useCallback(() => {
    const client = initializeClient();
    client.connect();
    const newState = client.getConnectionState();
    console.log('[useBackendMetrics] Initiating connection, state:', newState);
    setConnectionState(newState);
  }, [initializeClient]);

  /**
   * Disconnect from WebSocket
   */
  const disconnect = useCallback(() => {
    if (clientRef.current) {
      clientRef.current.disconnect();
      setConnectionState(ConnectionState.DISCONNECTED);
      setReconnectAttempts(0);
    }
  }, []);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Reset reconnection attempts
   */
  const resetReconnectAttempts = useCallback(() => {
    if (clientRef.current) {
      clientRef.current.resetReconnectAttempts();
      setReconnectAttempts(0);
    }
  }, []);

  /**
   * Auto-connect on mount if configured
   */
  useEffect(() => {
    isUnmountedRef.current = false;

    if (fullConfig.autoConnect) {
      connect();
    }

    return () => {
      isUnmountedRef.current = true;
      disconnect();
    };
  }, []); // Empty deps - only run on mount/unmount

  /**
   * Update connection state periodically
   */
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (clientRef.current && !isUnmountedRef.current) {
        const currentState = clientRef.current.getConnectionState();
        const currentAttempts = clientRef.current.getReconnectAttempts();

        // Only update if state has changed to avoid unnecessary re-renders
        setConnectionState(prevState => {
          if (prevState !== currentState) {
            console.log(
              `[useBackendMetrics] Connection state updated: ${prevState} -> ${currentState}`
            );
            return currentState;
          }
          return prevState;
        });

        setReconnectAttempts(prevAttempts => {
          if (prevAttempts !== currentAttempts) {
            return currentAttempts;
          }
          return prevAttempts;
        });
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, []);

  // Derived state
  const isConnected = connectionState === ConnectionState.CONNECTED;
  const isConnecting = connectionState === ConnectionState.CONNECTING;
  const isFailed = connectionState === ConnectionState.FAILED;

  return {
    // State
    metrics,
    connectionState,
    isConnected,
    isConnecting,
    isFailed,
    error,
    lastUpdate,
    reconnectAttempts,

    // Controls
    connect,
    disconnect,
    clearError,
    resetReconnectAttempts,
  };
};
