import React from 'react';
import styled from 'styled-components';
import { ThemeProvider, ThemeSwitcher } from './components/themes';
import {
    CRTContainer,
    CRTHeading,
    CRTPanel,
    CRTScreen,
    CRTSubheading,
    CRTText,
    ThemedProps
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

// Status Panel
const StatusPanel = styled(CRTPanel)<ThemedProps>`
  text-align: center;
  max-width: 600px;
  margin: 20px auto;
  
  p {
    opacity: 0.9;
    line-height: 1.6;
    margin: 8px 0;
  }
`;

// Demo Features Grid
const FeaturesGrid = styled.div<ThemedProps>`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin: 40px 0;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
`;

const FeatureCard = styled(CRTContainer)<ThemedProps>`
  text-align: center;
  
  h3 {
    color: ${props => props.theme.colors.accent};
    font-size: ${props => props.theme.typography.fontSize.large};
    margin-bottom: 12px;
    text-shadow: ${props => props.theme.effects.phosphorGlow};
  }
  
  ul {
    list-style: none;
    padding: 0;
    
    li {
      margin: 8px 0;
      font-size: ${props => props.theme.typography.fontSize.small};
      color: ${props => props.theme.colors.secondary};
    }
  }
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
      
      <StatusPanel>
        <CRTSubheading>Web Interface Initialized</CRTSubheading>
        <CRTText>
          The Soul Collector web interface project structure has been established.
        </CRTText>
        <br />
        <CRTText>
          WASM bridge layer and React components are ready for implementation.
        </CRTText>
      </StatusPanel>
      
      <FeaturesGrid>
        <FeatureCard>
          <h3>CRT THEME SYSTEM</h3>
          <ul>
            <li>• Retro Green Matrix Theme</li>
            <li>• Kiro Purple Ghost Theme</li>
            <li>• Instant Theme Switching</li>
            <li>• Persistent Theme Storage</li>
          </ul>
        </FeatureCard>
        
        <FeatureCard>
          <h3>CRT EFFECTS</h3>
          <ul>
            <li>• Scanline Overlays</li>
            <li>• Screen Flicker Animation</li>
            <li>• Phosphor Glow Text</li>
            <li>• Glitch Hover Effects</li>
          </ul>
        </FeatureCard>
        
        <FeatureCard>
          <h3>SYSTEM MONITORING</h3>
          <ul>
            <li>• CPU & Memory Metrics</li>
            <li>• Disk & Network Usage</li>
            <li>• Process Monitoring</li>
            <li>• Real-time Alerts</li>
          </ul>
        </FeatureCard>
      </FeaturesGrid>
    </AppContainer>
  );
};

/**
 * Main App Component with Theme Provider
 */
function App() {
  return (
    <ThemeProvider defaultTheme="retro-green">
      <AppContent />
    </ThemeProvider>
  );
}

export default App