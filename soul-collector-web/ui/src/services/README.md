# Backend Services

This directory contains client implementations for communicating with the `soul-web-server` backend.

## Backend API Client

HTTP client for fetching system metrics via REST API endpoints.

### Usage

```typescript
import { createBackendApiClient } from './services';

// Create client
const apiClient = createBackendApiClient('http://localhost:8080');

// Fetch all metrics
const metrics = await apiClient.getMetrics();

// Fetch specific metrics
const cpuMetrics = await apiClient.getCpuMetrics();
const memoryMetrics = await apiClient.getMemoryMetrics();
const networkMetrics = await apiClient.getNetworkMetrics();
const diskMetrics = await apiClient.getDiskMetrics();
const gpuMetrics = await apiClient.getGpuMetrics();
const systemInfo = await apiClient.getSystemInfo();

// Health check
const health = await apiClient.getHealth();
const isReachable = await apiClient.isServerReachable();
```

### Configuration

```typescript
const apiClient = createBackendApiClient('http://localhost:8080', {
  timeout: 5000, // Request timeout in ms (default: 5000)
  retryAttempts: 3, // Number of retry attempts (default: 3)
  retryDelay: 1000, // Delay between retries in ms (default: 1000)
});
```

### Error Handling

```typescript
import { BackendApiError } from './services';

try {
  const metrics = await apiClient.getMetrics();
} catch (error) {
  if (error instanceof BackendApiError) {
    console.error(`API Error: ${error.message}`);
    console.error(`Status Code: ${error.statusCode}`);
    console.error(`Endpoint: ${error.endpoint}`);
  }
}
```

## Backend WebSocket Client

WebSocket client for real-time system metrics updates.

### Usage

```typescript
import { createBackendWebSocketClient, ConnectionState } from './services';

// Create client
const wsClient = createBackendWebSocketClient('ws://localhost:8080/ws');

// Register callbacks
const unsubscribeMetrics = wsClient.onMetrics(metrics => {
  console.log('Received metrics:', metrics);
  updateUI(metrics);
});

const unsubscribeError = wsClient.onError(error => {
  console.error('WebSocket error:', error);
});

const unsubscribeConnect = wsClient.onConnect(() => {
  console.log('Connected to backend');
});

const unsubscribeDisconnect = wsClient.onDisconnect(() => {
  console.log('Disconnected from backend');
});

// Connect
wsClient.connect();

// Check connection state
if (wsClient.isConnected()) {
  console.log('Connected!');
}

// Get detailed state
const state = wsClient.getConnectionState();
console.log('State:', state); // 'connected', 'connecting', 'reconnecting', etc.

// Disconnect
wsClient.disconnect();

// Cleanup callbacks
unsubscribeMetrics();
unsubscribeError();
unsubscribeConnect();
unsubscribeDisconnect();
```

### Configuration

```typescript
const wsClient = createBackendWebSocketClient('ws://localhost:8080/ws', {
  reconnectInterval: 3000, // Base reconnect interval in ms (default: 3000)
  maxReconnectAttempts: 10, // Max reconnection attempts (default: 10)
  heartbeatInterval: 30000, // Heartbeat ping interval in ms (default: 30000)
});
```

### Connection States

- `DISCONNECTED`: Not connected
- `CONNECTING`: Initial connection attempt
- `CONNECTED`: Successfully connected
- `RECONNECTING`: Attempting to reconnect after disconnect
- `FAILED`: Max reconnection attempts reached

### Automatic Reconnection

The WebSocket client automatically attempts to reconnect on connection loss:

- Uses exponential backoff (up to 5x the base interval)
- Stops after `maxReconnectAttempts` failures
- Can be manually reset with `wsClient.resetReconnectAttempts()`

### React Hook Example

```typescript
import { useEffect, useState } from 'react';
import { createBackendWebSocketClient } from './services';
import type { SystemMetrics } from '../wasm-bridge';

export function useBackendMetrics() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const wsClient = createBackendWebSocketClient();

    wsClient.onMetrics(setMetrics);
    wsClient.onError(setError);
    wsClient.onConnect(() => setIsConnected(true));
    wsClient.onDisconnect(() => setIsConnected(false));

    wsClient.connect();

    return () => {
      wsClient.disconnect();
    };
  }, []);

  return { metrics, isConnected, error };
}
```

## Type Compatibility

Both clients use the same `SystemMetrics` type from `wasm-bridge.ts`, ensuring compatibility with existing UI components. The backend server returns data in the same format as the WASM bridge, allowing seamless switching between WASM mode and backend mode.
