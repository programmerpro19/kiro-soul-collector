/**
 * Backend WebSocket Client
 *
 * WebSocket client for real-time system metrics updates from soul-web-server.
 * Handles connection management, reconnection, and message parsing.
 */

import type { SystemMetrics } from '../wasm-bridge';

export interface BackendWebSocketConfig {
  wsUrl: string;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
}

export type WebSocketMessageType = 'metrics' | 'error' | 'ping' | 'pong';

export interface WebSocketMessage {
  type: WebSocketMessageType;
  data?: SystemMetrics;
  message?: string;
  code?: string;
  timestamp?: number;
}

export type MetricsCallback = (metrics: SystemMetrics) => void;
export type ErrorCallback = (error: Error) => void;
export type ConnectionCallback = () => void;

export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  FAILED = 'failed',
}

export class BackendWebSocketClient {
  private ws: WebSocket | null = null;
  private wsUrl: string;
  private reconnectInterval: number;
  private maxReconnectAttempts: number;
  private heartbeatInterval: number;

  private reconnectAttempts = 0;
  private reconnectTimeoutId: number | null = null;
  private heartbeatIntervalId: number | null = null;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;

  private metricsCallbacks: Set<MetricsCallback> = new Set();
  private errorCallbacks: Set<ErrorCallback> = new Set();
  private connectCallbacks: Set<ConnectionCallback> = new Set();
  private disconnectCallbacks: Set<ConnectionCallback> = new Set();

  constructor(config: BackendWebSocketConfig) {
    this.wsUrl = config.wsUrl;
    this.reconnectInterval = config.reconnectInterval ?? 3000;
    this.maxReconnectAttempts = config.maxReconnectAttempts ?? 10;
    this.heartbeatInterval = config.heartbeatInterval ?? 30000;
  }

  /**
   * Connect to the WebSocket server
   */
  connect(): void {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.CONNECTING ||
        this.ws.readyState === WebSocket.OPEN)
    ) {
      console.warn('WebSocket is already connected or connecting');
      return;
    }

    this.setConnectionState(ConnectionState.CONNECTING);

    try {
      this.ws = new WebSocket(this.wsUrl);
      this.setupEventHandlers();
    } catch (error) {
      this.handleConnectionError(error as Error);
    }
  }

  /**
   * Disconnect from the WebSocket server
   */
  disconnect(): void {
    this.clearReconnectTimeout();
    this.clearHeartbeatInterval();

    if (this.ws) {
      // Remove event listeners before closing
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;

      if (
        this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING
      ) {
        this.ws.close(1000, 'Client disconnect');
      }

      this.ws = null;
    }

    this.setConnectionState(ConnectionState.DISCONNECTED);
    this.reconnectAttempts = 0;
  }

  /**
   * Setup WebSocket event handlers
   */
  private setupEventHandlers(): void {
    if (!this.ws) return;

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
      this.setConnectionState(ConnectionState.CONNECTED);
      this.startHeartbeat();
      this.notifyConnectCallbacks();
    };

    this.ws.onmessage = (event: MessageEvent) => {
      try {
        const message = this.parseMessage(event.data);
        this.handleMessage(message);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
        this.notifyErrorCallbacks(new Error('Failed to parse message'));
      }
    };

    this.ws.onerror = (event: Event) => {
      console.error('WebSocket error:', event);
      this.handleConnectionError(new Error('WebSocket error'));
    };

    this.ws.onclose = (event: CloseEvent) => {
      console.log('WebSocket closed:', event.code, event.reason);
      this.clearHeartbeatInterval();
      this.notifyDisconnectCallbacks();

      // Attempt reconnection if not a normal closure
      if (
        event.code !== 1000 &&
        this.reconnectAttempts < this.maxReconnectAttempts
      ) {
        this.scheduleReconnect();
      } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        this.setConnectionState(ConnectionState.FAILED);
        this.notifyErrorCallbacks(
          new Error('Max reconnection attempts reached')
        );
      } else {
        this.setConnectionState(ConnectionState.DISCONNECTED);
      }
    };
  }

  /**
   * Parse incoming WebSocket message
   */
  private parseMessage(data: string): WebSocketMessage {
    try {
      const parsed = JSON.parse(data);

      // Handle both wrapped and unwrapped formats
      if (parsed.type && parsed.data) {
        return parsed as WebSocketMessage;
      }

      // If it's just metrics data without wrapper, wrap it
      if (parsed.timestamp && parsed.cpu_usage) {
        return {
          type: 'metrics',
          data: parsed as SystemMetrics,
          timestamp: parsed.timestamp,
        };
      }

      return parsed as WebSocketMessage;
    } catch (error) {
      throw new Error(`Invalid JSON: ${error}`);
    }
  }

  /**
   * Handle parsed WebSocket message
   */
  private handleMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case 'metrics':
        if (message.data) {
          this.notifyMetricsCallbacks(message.data);
        }
        break;

      case 'error':
        const errorMsg = message.message || 'Unknown server error';
        this.notifyErrorCallbacks(new Error(errorMsg));
        break;

      case 'ping':
        this.sendPong();
        break;

      case 'pong':
        // Heartbeat acknowledged
        break;

      default:
        console.warn('Unknown message type:', message.type);
    }
  }

  /**
   * Send ping message for heartbeat
   */
  private sendPing(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      } catch (error) {
        console.error('Failed to send ping:', error);
      }
    }
  }

  /**
   * Send pong message in response to ping
   */
  private sendPong(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'pong' }));
      } catch (error) {
        console.error('Failed to send pong:', error);
      }
    }
  }

  /**
   * Start heartbeat interval
   */
  private startHeartbeat(): void {
    this.clearHeartbeatInterval();
    this.heartbeatIntervalId = window.setInterval(() => {
      this.sendPing();
    }, this.heartbeatInterval);
  }

  /**
   * Clear heartbeat interval
   */
  private clearHeartbeatInterval(): void {
    if (this.heartbeatIntervalId !== null) {
      clearInterval(this.heartbeatIntervalId);
      this.heartbeatIntervalId = null;
    }
  }

  /**
   * Schedule reconnection attempt
   */
  private scheduleReconnect(): void {
    this.clearReconnectTimeout();
    this.setConnectionState(ConnectionState.RECONNECTING);

    const delay =
      this.reconnectInterval * Math.min(this.reconnectAttempts + 1, 5);
    console.log(
      `Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts})`
    );

    this.reconnectTimeoutId = window.setTimeout(() => {
      this.reconnectAttempts++;
      this.connect();
    }, delay);
  }

  /**
   * Clear reconnection timeout
   */
  private clearReconnectTimeout(): void {
    if (this.reconnectTimeoutId !== null) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }
  }

  /**
   * Handle connection error
   */
  private handleConnectionError(error: Error): void {
    console.error('Connection error:', error);
    this.notifyErrorCallbacks(error);

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.scheduleReconnect();
    } else {
      this.setConnectionState(ConnectionState.FAILED);
    }
  }

  /**
   * Set connection state and log change
   */
  private setConnectionState(state: ConnectionState): void {
    if (this.connectionState !== state) {
      console.log(`Connection state: ${this.connectionState} -> ${state}`);
      this.connectionState = state;
    }
  }

  /**
   * Register callback for metrics updates
   */
  onMetrics(callback: MetricsCallback): () => void {
    this.metricsCallbacks.add(callback);
    return () => this.metricsCallbacks.delete(callback);
  }

  /**
   * Register callback for errors
   */
  onError(callback: ErrorCallback): () => void {
    this.errorCallbacks.add(callback);
    return () => this.errorCallbacks.delete(callback);
  }

  /**
   * Register callback for connection established
   */
  onConnect(callback: ConnectionCallback): () => void {
    this.connectCallbacks.add(callback);
    return () => this.connectCallbacks.delete(callback);
  }

  /**
   * Register callback for disconnection
   */
  onDisconnect(callback: ConnectionCallback): () => void {
    this.disconnectCallbacks.add(callback);
    return () => this.disconnectCallbacks.delete(callback);
  }

  /**
   * Notify all metrics callbacks
   */
  private notifyMetricsCallbacks(metrics: SystemMetrics): void {
    this.metricsCallbacks.forEach(callback => {
      try {
        callback(metrics);
      } catch (error) {
        console.error('Error in metrics callback:', error);
      }
    });
  }

  /**
   * Notify all error callbacks
   */
  private notifyErrorCallbacks(error: Error): void {
    this.errorCallbacks.forEach(callback => {
      try {
        callback(error);
      } catch (err) {
        console.error('Error in error callback:', err);
      }
    });
  }

  /**
   * Notify all connect callbacks
   */
  private notifyConnectCallbacks(): void {
    this.connectCallbacks.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('Error in connect callback:', error);
      }
    });
  }

  /**
   * Notify all disconnect callbacks
   */
  private notifyDisconnectCallbacks(): void {
    this.disconnectCallbacks.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('Error in disconnect callback:', error);
      }
    });
  }

  /**
   * Get current connection state
   */
  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  /**
   * Check if currently connected
   */
  isConnected(): boolean {
    return this.connectionState === ConnectionState.CONNECTED;
  }

  /**
   * Get reconnection attempts count
   */
  getReconnectAttempts(): number {
    return this.reconnectAttempts;
  }

  /**
   * Reset reconnection attempts (useful for manual reconnect)
   */
  resetReconnectAttempts(): void {
    this.reconnectAttempts = 0;
  }
}

/**
 * Create a backend WebSocket client with default configuration
 */
export const createBackendWebSocketClient = (
  wsUrl: string = 'ws://localhost:8080/ws',
  config?: Partial<BackendWebSocketConfig>
): BackendWebSocketClient => {
  return new BackendWebSocketClient({
    wsUrl,
    ...config,
  });
};
