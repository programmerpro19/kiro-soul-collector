/**
 * Enhanced Connection Status Component Tests
 *
 * Tests for connection status logic, state derivation, and component rendering
 * to ensure proper handling of different connection states and data freshness.
 */

import { render, screen } from '@testing-library/react';
import React from 'react';
import { ThemeProvider } from '../themes';
import {
  EnhancedConnectionStatus,
  useEnhancedConnectionStatus,
  type EnhancedConnectionStatusProps,
} from './EnhancedConnectionStatus';

// Mock theme provider for tests
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

describe('EnhancedConnectionStatus', () => {
  const defaultProps: EnhancedConnectionStatusProps = {
    isConnected: false,
    isConnecting: false,
    isFailed: false,
    lastDataUpdate: null,
    error: null,
  };

  describe('Connection State Logic', () => {
    it('should show error state when error is present', () => {
      const error = new Error('Connection failed');
      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            error={error}
            isConnected={true}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'error'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent(
        'Connection failed'
      );
    });

    it('should show error state when isFailed is true', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isFailed={true}
            isConnected={true}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'error'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent(
        'Connection failed'
      );
    });

    it('should show connecting state when isConnecting is true', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus {...defaultProps} isConnecting={true} />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'connecting'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent(
        'Connecting...'
      );
    });

    it('should show offline state when not connected', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus {...defaultProps} isConnected={false} />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'offline'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent(
        'Server offline'
      );
    });

    it('should show connected-no-data when connected but no data received', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={null}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'connected-no-data'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent(
        'Connected - No data'
      );
    });

    it('should show online when connected with fresh data', () => {
      const recentTimestamp = Date.now() - 2000; // 2 seconds ago

      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={recentTimestamp}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'online'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent('Online');
      expect(screen.getByTestId('last-update-text')).toBeInTheDocument();
    });

    it('should show connected-no-data when data is stale', () => {
      const staleTimestamp = Date.now() - 10000; // 10 seconds ago (beyond 5s threshold)

      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={staleTimestamp}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'connected-no-data'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent(
        'Connected - No data'
      );
      expect(screen.getByTestId('last-update-text')).toBeInTheDocument();
    });

    it('should respect custom data freshness threshold', () => {
      const timestamp = Date.now() - 8000; // 8 seconds ago

      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={timestamp}
            dataFreshnessThreshold={10000} // 10 second threshold
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'online'
      );
      expect(screen.getByTestId('status-text')).toHaveTextContent('Online');
    });
  });

  describe('Time Formatting', () => {
    it('should format recent timestamps as "just now"', () => {
      const recentTimestamp = Date.now() - 500; // 500ms ago

      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={recentTimestamp}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('last-update-text')).toHaveTextContent(
        'just now'
      );
    });

    it('should format seconds correctly', () => {
      const timestamp = Date.now() - 3000; // 3 seconds ago

      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={timestamp}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('last-update-text')).toHaveTextContent(
        '3s ago'
      );
    });

    it('should format minutes correctly', () => {
      const timestamp = Date.now() - 120000; // 2 minutes ago

      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={timestamp}
            dataFreshnessThreshold={0} // Show stale data
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('last-update-text')).toHaveTextContent(
        '2m ago'
      );
    });

    it('should format hours correctly', () => {
      const timestamp = Date.now() - 7200000; // 2 hours ago

      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnected={true}
            lastDataUpdate={timestamp}
            dataFreshnessThreshold={0} // Show stale data
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('last-update-text')).toHaveTextContent(
        '2h ago'
      );
    });
  });

  describe('State Priority', () => {
    it('should prioritize error over connecting', () => {
      const error = new Error('Test error');
      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            error={error}
            isConnecting={true}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'error'
      );
    });

    it('should prioritize error over connected', () => {
      const error = new Error('Test error');
      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            error={error}
            isConnected={true}
            lastDataUpdate={Date.now()}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'error'
      );
    });

    it('should prioritize connecting over offline', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            isConnecting={true}
            isConnected={false}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveAttribute(
        'data-status',
        'connecting'
      );
    });
  });

  describe('useEnhancedConnectionStatus Hook', () => {
    const TestHookComponent: React.FC<
      EnhancedConnectionStatusProps
    > = props => {
      const state = useEnhancedConnectionStatus(props);
      return (
        <div data-testid="hook-result">
          <span data-testid="hook-status">{state.status}</span>
          <span data-testid="hook-display-text">{state.displayText}</span>
          <span data-testid="hook-indicator">{state.indicator}</span>
          {state.lastUpdateText && (
            <span data-testid="hook-last-update">{state.lastUpdateText}</span>
          )}
        </div>
      );
    };

    it('should return correct state for online status', () => {
      const recentTimestamp = Date.now() - 2000;

      render(
        <TestHookComponent
          {...defaultProps}
          isConnected={true}
          lastDataUpdate={recentTimestamp}
        />
      );

      expect(screen.getByTestId('hook-status')).toHaveTextContent('online');
      expect(screen.getByTestId('hook-display-text')).toHaveTextContent(
        'Online'
      );
      expect(screen.getByTestId('hook-indicator')).toHaveTextContent('green');
      expect(screen.getByTestId('hook-last-update')).toBeInTheDocument();
    });

    it('should return correct state for error status', () => {
      const error = new Error('Test error');

      render(<TestHookComponent {...defaultProps} error={error} />);

      expect(screen.getByTestId('hook-status')).toHaveTextContent('error');
      expect(screen.getByTestId('hook-display-text')).toHaveTextContent(
        'Test error'
      );
      expect(screen.getByTestId('hook-indicator')).toHaveTextContent('red');
    });
  });

  describe('Component Rendering', () => {
    it('should render with custom className', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus
            {...defaultProps}
            className="custom-class"
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('enhanced-connection-status')).toHaveClass(
        'custom-class'
      );
    });

    it('should render status indicator', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByTestId('status-indicator')).toBeInTheDocument();
    });

    it('should not render last update text when not available', () => {
      render(
        <TestWrapper>
          <EnhancedConnectionStatus {...defaultProps} isConnected={true} />
        </TestWrapper>
      );

      expect(screen.queryByTestId('last-update-text')).not.toBeInTheDocument();
    });
  });
});
