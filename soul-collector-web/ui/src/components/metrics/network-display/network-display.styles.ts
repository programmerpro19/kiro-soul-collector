/**
 * Network Display Styled Components
 * Theme-aware styling with mandatory CRT effects and interactive elements
 */

import styled from 'styled-components';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main Network Container with CRT effects
 */
export const NetworkContainer = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  padding: 20px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(1px);
  margin: 8px 0;

  /* Scanline overlay effect */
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

  /* Subtle grid pattern */
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      45deg,
      transparent 49%,
      ${props => props.theme.colors.scanline} 50%,
      transparent 51%
    );
    background-size: 20px 20px;
    opacity: 0.03;
    pointer-events: none;
  }
`;

/**
 * Network Monitor Header
 */
export const NetworkHeader = styled.h2<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.large};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin: 0 0 16px 0;
  font-weight: normal;
  text-align: center;
  position: relative;
  z-index: 2;
`;

/**
 * Network Interfaces List
 */
export const NetworkList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: relative;
  z-index: 2;
`;

/**
 * Individual Network Interface Item with Interactive Effects
 */
export const NetworkItem = styled.div<{ theme: ThemeConfig }>`
  padding: 16px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.4);
  transition: all 0.2s ease-in-out;
  cursor: pointer;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    background: rgba(0, 0, 0, 0.6);
    box-shadow: 0 0 10px ${props => props.theme.colors.glow};
    transform: translateY(-1px);

    /* Glitch hover effect */
    animation: glitch ${props => props.theme.effects.glitchIntensity}s
      ease-in-out;
  }

  @keyframes glitch {
    0% {
      transform: translateY(-1px) translate(0);
    }
    20% {
      transform: translateY(-1px) translate(-1px, 1px);
    }
    40% {
      transform: translateY(-1px) translate(-1px, -1px);
    }
    60% {
      transform: translateY(-1px) translate(1px, 1px);
    }
    80% {
      transform: translateY(-1px) translate(1px, -1px);
    }
    100% {
      transform: translateY(-1px) translate(0);
    }
  }
`;

/**
 * Network Interface Information Section
 */
export const NetworkInfo = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
`;

/**
 * Network Interface Name with Activity Indicator
 */
export const NetworkName = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 8px;
`;

/**
 * Network Activity Indicator Container
 */
export const NetworkActivity = styled.div`
  display: flex;
  align-items: center;
`;

/**
 * Network Activity Dot with Pulsing Animation
 */
export const NetworkActivityDot = styled.div<{
  $active: boolean;
  $color: string;
}>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => (props.$active ? props.$color : 'transparent')};
  border: 1px solid ${props => props.$color};

  ${props =>
    props.$active &&
    `
    animation: activity-pulse 1s ease-in-out infinite;
    box-shadow: 0 0 6px ${props.$color};
    
    @keyframes activity-pulse {
      0%, 100% { 
        opacity: 1;
        transform: scale(1);
      }
      50% { 
        opacity: 0.6;
        transform: scale(1.2);
      }
    }
  `}
`;

/**
 * Network Interface Status
 */
export const NetworkStatus = styled.span<{
  theme: ThemeConfig;
  $status: string;
}>`
  color: ${props => {
    switch (props.$status) {
      case 'up':
        return '#44ff44';
      case 'down':
        return '#ff4444';
      default:
        return '#ffff44';
    }
  }};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => {
    switch (props.$status) {
      case 'up':
        return '0 0 8px #44ff44';
      case 'down':
        return '0 0 8px #ff4444';
      default:
        return '0 0 8px #ffff44';
    }
  }};
  opacity: 0.9;
`;

/**
 * Network Traffic Bars Container
 */
export const NetworkTrafficBars = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
`;

/**
 * Individual Network Traffic Bar
 */
export const NetworkTrafficBar = styled.div<{ theme: ThemeConfig }>`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 18px;
`;

/**
 * Network Traffic Label
 */
export const NetworkTrafficLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  min-width: 24px;
  font-weight: normal;

  &:last-child {
    min-width: 80px;
    text-align: right;
    color: ${props => props.theme.colors.primary};
    font-weight: bold;
  }
`;

/**
 * Network Traffic Bar Fill with Screen Flicker Animation
 */
export const NetworkTrafficFill = styled.div<{
  $progress: number;
  $color: string;
  $direction: 'rx' | 'tx';
}>`
  flex: 1;
  height: 100%;
  border: 1px solid ${props => props.$color}60;
  background: rgba(0, 0, 0, 0.8);
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    width: ${props => Math.max(0, Math.min(100, props.$progress))}%;
    background: linear-gradient(
      90deg,
      ${props => props.$color}aa,
      ${props => props.$color}
    );
    box-shadow: 0 0 8px ${props => props.$color}60;
    transition: width 0.3s ease-in-out;
  }

  /* Data flow animation based on direction */
  &::after {
    content: '';
    position: absolute;
    top: 0;
    ${props => (props.$direction === 'rx' ? 'right: -30px;' : 'left: -30px;')}
    width: 30px;
    height: 100%;
    background: linear-gradient(
      ${props => (props.$direction === 'rx' ? '-90deg' : '90deg')},
      transparent,
      rgba(255, 255, 255, 0.2),
      transparent
    );
    animation: ${props =>
        props.$direction === 'rx' ? 'data-receive' : 'data-transmit'}
      2s infinite;
  }

  @keyframes data-receive {
    0% {
      right: -30px;
    }
    100% {
      right: 100%;
    }
  }

  @keyframes data-transmit {
    0% {
      left: -30px;
    }
    100% {
      left: 100%;
    }
  }

  /* High traffic flicker effect */
  ${props =>
    props.$progress > 70 &&
    `
    &::before {
      animation: traffic-flicker 0.8s ease-in-out infinite;
    }
    
    @keyframes traffic-flicker {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.8; }
    }
  `}
`;

/**
 * Network Statistics Grid
 */
export const NetworkStats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
`;

/**
 * Individual Network Stat Item
 */
export const NetworkStatItem = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
`;

/**
 * Network Stat Label
 */
export const NetworkStatLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
  text-transform: uppercase;
`;

/**
 * Network Stat Value with Theme-Appropriate Glow
 */
export const NetworkStatValue = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
  text-align: center;

  /* Subtle data counter animation */
  animation: data-counter 4s ease-in-out infinite;

  @keyframes data-counter {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.9;
    }
  }
`;

/**
 * Responsive Design
 */
export const NetworkResponsiveContainer = styled.div`
  @media (max-width: 768px) {
    ${NetworkInfo} {
      flex-direction: column;
      align-items: flex-start;
    }

    ${NetworkStats} {
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }

    ${NetworkTrafficBar} {
      flex-direction: column;
      height: auto;
      gap: 4px;
    }

    ${NetworkTrafficLabel} {
      min-width: auto;
      text-align: left;

      &:last-child {
        text-align: left;
      }
    }
  }

  @media (max-width: 480px) {
    ${NetworkContainer} {
      padding: 12px;
      margin: 4px 0;
    }

    ${NetworkItem} {
      padding: 12px;
    }

    ${NetworkStats} {
      grid-template-columns: 1fr;
      gap: 6px;
    }

    ${NetworkStatItem} {
      flex-direction: row;
      justify-content: space-between;
    }

    ${NetworkTrafficBars} {
      gap: 6px;
    }
  }
`;
