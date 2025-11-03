/**
 * Theme Switcher Component
 * Provides UI for switching between CRT themes
 */

import React from 'react';
import styled from 'styled-components';
import { useTheme } from './ThemeProvider';
import { CRTButton, CRTText, ThemedProps } from '../../styles/styled-components';

/**
 * Theme Switcher Container
 */
const SwitcherContainer = styled.div<ThemedProps>`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.6);
  position: relative;
  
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
    background-size: 100% 2px;
    pointer-events: none;
    opacity: ${props => props.theme.effects.scanlineOpacity};
  }
`;

/**
 * Theme Label
 */
const ThemeLabel = styled(CRTText)<ThemedProps>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => props.theme.colors.secondary};
  text-transform: uppercase;
`;

/**
 * Current Theme Display
 */
const CurrentTheme = styled(CRTText)<ThemedProps>`
  font-size: ${props => props.theme.typography.fontSize.medium};
  color: ${props => props.theme.colors.accent};
  min-width: 120px;
  text-align: center;
`;

/**
 * Theme Switch Button
 */
const SwitchButton = styled(CRTButton)<ThemedProps>`
  padding: 6px 12px;
  font-size: ${props => props.theme.typography.fontSize.small};
  
  &:hover {
    animation: glitch ${props => props.theme.effects.glitchIntensity * 0.8}s ease-in-out;
  }
`;

/**
 * Theme Switcher Component
 */
export const ThemeSwitcher: React.FC = () => {
  const { currentTheme, toggleTheme, themeConfig } = useTheme();

  /**
   * Get display name for current theme
   */
  const getThemeDisplayName = (theme: string): string => {
    switch (theme) {
      case 'retro-green':
        return 'RETRO GREEN';
      case 'kiro-purple-ghost':
        return 'KIRO PURPLE GHOST';
      default:
        return 'UNKNOWN';
    }
  };

  /**
   * Get next theme name for button text
   */
  const getNextThemeName = (theme: string): string => {
    switch (theme) {
      case 'retro-green':
        return 'PURPLE GHOST';
      case 'kiro-purple-ghost':
        return 'RETRO GREEN';
      default:
        return 'SWITCH';
    }
  };

  return (
    <SwitcherContainer theme={themeConfig}>
      <ThemeLabel theme={themeConfig}>
        THEME:
      </ThemeLabel>
      
      <CurrentTheme theme={themeConfig}>
        {getThemeDisplayName(currentTheme)}
      </CurrentTheme>
      
      <SwitchButton 
        theme={themeConfig}
        onClick={toggleTheme}
        title={`Switch to ${getNextThemeName(currentTheme)} theme`}
      >
        → {getNextThemeName(currentTheme)}
      </SwitchButton>
    </SwitcherContainer>
  );
};

export default ThemeSwitcher;