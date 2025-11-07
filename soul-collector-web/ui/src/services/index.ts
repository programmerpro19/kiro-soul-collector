/**
 * Services Module
 *
 * Exports backend API and WebSocket clients for communicating with soul-web-server.
 */

export {
  BackendApiClient,
  BackendApiError,
  createBackendApiClient,
  type BackendApiClientConfig,
} from './backend-api-client';

export {
  BackendWebSocketClient,
  ConnectionState,
  createBackendWebSocketClient,
  type BackendWebSocketConfig,
  type ConnectionCallback,
  type ErrorCallback,
  type MetricsCallback,
  type WebSocketMessage,
  type WebSocketMessageType,
} from './backend-websocket-client';
