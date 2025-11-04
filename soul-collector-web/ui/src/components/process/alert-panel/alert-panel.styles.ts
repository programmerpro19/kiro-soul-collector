/**
 * Alert Panel Styled Components
 * CRT-themed styling for high usage alert interface
 */

import styled from 'styled-components';
import { ThemeConfig } from '../../../styles/themes';
import { AlertSeverity } from './alert-panel';

/**
 * Main container with CRT effects
 */
export const AlertPanelContainer = styled.div<{ theme: ThemeConfig }>`
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;
  padding: 16px;
  position: relative;
  font-family: ${props => props.theme.typography.fontFamily};
  color: ${props => props.theme.colors.primary};

  /* CRT scanline effect */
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

  /* Phosphor glow effect */
  text-shadow: ${props => props.theme.effects.phosphorGlow};

  /* All child elements should be above scanlines */
  > * {
    position: relative;
    z-index: 2;
  }
`;

/**
 * Header title
 */
export const AlertPanelHeader = styled.h2<{ theme: ThemeConfig }>`
  margin: 0 0 16px 0;
  font-size: ${props => props.theme.typography.fontSize.large};
  font-weight: bold;
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  color: ${props => props.theme.colors.accent};
  text-transform: uppercase;
`;

/**
 * Alert statistics row
 */
export const AlertStats = styled.div`
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`;

/**
 * Individual stat item
 */
export const AlertStatItem = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

/**
 * Stat label
 */
export const AlertStatLabel = styled.span<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => props.theme.colors.secondary};
  text-transform: uppercase;
`;

/**
 * Stat value
 */
export const AlertStatValue = styled.span<{
  theme: ThemeConfig;
  $severity: AlertSeverity;
}>`
  font-size: ${props => props.theme.typography.fontSize.medium};
  font-weight: bold;
  color: ${props => {
    switch (props.$severity) {
      case 'critical':
        return '#ff0000';
      case 'high':
        return '#ff4444';
      case 'medium':
        return '#ffaa00';
      case 'low':
        return '#ffff44';
      default:
        return props.theme.colors.primary;
    }
  }};
`;

/**
 * Controls container
 */
export const AlertPanelControls = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
`;

/**
 * Filter select dropdown
 */
export const AlertFilterSelect = styled.select<{ theme: ThemeConfig }>`
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 6px 10px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-radius: 2px;
  min-width: 120px;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 6px ${props => props.theme.colors.glow};
  }

  &:hover {
    border-color: ${props => props.theme.colors.accent};
  }

  option {
    background: ${props => props.theme.colors.background};
    color: ${props => props.theme.colors.primary};
  }
`;

/**
 * Clear all button
 */
export const AlertClearButton = styled.button<{ theme: ThemeConfig }>`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 6px 12px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-radius: 2px;
  cursor: pointer;
  text-transform: uppercase;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 6px ${props => props.theme.colors.glow};
  }

  &:active {
    background: ${props => props.theme.colors.secondary}20;
  }
`;

/**
 * Alert list container
 */
export const AlertList = styled.div`
  max-height: 400px;
  overflow-y: auto;

  /* Custom scrollbar styling */
  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: ${props => (props.theme as ThemeConfig).colors.background};
  }

  &::-webkit-scrollbar-thumb {
    background: ${props => (props.theme as ThemeConfig).colors.secondary};
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: ${props => (props.theme as ThemeConfig).colors.accent};
  }
`;

/**
 * Individual alert item
 */
export const AlertItem = styled.div<{
  theme: ThemeConfig;
  $severity: AlertSeverity;
  $dismissed?: boolean;
}>`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  margin-bottom: 8px;
  border: 1px solid
    ${props => {
      switch (props.$severity) {
        case 'critical':
          return '#ff0000';
        case 'high':
          return '#ff4444';
        case 'medium':
          return '#ffaa00';
        case 'low':
          return '#ffff44';
        default:
          return props.theme.colors.secondary;
      }
    }};
  border-radius: 4px;
  background: ${props => props.theme.colors.background};
  opacity: ${props => (props.$dismissed ? 0.6 : 1)};

  &:hover {
    background: ${props => props.theme.colors.secondary}10;
  }

  /* Glitch effect for critical alerts */
  ${props =>
    props.$severity === 'critical' &&
    `
    animation: alert-glitch 2s infinite;
    
    @keyframes alert-glitch {
      0%, 90%, 100% { transform: translate(0); }
      95% { transform: translate(-1px, 1px); }
      97% { transform: translate(1px, -1px); }
    }
  `}
`;

/**
 * Alert icon
 */
export const AlertIcon = styled.div<{
  theme: ThemeConfig;
  $color: string;
}>`
  font-size: 20px;
  color: ${props => props.$color};
  flex-shrink: 0;
  margin-top: 2px;
`;

/**
 * Alert content container
 */
export const AlertContent = styled.div`
  flex: 1;
  min-width: 0;
`;

/**
 * Alert title
 */
export const AlertTitle = styled.div<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.medium};
  font-weight: bold;
  color: ${props => props.theme.colors.primary};
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

/**
 * Alert severity badge
 */
export const AlertSeverityBadge = styled.span<{
  theme: ThemeConfig;
  $severity: AlertSeverity;
  $color: string;
}>`
  font-size: ${props => props.theme.typography.fontSize.small};
  padding: 2px 6px;
  border: 1px solid ${props => props.$color};
  color: ${props => props.$color};
  border-radius: 2px;
  text-transform: uppercase;
  font-weight: normal;
`;

/**
 * Alert details
 */
export const AlertDetails = styled.div<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => props.theme.colors.primary};
  margin-bottom: 4px;
  line-height: 1.4;
`;

/**
 * Alert timestamp
 */
export const AlertTimestamp = styled.div<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => props.theme.colors.secondary};
  font-style: italic;
`;

/**
 * Alert dismiss button
 */
export const AlertDismissButton = styled.button<{ theme: ThemeConfig }>`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.secondary};
  width: 24px;
  height: 24px;
  border-radius: 2px;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    background: ${props => props.theme.colors.secondary}20;
  }

  &:active {
    background: ${props => props.theme.colors.secondary}40;
  }
`;

/**
 * No data message
 */
export const AlertNoData = styled.div<{ theme: ThemeConfig }>`
  text-align: center;
  padding: 40px 20px;
  color: ${props => props.theme.colors.secondary};
  font-style: italic;
`;
