import React from 'react';
import styled from 'styled-components';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ConnectedMetricsDashboard } from './components/metrics/connected';
import { ThemeSwitcher } from './components/themes';
import { AppProvider } from './context/AppProvider';
import {
  CRTHeading,
  CRTScreen,
  CRTSubheading,
  ThemedProps,
} from './styles/styled-components';

// Main App Container with CRT Screen Effects
const AppContainer = styled(CRTScreen)<ThemedProps>`
  padding: 20px;
  position: relative;
  width: 100%;
  box-sizing: border-box;

  /* Ensure proper scrolling on smaller screens */
  @media (max-width: 768px) {
    padding: 12px;
  }

  @media (max-width: 480px) {
    padding: 8px;
  }
`;

// Header Section
const Header = styled.header<ThemedProps>`
  text-align: center;
  margin-bottom: 40px;
  position: relative;
  z-index: 2;
`;

// Theme Switcher Position
const ThemeSwitcherWrapper = styled.div`
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1000;
`;

/**
 * App Content Component (wrapped by ThemeProvider)
 */
const AppContent: React.FC = () => {
  return (
    <AppContainer data-testid="app-container">
      <ThemeSwitcherWrapper>
        <ThemeSwitcher />
      </ThemeSwitcherWrapper>

      <Header>
        <CRTHeading>SOUL COLLECTOR</CRTHeading>
        <CRTSubheading>Data-Mancy Bridge :: System Monitor</CRTSubheading>
      </Header>

      {/* Connected Metrics Dashboard with Live Data */}
      <ConnectedMetricsDashboard />
    </AppContainer>
  );
};

/**
 * Main App Component with All Providers and Error Boundary
 */
function App() {
  const handleError = (error: Error, errorInfo: React.ErrorInfo) => {
    // Log error to console for development
    console.error('App Error Boundary caught error:', error, errorInfo);

    // Report to global error handler if available
    if (typeof window !== 'undefined' && (window as any).reportError) {
      (window as any).reportError({
        type: 'AppError',
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      });
    }
  };

  return (
    <ErrorBoundary
      onError={handleError}
      resetOnPropsChange={true}
      resetKeys={[]}
    >
      <AppProvider>
        <ErrorBoundary onError={handleError} resetOnPropsChange={true}>
          <AppContent />
        </ErrorBoundary>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
