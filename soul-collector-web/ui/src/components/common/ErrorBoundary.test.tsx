/**
 * Tests for ErrorBoundary Component
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { ThemeProvider } from 'styled-components';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ErrorBoundary,
  useErrorHandler,
  withErrorBoundary,
} from './ErrorBoundary';

// Mock theme for testing
const mockTheme = {
  colors: {
    primary: '#00ff41',
    secondary: '#008f11',
    background: '#000000',
    text: '#00cc00',
    accent: '#00ff88',
    warning: '#ffff00',
    error: '#ff4444',
    glow: '#00ff4180',
    scanline: '#00ff4120',
  },
  effects: {
    glitchIntensity: 0.3,
    scanlineOpacity: 0.1,
    phosphorGlow: '0 0 10px #00ff41',
    flickerRate: 0.02,
  },
  typography: {
    fontFamily: '"Courier New", "Monaco", monospace',
    fontSize: { small: '12px', medium: '14px', large: '16px' },
    letterSpacing: '0.5px',
  },
  spacing: {
    v1: {
      small: '8px',
      medium: '16px',
      large: '24px',
      componentGap: '16px',
      cardPadding: '20px',
    },
    v2: {
      small: '6px',
      medium: '12px',
      large: '18px',
      componentGap: '12px',
      cardPadding: '14px',
    },
  },
};

const renderWithTheme = (component: React.ReactElement) => {
  return render(<ThemeProvider theme={mockTheme}>{component}</ThemeProvider>);
};

// Test component that throws an error
const ThrowError: React.FC<{
  shouldThrow?: boolean;
  errorMessage?: string;
}> = ({ shouldThrow = false, errorMessage = 'Test error' }) => {
  if (shouldThrow) {
    throw new Error(errorMessage);
  }
  return <div>No error</div>;
};

// Test component for useErrorHandler hook
const ErrorHandlerTest: React.FC<{ triggerError?: boolean }> = ({
  triggerError = false,
}) => {
  const { captureError, resetError } = useErrorHandler();

  React.useEffect(() => {
    if (triggerError) {
      captureError(new Error('Hook error'));
    }
  }, [triggerError, captureError]);

  return (
    <div>
      <button onClick={() => captureError(new Error('Button error'))}>
        Trigger Error
      </button>
      <button onClick={resetError}>Reset Error</button>
      <span>Hook component</span>
    </div>
  );
};

describe('ErrorBoundary Component', () => {
  let consoleErrorSpy: any;
  let mockOnError: any;

  beforeEach(() => {
    // Suppress console.error for error boundary tests
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockOnError = vi.fn();

    // Mock window.open for report issue functionality
    Object.defineProperty(window, 'open', {
      writable: true,
      value: vi.fn(),
    });

    // Mock window.location.reload
    delete (window as any).location;
    (window as any).location = { reload: vi.fn() };
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.clearAllMocks();
  });

  it('renders children when there is no error', () => {
    renderWithTheme(
      <ErrorBoundary>
        <div>Test content</div>
      </ErrorBoundary>
    );

    expect(screen.getByText('Test content')).toBeInTheDocument();
  });

  it('renders error UI when child component throws', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} errorMessage="Component crashed" />
      </ErrorBoundary>
    );

    expect(screen.getByText('SYSTEM ERROR')).toBeInTheDocument();
    expect(
      screen.getByText(/The Soul Collector has encountered a critical error/)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Component crashed/)).toHaveLength(3); // Error message, error details, and stack trace
  });

  it('calls onError callback when error occurs', () => {
    renderWithTheme(
      <ErrorBoundary onError={mockOnError}>
        <ThrowError shouldThrow={true} errorMessage="Callback test error" />
      </ErrorBoundary>
    );

    expect(mockOnError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        componentStack: expect.any(String),
      })
    );
  });

  it('displays error details in expandable section', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} errorMessage="Detailed error" />
      </ErrorBoundary>
    );

    const detailsElement = screen.getByText('Technical Details');
    expect(detailsElement).toBeInTheDocument();

    // Click to expand details
    fireEvent.click(detailsElement);
    expect(screen.getAllByText(/Error:/)).toHaveLength(4); // Error label appears in main display and twice in details section
  });

  it('generates unique error ID', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    const errorIdElement = screen.getByText(/Error ID: ERR_/);
    expect(errorIdElement).toBeInTheDocument();

    const errorIdText = errorIdElement.textContent;
    expect(errorIdText).toMatch(/Error ID: ERR_\d+_[A-Z0-9]+/);
  });

  it('handles retry button click', () => {
    // Create a component that can be controlled externally
    let shouldThrow = true;
    const ControllableComponent = () => {
      if (shouldThrow) {
        throw new Error('Test error');
      }
      return <div>No error</div>;
    };

    renderWithTheme(
      <ErrorBoundary>
        <ControllableComponent />
      </ErrorBoundary>
    );

    expect(screen.getByText('SYSTEM ERROR')).toBeInTheDocument();

    // Change the component to not throw
    shouldThrow = false;

    const retryButton = screen.getByText('Retry');
    fireEvent.click(retryButton);

    // The error boundary should reset and re-render the component
    expect(screen.getByText('No error')).toBeInTheDocument();
  });

  it('handles reload button click', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    const reloadButton = screen.getByText('Reload Page');
    fireEvent.click(reloadButton);

    expect(window.location.reload).toHaveBeenCalled();
  });

  it('handles report issue button click', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} errorMessage="Report test error" />
      </ErrorBoundary>
    );

    const reportButton = screen.getByText('Report Issue');
    fireEvent.click(reportButton);

    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('github.com'),
      '_blank'
    );
  });

  it('resets error boundary on prop changes when resetOnPropsChange is true', () => {
    let resetKey = 'initial';

    const { rerender } = renderWithTheme(
      <ErrorBoundary resetOnPropsChange={true} resetKeys={[resetKey]}>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText('SYSTEM ERROR')).toBeInTheDocument();

    // Change reset key
    resetKey = 'changed';
    rerender(
      <ThemeProvider theme={mockTheme}>
        <ErrorBoundary resetOnPropsChange={true} resetKeys={[resetKey]}>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>
      </ThemeProvider>
    );

    expect(screen.getByText('No error')).toBeInTheDocument();
  });

  it('renders custom fallback when provided', () => {
    const customFallback = <div>Custom error message</div>;

    renderWithTheme(
      <ErrorBoundary fallback={customFallback}>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Custom error message')).toBeInTheDocument();
    expect(screen.queryByText('SYSTEM ERROR')).not.toBeInTheDocument();
  });

  it('applies theme styling to error UI', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    const errorTitle = screen.getByText('SYSTEM ERROR');
    expect(errorTitle).toBeInTheDocument();

    // The component should have theme-aware styling
    const container = errorTitle.closest('div');
    expect(container).toBeInTheDocument();
  });

  it('reports error to global error handler when available', () => {
    const mockReportError = vi.fn();
    (window as any).reportError = mockReportError;

    renderWithTheme(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} errorMessage="Global report test" />
      </ErrorBoundary>
    );

    expect(mockReportError).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'ReactError',
        message: 'Global report test',
        errorId: expect.any(String),
        timestamp: expect.any(Number),
      })
    );

    delete (window as any).reportError;
  });
});

describe('useErrorHandler Hook', () => {
  let consoleErrorSpy: any;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('provides captureError and resetError functions', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ErrorHandlerTest />
      </ErrorBoundary>
    );

    expect(screen.getByText('Hook component')).toBeInTheDocument();
    expect(screen.getByText('Trigger Error')).toBeInTheDocument();
    expect(screen.getByText('Reset Error')).toBeInTheDocument();
  });

  it('triggers error boundary when captureError is called', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ErrorHandlerTest />
      </ErrorBoundary>
    );

    const triggerButton = screen.getByText('Trigger Error');
    fireEvent.click(triggerButton);

    expect(screen.getByText('SYSTEM ERROR')).toBeInTheDocument();
    expect(screen.getAllByText(/Button error/)).toHaveLength(3); // Error message, error details, and stack trace
  });

  it('triggers error boundary on effect when triggerError prop is true', () => {
    renderWithTheme(
      <ErrorBoundary>
        <ErrorHandlerTest triggerError={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText('SYSTEM ERROR')).toBeInTheDocument();
    expect(screen.getAllByText(/Hook error/)).toHaveLength(3); // Error message, error details, and stack trace
  });
});

describe('withErrorBoundary HOC', () => {
  let consoleErrorSpy: any;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('wraps component with error boundary', () => {
    const WrappedComponent = withErrorBoundary(ThrowError);

    renderWithTheme(<WrappedComponent shouldThrow={false} />);

    expect(screen.getByText('No error')).toBeInTheDocument();
  });

  it('catches errors in wrapped component', () => {
    const WrappedComponent = withErrorBoundary(ThrowError);

    renderWithTheme(
      <WrappedComponent shouldThrow={true} errorMessage="HOC error" />
    );

    expect(screen.getByText('SYSTEM ERROR')).toBeInTheDocument();
    expect(screen.getAllByText(/HOC error/)).toHaveLength(3); // Error message, error details, and stack trace
  });

  it('passes through error boundary props', () => {
    const mockOnError = vi.fn();
    const WrappedComponent = withErrorBoundary(ThrowError, {
      onError: mockOnError,
    });

    renderWithTheme(<WrappedComponent shouldThrow={true} />);

    expect(mockOnError).toHaveBeenCalled();
  });

  it('sets correct display name', () => {
    const TestComponent = () => <div>Test</div>;
    TestComponent.displayName = 'TestComponent';

    const WrappedComponent = withErrorBoundary(TestComponent);

    expect(WrappedComponent.displayName).toBe(
      'withErrorBoundary(TestComponent)'
    );
  });

  it('handles component without display name', () => {
    const TestComponent = () => <div>Test</div>;
    const WrappedComponent = withErrorBoundary(TestComponent);

    expect(WrappedComponent.displayName).toBe(
      'withErrorBoundary(TestComponent)'
    );
  });
});
