import React from 'react';
import styled from 'styled-components';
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
 * Main App Component with All Providers
 */
function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
