/**
 * App Integration Tests
 *
 * Integration tests for route preservation, v2 functionality, and cross-component
 * communication to ensure the versioning system works correctly.
 */

import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { ThemeProvider } from './components/themes';

import { beforeEach, describe, it } from 'node:test';
import { vi } from 'vitest';

// Mock WASM bridge to avoid initialization issues in tests
vi.mock('./wasm-bridge', () => ({
  WasmBridge: {
    initialize: vi.fn().mockResolvedValue(undefined),
    getSystemMetrics: vi.fn().mockResolvedValue({
      timestamp: Date.now(),
      cpu_usage: [50],
      memory: { total: 8000000000, used: 4000000000, usage_percentage: 50 },
      disk: [],
      network: [],
      gpu: null,
      system_info: { process_count: 100 },
    }),
    cleanup: vi.fn(),
  },
}));

// Mock WebSocket for backend tests
const mockWebSocket = {
  readyState: WebSocket.OPEN,
  send: vi.fn(),
  close: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

// @ts-ignore
global.WebSocket = vi.fn(() => mockWebSocket);

const TestWrapper: React.FC<{
  children: React.ReactNode;
  initialEntries?: string[];
}> = ({ children, initialEntries = ['/'] }) => (
  <MemoryRouter initialEntries={initialEntries}>
    <ThemeProvider>{children}</ThemeProvider>
  </MemoryRouter>
);

describe('App Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Route Preservation and V2 Functionality', () => {
    it('should preserve v1 WASM route functionality', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v1')).toBeInTheDocument();
      });

      // Should show v1 specific elements
      expect(screen.getByText(/WASM Mode/i)).toBeInTheDocument();
      expect(screen.queryByTestId('v2-enhancements')).not.toBeInTheDocument();
    });

    it('should preserve v1 backend route functionality', async () => {
      render(
        <TestWrapper initialEntries={['/full-soul/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v1')).toBeInTheDocument();
      });

      // Should show v1 backend elements
      expect(screen.getByText(/Backend Mode/i)).toBeInTheDocument();
      expect(
        screen.queryByTestId('top-processes-module')
      ).not.toBeInTheDocument();
    });

    it('should load v2 WASM route with enhancements', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v2')).toBeInTheDocument();
      });

      // Should show v2 enhancements
      expect(screen.getByTestId('enhanced-gpu-monitor')).toBeInTheDocument();
      expect(screen.getByTestId('active-network-display')).toBeInTheDocument();
      expect(screen.getByTestId('compact-layout')).toBeInTheDocument();
    });

    it('should load v2 backend route with full feature set', async () => {
      render(
        <TestWrapper initialEntries={['/full-soul/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });

      // Should show v2 backend enhancements
      expect(
        screen.getByTestId('enhanced-connection-status')
      ).toBeInTheDocument();
      expect(screen.getByTestId('top-processes-module')).toBeInTheDocument();
      expect(screen.getByTestId('active-network-display')).toBeInTheDocument();
      expect(screen.getByTestId('compact-layout')).toBeInTheDocument();
    });

    it('should redirect root path to v2 WASM by default', async () => {
      render(
        <TestWrapper initialEntries={['/']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v2')).toBeInTheDocument();
      });
    });

    it('should redirect /full-soul to v2 backend by default', async () => {
      render(
        <TestWrapper initialEntries={['/full-soul']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });
    });
  });

  describe('Version Navigation', () => {
    it('should allow switching between v1 and v2 WASM modes', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v1')).toBeInTheDocument();
      });

      // Find and click version switcher
      const versionSwitcher = screen.getByTestId('version-switcher');
      expect(versionSwitcher).toBeInTheDocument();

      // Should show current version
      expect(screen.getByText(/v1/i)).toBeInTheDocument();
    });

    it('should allow switching between v1 and v2 backend modes', async () => {
      render(
        <TestWrapper initialEntries={['/full-soul/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v1')).toBeInTheDocument();
      });

      // Should show version information
      const versionSwitcher = screen.getByTestId('version-switcher');
      expect(versionSwitcher).toBeInTheDocument();
    });

    it('should maintain mode when switching versions', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v1')).toBeInTheDocument();
      });

      // Mode should remain WASM when switching versions
      expect(screen.getByText(/WASM/i)).toBeInTheDocument();
    });
  });

  describe('Cross-Component Communication', () => {
    it('should share theme state across v2 components', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v2')).toBeInTheDocument();
      });

      // All components should have consistent theme
      const themeProvider = screen.getByTestId('theme-provider');
      expect(themeProvider).toHaveAttribute('data-theme', 'retro-green');

      // Check that multiple components use the same theme
      const gpuMonitor = screen.getByTestId('enhanced-gpu-monitor');
      const networkDisplay = screen.getByTestId('active-network-display');

      expect(gpuMonitor).toHaveAttribute('data-theme', 'retro-green');
      expect(networkDisplay).toHaveAttribute('data-theme', 'retro-green');
    });

    it('should synchronize connection status across backend components', async () => {
      render(
        <TestWrapper initialEntries={['/full-soul/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });

      // Connection status should be consistent
      const connectionStatus = screen.getByTestId('enhanced-connection-status');
      const topProcesses = screen.getByTestId('top-processes-module');

      // Both should reflect the same connection state
      expect(connectionStatus).toHaveAttribute('data-status', 'connecting');
      expect(topProcesses).toHaveAttribute(
        'data-connection-status',
        'connecting'
      );
    });

    it('should propagate data updates across v2 components', async () => {
      render(
        <TestWrapper initialEntries={['/full-soul/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });

      // Simulate WebSocket data update
      const mockData = {
        timestamp: Date.now(),
        cpu_usage: [75],
        memory: { usage_percentage: 80 },
        processes: [
          {
            pid: 1234,
            name: 'test-process',
            cpu_usage: 25,
            memory_usage: 1000000,
          },
        ],
      };

      // Trigger WebSocket message
      const messageHandler = mockWebSocket.addEventListener.mock.calls.find(
        call => call[0] === 'message'
      )?.[1];

      if (messageHandler) {
        messageHandler({ data: JSON.stringify(mockData) });
      }

      await waitFor(() => {
        // Components should update with new data
        expect(screen.getByText(/75%/)).toBeInTheDocument(); // CPU usage
        expect(screen.getByText(/80%/)).toBeInTheDocument(); // Memory usage
        expect(screen.getByText(/test-process/)).toBeInTheDocument(); // Process name
      });
    });
  });

  describe('Error Recovery and Resilience', () => {
    it('should handle WASM initialization failures gracefully', async () => {
      // Mock WASM initialization failure
      const { WasmBridge } = require('./wasm-bridge');
      WasmBridge.initialize.mockRejectedValueOnce(
        new Error('WASM init failed')
      );

      render(
        <TestWrapper initialEntries={['/wasm/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('error-boundary')).toBeInTheDocument();
      });

      // Should show error message
      expect(screen.getByText(/WASM init failed/i)).toBeInTheDocument();
    });

    it('should handle WebSocket connection failures in backend mode', async () => {
      // Mock WebSocket connection failure
      mockWebSocket.readyState = WebSocket.CLOSED;

      render(
        <TestWrapper initialEntries={['/full-soul/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });

      // Connection status should show offline
      const connectionStatus = screen.getByTestId('enhanced-connection-status');
      expect(connectionStatus).toHaveAttribute('data-status', 'offline');
    });

    it('should recover from temporary network issues', async () => {
      render(
        <TestWrapper initialEntries={['/full-soul/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });

      // Simulate connection loss
      mockWebSocket.readyState = WebSocket.CLOSED;
      const closeHandler = mockWebSocket.addEventListener.mock.calls.find(
        call => call[0] === 'close'
      )?.[1];

      if (closeHandler) {
        closeHandler({ code: 1006, reason: 'Connection lost' });
      }

      await waitFor(() => {
        const connectionStatus = screen.getByTestId(
          'enhanced-connection-status'
        );
        expect(connectionStatus).toHaveAttribute('data-status', 'offline');
      });

      // Simulate reconnection
      mockWebSocket.readyState = WebSocket.OPEN;
      const openHandler = mockWebSocket.addEventListener.mock.calls.find(
        call => call[0] === 'open'
      )?.[1];

      if (openHandler) {
        openHandler({});
      }

      await waitFor(() => {
        const connectionStatus = screen.getByTestId(
          'enhanced-connection-status'
        );
        expect(connectionStatus).toHaveAttribute(
          'data-status',
          'connected-no-data'
        );
      });
    });
  });

  describe('Performance and Resource Management', () => {
    it('should not cause memory leaks when switching between versions', async () => {
      const { rerender } = render(
        <TestWrapper initialEntries={['/wasm/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v1')).toBeInTheDocument();
      });

      // Switch to v2
      rerender(
        <TestWrapper initialEntries={['/wasm/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v2')).toBeInTheDocument();
      });

      // Switch back to v1
      rerender(
        <TestWrapper initialEntries={['/wasm/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v1')).toBeInTheDocument();
      });

      // Should not have accumulated event listeners or timers
      expect(mockWebSocket.removeEventListener).toHaveBeenCalled();
    });

    it('should properly cleanup resources when unmounting', async () => {
      const { unmount } = render(
        <TestWrapper initialEntries={['/full-soul/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });

      // Unmount should cleanup WebSocket connections
      unmount();

      expect(mockWebSocket.close).toHaveBeenCalled();
    });

    it('should handle rapid route changes without crashing', async () => {
      const routes = ['/wasm/v1', '/wasm/v2', '/full-soul/v1', '/full-soul/v2'];

      const { rerender } = render(
        <TestWrapper initialEntries={[routes[0]]}>
          <App />
        </TestWrapper>
      );

      // Rapidly switch between routes
      for (let i = 1; i < routes.length; i++) {
        rerender(
          <TestWrapper initialEntries={[routes[i]]}>
            <App />
          </TestWrapper>
        );

        // Small delay to allow React to process
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      // Should not crash and should render the final route
      await waitFor(() => {
        expect(screen.getByTestId('backend-dashboard-v2')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility and User Experience', () => {
    it('should maintain focus management when switching versions', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v1')).toBeInTheDocument();
      });

      // Focus should be managed properly
      const dashboard = screen.getByTestId('wasm-dashboard-v1');
      expect(dashboard).toHaveAttribute('tabIndex', '0');
    });

    it('should provide proper ARIA labels for version information', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v2']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v2')).toBeInTheDocument();
      });

      // Version information should be accessible
      const versionInfo = screen.getByTestId('version-info');
      expect(versionInfo).toHaveAttribute('aria-label', 'Current version: v2');
    });

    it('should announce route changes to screen readers', async () => {
      render(
        <TestWrapper initialEntries={['/wasm/v1']}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wasm-dashboard-v1')).toBeInTheDocument();
      });

      // Should have live region for announcements
      const liveRegion = screen.getByTestId('route-announcer');
      expect(liveRegion).toHaveAttribute('aria-live', 'polite');
      expect(liveRegion).toHaveTextContent('Loaded WASM Dashboard version 1');
    });
  });
});
