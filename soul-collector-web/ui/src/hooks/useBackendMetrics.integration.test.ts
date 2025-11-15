/**
 * Backend Metrics WebSocket Integration Tests
 *
 * Integration tests for WebSocket functionality, error recovery, and
 * real-time data synchronization in the backend metrics system.
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import { useBackendMetrics } from './useBackendMetrics';

// Mock WebSocket
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState: number = MockWebSocket.CONNECTING;
  url: string;
  onopen: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  private eventListeners: Map<string, Function[]> = new Map();

  constructor(url: string) {
    this.url = url;
    // Simulate async connection
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN;
      this.triggerEvent('open', {});
    }, 10);
  }

  send(_data: string) {
    if (this.readyState !== MockWebSocket.OPEN) {
      throw new Error('WebSocket is not open');
    }
  }

  close(code?: number, reason?: string) {
    this.readyState = MockWebSocket.CLOSING;
    setTimeout(() => {
      this.readyState = MockWebSocket.CLOSED;
      this.triggerEvent('close', { code: code || 1000, reason: reason || '' });
    }, 10);
  }

  addEventListener(type: string, listener: Function) {
    if (!this.eventListeners.has(type)) {
      this.eventListeners.set(type, []);
    }
    this.eventListeners.get(type)!.push(listener);
  }

  removeEventListener(type: string, listener: Function) {
    const listeners = this.eventListeners.get(type);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  // Test helper methods
  triggerEvent(type: string, data: any) {
    const listeners = this.eventListeners.get(type) || [];
    listeners.forEach(listener => listener(data));

    // Also trigger legacy event handlers
    if (type === 'open' && this.onopen) this.onopen(data);
    if (type === 'close' && this.onclose) this.onclose(data);
    if (type === 'message' && this.onmessage) this.onmessage(data);
    if (type === 'error' && this.onerror) this.onerror(data);
  }

  simulateMessage(data: any) {
    this.triggerEvent('message', { data: JSON.stringify(data) });
  }

  simulateError(error: Error) {
    this.triggerEvent('error', error);
  }

  simulateClose(code: number = 1000, reason: string = '') {
    this.readyState = MockWebSocket.CLOSED;
    this.triggerEvent('close', { code, reason });
  }
}

// Replace global WebSocket with mock
const originalWebSocket = global.WebSocket;
let mockWebSocketInstance: MockWebSocket;

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

beforeAll(() => {
  // @ts-ignore
  global.WebSocket = vi.fn((url: string) => {
    mockWebSocketInstance = new MockWebSocket(url);
    return mockWebSocketInstance;
  });
});

afterAll(() => {
  global.WebSocket = originalWebSocket;
});

describe.skip('Backend Metrics WebSocket Integration', () => {
  const mockSystemMetrics = {
    timestamp: Date.now(),
    metadata: {
      collection_time_ms: 10,
      metrics_count: 1,
      library_version: '1.0.0',
      platform: 'test',
      collection_interval_ms: 1000,
    },
    cpu_usage: [50, 30, 20, 10],
    memory: {
      total: 8 * 1024 * 1024 * 1024,
      used: 4 * 1024 * 1024 * 1024,
      available: 4 * 1024 * 1024 * 1024,
      free: 4 * 1024 * 1024 * 1024,
      swap_total: 0,
      swap_used: 0,
      swap_free: 0,
      usage_percentage: 50,
    },
    disk: [
      {
        name: '/dev/sda1',
        mount_point: '/',
        total_space: 1000000000000,
        available_space: 500000000000,
        used_space: 500000000000,
        usage_percentage: 50,
        file_system: 'ext4',
      },
    ],
    network: [
      {
        interface_name: 'en0',
        bytes_received: 1000000,
        bytes_transmitted: 500000,
        packets_received: 1000,
        packets_transmitted: 500,
        errors_received: 0,
        errors_transmitted: 0,
        is_up: true,
      },
    ],
    gpu: {
      name: 'Test GPU',
      memory_used: 2000000000,
      memory_total: 8000000000,
      utilization: 75,
      temperature: 65,
      power_usage: 150,
      clock_speed: 1500,
    },
    system_info: {
      os_name: 'Test OS',
      os_version: '1.0',
      kernel_version: '1.0',
      hostname: 'test',
      uptime: 3600,
      boot_time: Date.now() - 3600000,
      cpu_count: 4,
      cpu_arch: 'x64',
      process_count: 150,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('WebSocket Connection Lifecycle', () => {
    it('should establish WebSocket connection on mount', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      expect(result.current.isConnecting).toBe(true);
      expect(result.current.isConnected).toBe(false);

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
        expect(result.current.isConnecting).toBe(false);
      });

      expect(global.WebSocket).toHaveBeenCalledWith(
        expect.stringContaining('ws://')
      );
    });

    it('should not auto-connect when autoConnect is false', () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: false })
      );

      expect(result.current.isConnecting).toBe(false);
      expect(result.current.isConnected).toBe(false);
      expect(global.WebSocket).not.toHaveBeenCalled();
    });

    it('should manually connect when connect() is called', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: false })
      );

      act(() => {
        result.current.connect();
      });

      expect(result.current.isConnecting).toBe(true);

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });
    });

    it('should disconnect when disconnect() is called', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      act(() => {
        result.current.disconnect();
      });

      await waitFor(() => {
        expect(result.current.isConnected).toBe(false);
      });
    });

    it('should cleanup WebSocket on unmount', async () => {
      const { result, unmount } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      const closeSpy = vi.spyOn(mockWebSocketInstance, 'close');
      unmount();

      expect(closeSpy).toHaveBeenCalled();
    });
  });

  describe('Data Reception and Processing', () => {
    it('should receive and process system metrics data', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      act(() => {
        mockWebSocketInstance.simulateMessage(mockSystemMetrics);
      });

      await waitFor(() => {
        expect(result.current.metrics).toEqual(mockSystemMetrics);
        expect(result.current.lastUpdate).toBeGreaterThan(0);
      });
    });

    it('should handle malformed JSON messages gracefully', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      act(() => {
        mockWebSocketInstance.triggerEvent('message', {
          data: 'invalid json {',
        });
      });

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error);
        expect(result.current.error?.message).toContain('JSON');
      });
    });

    it('should validate received data structure', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      // Send data missing required fields
      const invalidData = {
        timestamp: Date.now(),
        // Missing cpu_usage, memory, etc.
      };

      act(() => {
        mockWebSocketInstance.simulateMessage(invalidData);
      });

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error);
        expect(result.current.error?.message).toContain('validation');
      });
    });

    it('should update lastUpdate timestamp on each message', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      const firstTimestamp = Date.now();
      act(() => {
        mockWebSocketInstance.simulateMessage({
          ...mockSystemMetrics,
          timestamp: firstTimestamp,
        });
      });

      await waitFor(() => {
        expect(result.current.lastUpdate).toBeGreaterThanOrEqual(
          firstTimestamp
        );
      });

      const firstUpdate = result.current.lastUpdate;

      // Send another message
      const secondTimestamp = Date.now() + 1000;
      act(() => {
        mockWebSocketInstance.simulateMessage({
          ...mockSystemMetrics,
          timestamp: secondTimestamp,
        });
      });

      await waitFor(() => {
        expect(result.current.lastUpdate).toBeGreaterThan(firstUpdate!);
      });
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle WebSocket connection errors', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      const connectionError = new Error('Connection failed');
      act(() => {
        mockWebSocketInstance.simulateError(connectionError);
      });

      await waitFor(() => {
        expect(result.current.error).toBe(connectionError);
        expect(result.current.isConnected).toBe(false);
      });
    });

    it('should handle unexpected WebSocket closure', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      act(() => {
        mockWebSocketInstance.simulateClose(1006, 'Connection lost');
      });

      await waitFor(() => {
        expect(result.current.isConnected).toBe(false);
        expect(result.current.error?.message).toContain('Connection lost');
      });
    });

    it('should attempt reconnection after connection loss', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          reconnectInterval: 100, // Fast reconnect for testing
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      // Simulate connection loss
      act(() => {
        mockWebSocketInstance.simulateClose(1006, 'Connection lost');
      });

      await waitFor(() => {
        expect(result.current.isConnected).toBe(false);
      });

      // Should attempt reconnection
      await waitFor(
        () => {
          expect(result.current.connectionAttempts).toBeGreaterThan(1);
        },
        { timeout: 500 }
      );
    });

    it('should limit reconnection attempts', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          reconnectInterval: 50,
          maxReconnectAttempts: 3,
        })
      );

      // Simulate repeated connection failures
      for (let i = 0; i < 5; i++) {
        act(() => {
          mockWebSocketInstance.simulateClose(1006, 'Connection failed');
        });
        await new Promise(resolve => setTimeout(resolve, 60));
      }

      await waitFor(() => {
        expect(result.current.connectionAttempts).toBeLessThanOrEqual(3);
        expect(result.current.error?.message).toContain(
          'Max reconnect attempts'
        );
      });
    });

    it('should clear error when reconnection succeeds', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          reconnectInterval: 100,
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      // Simulate connection loss
      act(() => {
        mockWebSocketInstance.simulateClose(1006, 'Connection lost');
      });

      await waitFor(() => {
        expect(result.current.error).not.toBeNull();
      });

      // Simulate successful reconnection
      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('Configuration and Customization', () => {
    it('should use custom WebSocket URL', async () => {
      const customUrl = 'ws://custom-server:8080/metrics';

      renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          websocketUrl: customUrl,
        })
      );

      expect(global.WebSocket).toHaveBeenCalledWith(customUrl);
    });

    it('should respect custom reconnect interval', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          reconnectInterval: 200,
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      const startTime = Date.now();

      act(() => {
        mockWebSocketInstance.simulateClose(1006, 'Connection lost');
      });

      await waitFor(() => {
        expect(result.current.connectionAttempts).toBeGreaterThan(1);
      });

      const reconnectTime = Date.now() - startTime;
      expect(reconnectTime).toBeGreaterThanOrEqual(200);
    });

    it('should handle custom message validation', async () => {
      const customValidator = vi.fn().mockReturnValue(true);

      const { result } = renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          validateMessage: customValidator,
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      act(() => {
        mockWebSocketInstance.simulateMessage(mockSystemMetrics);
      });

      await waitFor(() => {
        expect(customValidator).toHaveBeenCalledWith(mockSystemMetrics);
      });
    });
  });

  describe('Performance and Resource Management', () => {
    it('should not accumulate event listeners on reconnection', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          reconnectInterval: 50,
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      const initialListenerCount = mockWebSocketInstance.eventListeners.size;

      // Force multiple reconnections
      for (let i = 0; i < 3; i++) {
        act(() => {
          mockWebSocketInstance.simulateClose(1006, 'Connection lost');
        });
        await waitFor(() => {
          expect(result.current.isConnected).toBe(true);
        });
      }

      // Should not have accumulated listeners
      expect(mockWebSocketInstance.eventListeners.size).toBeLessThanOrEqual(
        initialListenerCount + 1
      );
    });

    it('should handle high-frequency messages without memory leaks', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({ autoConnect: true })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      // Send many messages rapidly
      for (let i = 0; i < 100; i++) {
        act(() => {
          mockWebSocketInstance.simulateMessage({
            ...mockSystemMetrics,
            timestamp: Date.now() + i,
          });
        });
      }

      await waitFor(() => {
        expect(result.current.metrics?.timestamp).toBeGreaterThan(
          mockSystemMetrics.timestamp
        );
      });

      // Should not crash or accumulate excessive state
      expect(result.current.metrics).toBeDefined();
    });

    it('should throttle rapid reconnection attempts', async () => {
      const { result } = renderHook(() =>
        useBackendMetrics({
          autoConnect: true,
          reconnectInterval: 1000, // 1 second interval
        })
      );

      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });

      const startTime = Date.now();

      // Trigger multiple rapid disconnections
      for (let i = 0; i < 5; i++) {
        act(() => {
          mockWebSocketInstance.simulateClose(1006, 'Connection lost');
        });
      }

      // Should not attempt reconnection more frequently than the interval
      await new Promise(resolve => setTimeout(resolve, 500));

      const elapsedTime = Date.now() - startTime;
      expect(result.current.connectionAttempts).toBeLessThan(5);
      expect(elapsedTime).toBeLessThan(1000);
    });
  });
});
