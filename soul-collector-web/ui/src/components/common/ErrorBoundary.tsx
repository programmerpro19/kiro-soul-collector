/**
 * Error Boundary Component with Theme-Aware CRT Styling
 *
 * Provides comprehensive error handling with fallback UI that maintains
 * the retro-CRT aesthetic and theme consistency.
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import styled from 'styled-components';
import { ThemeConfig } from '../../styles/themes';

// Error boundary props
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  resetOnPropsChange?: boolean;
  resetKeys?: Array<string | number>;
}

// Error boundary state
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
}

// Styled components for error display with CRT theming
const ErrorContainer = styled.div<{ theme: ThemeConfig }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  padding: 40px 20px;
  background: ${props => props.theme.colors.background};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  border: 2px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;
  position: relative;
  overflow: hidden;

  /* CRT scanlines effect */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      transparent 50%,
      ${props => props.theme.colors.scanline} 50%
    );
    background-size: 100% 4px;
    pointer-events: none;
    opacity: ${props => props.theme.effects.scanlineOpacity};
    z-index: 1;
  }

  /* Screen flicker animation */
  animation: screen-flicker ${props => props.theme.effects.flickerRate}s
    infinite;

  @keyframes screen-flicker {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.98;
    }
  }
`;

const ErrorContent = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  z-index: 2;
  text-align: center;
  max-width: 600px;
`;

const ErrorTitle = styled.h1<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.large};
  color: #ff4444;
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin-bottom: 20px;
  letter-spacing: ${props => props.theme.typography.letterSpacing};

  /* Glitch effect for error title */
  animation: error-glitch 2s ease-in-out infinite;

  @keyframes error-glitch {
    0%,
    90%,
    100% {
      transform: translate(0);
    }
    10% {
      transform: translate(-2px, 2px);
    }
    20% {
      transform: translate(2px, -2px);
    }
    30% {
      transform: translate(-2px, -2px);
    }
    40% {
      transform: translate(2px, 2px);
    }
    50% {
      transform: translate(-2px, 2px);
    }
    60% {
      transform: translate(2px, -2px);
    }
    70% {
      transform: translate(-2px, -2px);
    }
    80% {
      transform: translate(2px, 2px);
    }
  }
`;

const ErrorMessage = styled.p<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.medium};
  color: ${props => props.theme.colors.primary};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin-bottom: 30px;
  line-height: 1.6;
  letter-spacing: ${props => props.theme.typography.letterSpacing};
`;

const ErrorDetails = styled.details<{ theme: ThemeConfig }>`
  margin-top: 20px;
  padding: 15px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;
  color: ${props => props.theme.colors.secondary};
  font-family: 'Courier New', monospace;
  font-size: 12px;
  text-align: left;
  max-width: 100%;
  overflow-x: auto;

  summary {
    cursor: pointer;
    color: ${props => props.theme.colors.accent};
    margin-bottom: 10px;

    &:hover {
      text-shadow: ${props => props.theme.effects.phosphorGlow};
    }
  }

  pre {
    white-space: pre-wrap;
    word-break: break-word;
    margin: 0;
    padding: 10px 0;
  }
`;

const ErrorActions = styled.div`
  display: flex;
  gap: 20px;
  justify-content: center;
  margin-top: 30px;
`;

const ErrorButton = styled.button<{
  theme: ThemeConfig;
  variant?: 'primary' | 'secondary';
}>`
  background: transparent;
  border: 2px solid
    ${props =>
      props.variant === 'primary'
        ? props.theme.colors.primary
        : props.theme.colors.secondary};
  color: ${props =>
    props.variant === 'primary'
      ? props.theme.colors.primary
      : props.theme.colors.secondary};
  padding: 12px 24px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  text-transform: uppercase;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 10px ${props => props.theme.colors.glow};
    text-shadow: ${props => props.theme.effects.phosphorGlow};

    /* Glitch effect on hover */
    animation: button-glitch 0.3s ease-in-out;
  }

  &:focus {
    outline: 1px solid ${props => props.theme.colors.accent};
    outline-offset: 2px;
  }

  @keyframes button-glitch {
    0% {
      transform: translate(0);
    }
    20% {
      transform: translate(-1px, 1px);
    }
    40% {
      transform: translate(-1px, -1px);
    }
    60% {
      transform: translate(1px, 1px);
    }
    80% {
      transform: translate(1px, -1px);
    }
    100% {
      transform: translate(0);
    }
  }
`;

const ErrorId = styled.div<{ theme: ThemeConfig }>`
  margin-top: 20px;
  font-size: 10px;
  color: ${props => props.theme.colors.secondary};
  opacity: 0.7;
  font-family: 'Courier New', monospace;
`;

/**
 * Generate unique error ID for tracking
 */
const generateErrorId = (): string => {
  return `ERR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`.toUpperCase();
};

/**
 * Error Boundary Component
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  private resetTimeoutId: number | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
      errorId: generateErrorId(),
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      error,
      errorInfo,
      errorId: generateErrorId(),
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Log error for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Report error to monitoring service (if available)
    this.reportError(error, errorInfo);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    const { resetOnPropsChange, resetKeys } = this.props;
    const { hasError } = this.state;

    // Reset error state if resetKeys changed
    if (hasError && resetOnPropsChange && resetKeys) {
      const prevResetKeys = prevProps.resetKeys || [];
      const hasResetKeyChanged = resetKeys.some(
        (key, index) => key !== prevResetKeys[index]
      );

      if (hasResetKeyChanged) {
        this.resetErrorBoundary();
      }
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }
  }

  private reportError = (error: Error, errorInfo: ErrorInfo) => {
    // Report to global error handler if available
    if (typeof window !== 'undefined' && (window as any).reportError) {
      (window as any).reportError({
        type: 'ReactError',
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        errorId: this.state.errorId,
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      });
    }
  };

  private resetErrorBoundary = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
    });
  };

  private handleRetry = () => {
    this.resetErrorBoundary();
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleReportIssue = () => {
    const { error, errorInfo, errorId } = this.state;
    const issueBody = encodeURIComponent(
      `
**Error ID:** ${errorId}

**Error Message:** ${error?.message || 'Unknown error'}

**Stack Trace:**
\`\`\`
${error?.stack || 'No stack trace available'}
\`\`\`

**Component Stack:**
\`\`\`
${errorInfo?.componentStack || 'No component stack available'}
\`\`\`

**Browser:** ${navigator.userAgent}
**URL:** ${window.location.href}
**Timestamp:** ${new Date().toISOString()}
    `.trim()
    );

    const issueUrl = `https://github.com/your-org/frankenstein-soul-collector/issues/new?title=Error%20Report%20${errorId}&body=${issueBody}`;
    window.open(issueUrl, '_blank');
  };

  render() {
    const { hasError, error, errorInfo, errorId } = this.state;
    const { children, fallback } = this.props;

    if (hasError) {
      // Use custom fallback if provided
      if (fallback) {
        return fallback;
      }

      // Default theme-aware error UI
      return (
        <ErrorContainer>
          <ErrorContent>
            <ErrorTitle>SYSTEM ERROR</ErrorTitle>
            <ErrorMessage>
              The Soul Collector has encountered a critical error and needs to
              restart.
              {error?.message && (
                <>
                  <br />
                  <br />
                  <strong>Error:</strong> {error.message}
                </>
              )}
            </ErrorMessage>

            <ErrorActions>
              <ErrorButton variant="primary" onClick={this.handleRetry}>
                Retry
              </ErrorButton>
              <ErrorButton variant="secondary" onClick={this.handleReload}>
                Reload Page
              </ErrorButton>
              <ErrorButton variant="secondary" onClick={this.handleReportIssue}>
                Report Issue
              </ErrorButton>
            </ErrorActions>

            {(error || errorInfo) && (
              <ErrorDetails>
                <summary>Technical Details</summary>
                {error && (
                  <div>
                    <strong>Error:</strong>
                    <pre>{error.toString()}</pre>
                    {error.stack && (
                      <>
                        <strong>Stack Trace:</strong>
                        <pre>{error.stack}</pre>
                      </>
                    )}
                  </div>
                )}
                {errorInfo && (
                  <div>
                    <strong>Component Stack:</strong>
                    <pre>{errorInfo.componentStack}</pre>
                  </div>
                )}
              </ErrorDetails>
            )}

            <ErrorId>Error ID: {errorId}</ErrorId>
          </ErrorContent>
        </ErrorContainer>
      );
    }

    return children;
  }
}

/**
 * Hook for using error boundary functionality
 */
export const useErrorHandler = () => {
  const [error, setError] = React.useState<Error | null>(null);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  const captureError = React.useCallback((error: Error) => {
    setError(error);
  }, []);

  React.useEffect(() => {
    if (error) {
      throw error;
    }
  }, [error]);

  return { captureError, resetError };
};

/**
 * Higher-order component for wrapping components with error boundary
 */
export const withErrorBoundary = <P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) => {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  return WrappedComponent;
};
