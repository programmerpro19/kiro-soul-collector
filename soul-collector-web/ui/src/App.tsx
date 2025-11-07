import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import styled from 'styled-components';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import {
  BackendDashboard,
  ConnectedMetricsDashboard,
} from './components/metrics/connected';
import { ThemeSwitcher, useTheme } from './components/themes';
import { AppProvider } from './context/AppProvider';
import { useBackendMetrics } from './hooks/useBackendMetrics';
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

// Mode indicator badge with navigation
const ModeIndicatorContainer = styled.div`
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ModeIndicator = styled.div<ThemedProps & { mode: 'wasm' | 'backend' }>`
  padding: 8px 16px;
  background: ${props =>
    props.mode === 'wasm' ? 'rgba(255, 165, 0, 0.2)' : 'rgba(0, 255, 65, 0.2)'};
  border: 1px solid
    ${props => (props.mode === 'wasm' ? '#ffa500' : props.theme.colors.primary)};
  border-radius: 4px;
  color: ${props =>
    props.mode === 'wasm' ? '#ffa500' : props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: 8px;

  &::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${props =>
      props.mode === 'wasm' ? '#ffa500' : props.theme.colors.primary};
    animation: ${props =>
      props.mode === 'backend' ? 'pulse 2s infinite' : 'none'};
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.3;
    }
  }
`;

const ModeNavigation = styled.div<ThemedProps>`
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;
  padding: 8px;
`;

const ModeNavLink = styled.a<ThemedProps & { $active?: boolean }>`
  display: block;
  padding: 6px 12px;
  color: ${props =>
    props.$active ? props.theme.colors.accent : props.theme.colors.secondary};
  text-decoration: none;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: 11px;
  letter-spacing: 0.5px;
  border: 1px solid
    ${props =>
      props.$active ? props.theme.colors.accent : props.theme.colors.secondary};
  border-radius: 2px;
  background: ${props =>
    props.$active ? `${props.theme.colors.accent}10` : 'transparent'};
  transition: all 0.2s ease;
  cursor: pointer;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }
`;

const ConnectionStatus = styled.div<
  ThemedProps & { $status: 'connected' | 'disconnected' | 'connecting' }
>`
  padding: 4px 8px;
  font-size: 10px;
  color: ${props => {
    switch (props.$status) {
      case 'connected':
        return '#00ff00';
      case 'connecting':
        return '#ffff00';
      case 'disconnected':
        return '#ff4444';
      default:
        return props.theme.colors.secondary;
    }
  }};
  border-top: 1px solid ${props => props.theme.colors.secondary};
  margin-top: 4px;
  padding-top: 8px;
  display: flex;
  align-items: center;
  gap: 6px;

  &::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    animation: ${props =>
      props.$status === 'connecting' ? 'pulse 1s infinite' : 'none'};
  }
`;

/**
 * WASM Mode Dashboard (existing functionality at /)
 */
const WasmDashboard: React.FC = () => {
  const { themeConfig } = useTheme();

  return (
    <AppContainer data-testid="wasm-dashboard">
      <ModeIndicatorContainer>
        <ModeIndicator mode="wasm" theme={themeConfig}>
          WASM MODE
        </ModeIndicator>
        <ModeNavigation theme={themeConfig}>
          <ModeNavLink href="/" $active={true} theme={themeConfig}>
            ▸ WASM Mode
          </ModeNavLink>
          <ModeNavLink href="/full-soul" $active={false} theme={themeConfig}>
            ▸ Backend Mode
          </ModeNavLink>
          <ConnectionStatus $status="connected" theme={themeConfig}>
            Browser-based
          </ConnectionStatus>
        </ModeNavigation>
      </ModeIndicatorContainer>

      <ThemeSwitcherWrapper>
        <ThemeSwitcher />
      </ThemeSwitcherWrapper>

      <Header>
        <CRTHeading>SOUL COLLECTOR</CRTHeading>
        <CRTSubheading>Data-Mancy Bridge :: System Monitor</CRTSubheading>
      </Header>

      {/* Connected Metrics Dashboard with WASM Data */}
      <ConnectedMetricsDashboard />
    </AppContainer>
  );
};

/**
 * Backend Mode Dashboard (new functionality at /full-soul)
 * Connected to backend WebSocket/API for full native system access
 */
const BackendDashboardRoute: React.FC = () => {
  const { themeConfig } = useTheme();
  const { isConnected, isConnecting } = useBackendMetrics({
    autoConnect: false,
  });

  const getConnectionStatus = ():
    | 'connected'
    | 'disconnected'
    | 'connecting' => {
    if (isConnected) return 'connected';
    if (isConnecting) return 'connecting';
    return 'disconnected';
  };

  const getConnectionText = (): string => {
    if (isConnected) return 'Server connected';
    if (isConnecting) return 'Connecting...';
    return 'Server offline';
  };

  return (
    <AppContainer data-testid="backend-dashboard">
      <ModeIndicatorContainer>
        <ModeIndicator mode="backend" theme={themeConfig}>
          BACKEND MODE
        </ModeIndicator>
        <ModeNavigation theme={themeConfig}>
          <ModeNavLink href="/" $active={false} theme={themeConfig}>
            ▸ WASM Mode
          </ModeNavLink>
          <ModeNavLink href="/full-soul" $active={true} theme={themeConfig}>
            ▸ Backend Mode
          </ModeNavLink>
          <ConnectionStatus $status={getConnectionStatus()} theme={themeConfig}>
            {getConnectionText()}
          </ConnectionStatus>
        </ModeNavigation>
      </ModeIndicatorContainer>

      <ThemeSwitcherWrapper>
        <ThemeSwitcher />
      </ThemeSwitcherWrapper>

      <Header>
        <CRTHeading>SOUL COLLECTOR</CRTHeading>
        <CRTSubheading>Data-Mancy Bridge :: Full System Access</CRTSubheading>
      </Header>

      {/* Backend-connected dashboard with real network interfaces */}
      <BackendDashboard />
    </AppContainer>
  );
};

/**
 * App Content Component with Routing
 */
const AppContent: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WasmDashboard />} />
        <Route path="/full-soul" element={<BackendDashboardRoute />} />
      </Routes>
    </BrowserRouter>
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
