/**
 * Disk Monitor Styled Components
 * Theme-aware styling with mandatory CRT effects and interactive elements
 */

import styled from 'styled-components';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main Disk Container with CRT effects
 */
export const DiskContainer = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  padding: var(--spacing-v2-cardPadding, 14px);
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(1px);
  margin: var(--spacing-v2-small, 6px) 0;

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
 * Disk Monitor Header
 */
export const DiskHeader = styled.h2<{ theme: ThemeConfig }>`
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
 * Disk List Container
 */
export const DiskList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-v2-medium, 12px);
  position: relative;
  z-index: 2;
`;

/**
 * Individual Disk Item with Interactive Effects
 */
export const DiskItem = styled.div<{ theme: ThemeConfig }>`
  padding: var(--spacing-v2-medium, 12px);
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
 * Disk Information Section
 */
export const DiskInfo = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-v2-medium, 12px);
  flex-wrap: wrap;
  gap: var(--spacing-v2-small, 6px);
`;

/**
 * Disk Name
 */
export const DiskName = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
`;

/**
 * Disk Mount Path
 */
export const DiskPath = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  opacity: 0.8;
`;

/**
 * Disk Usage Bar Container
 */
export const DiskUsageBar = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  height: 20px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.8);
  margin-bottom: 12px;
  overflow: hidden;

  /* Inner glow effect */
  box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.6);
`;

/**
 * Disk Usage Bar Fill with Screen Flicker Animation
 */
export const DiskUsageFill = styled.div<{
  $progress: number;
  $color: string;
}>`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: ${props => Math.max(0, Math.min(100, props.$progress))}%;
  background: linear-gradient(
    90deg,
    ${props => props.$color}bb,
    ${props => props.$color}
  );
  box-shadow: 0 0 10px ${props => props.$color}70;
  transition: width 0.4s ease-in-out;

  /* Screen flicker animation for high usage */
  ${props =>
    props.$progress >= 85 &&
    `
    animation: disk-flicker 1s ease-in-out infinite;
    
    @keyframes disk-flicker {
      0%, 100% { 
        opacity: 1;
        filter: brightness(1);
      }
      50% { 
        opacity: 0.9;
        filter: brightness(1.1);
      }
    }
  `}

  /* Data access pattern animation */
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -50%;
    width: 50%;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.15),
      transparent
    );
    animation: disk-access 2s infinite;
  }

  @keyframes disk-access {
    0% {
      left: -50%;
    }
    100% {
      left: 100%;
    }
  }
`;

/**
 * Disk Statistics Grid
 */
export const DiskStats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
  gap: var(--spacing-v2-medium, 12px);
  margin-bottom: var(--spacing-v2-medium, 12px);
`;

/**
 * Individual Disk Stat Item
 */
export const DiskStatItem = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--spacing-v2-small, 6px) / 1.5);
`;

/**
 * Disk Stat Label
 */
export const DiskStatLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
  text-transform: uppercase;
`;

/**
 * Disk Stat Value with critical state styling
 */
export const DiskStatValue = styled.span<{
  theme: ThemeConfig;
  $critical: boolean;
}>`
  color: ${props => (props.$critical ? '#ff4444' : props.theme.colors.primary)};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props =>
    props.$critical ? '0 0 8px #ff4444' : props.theme.effects.phosphorGlow};
  font-weight: bold;
  text-align: center;

  ${props =>
    props.$critical &&
    `
    animation: critical-glow 1.5s ease-in-out infinite;
    
    @keyframes critical-glow {
      0%, 100% { 
        text-shadow: 0 0 8px #ff4444;
        opacity: 1;
      }
      50% { 
        text-shadow: 0 0 15px #ff4444;
        opacity: 0.8;
      }
    }
  `}
`;

/**
 * Disk I/O Statistics Container
 */
export const DiskIOStats = styled.div<{ theme: ThemeConfig }>`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 8px;
  border-top: 1px solid ${props => props.theme.colors.secondary}40;
  flex-wrap: wrap;
  gap: 8px;
`;

/**
 * Individual Disk I/O Item
 */
export const DiskIOItem = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

/**
 * Disk I/O Label with Theme-Appropriate Glow
 */
export const DiskIOLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.accent};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
  text-transform: lowercase;
`;

/**
 * Disk I/O Value with Activity Animation
 */
export const DiskIOValue = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
  min-width: 60px;
  text-align: right;

  /* Subtle pulse for active I/O */
  animation: io-pulse 3s ease-in-out infinite;

  @keyframes io-pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.8;
    }
  }
`;

/**
 * Responsive Design
 */
export const DiskResponsiveContainer = styled.div`
  @media (max-width: 768px) {
    ${DiskInfo} {
      flex-direction: column;
      align-items: flex-start;
    }

    ${DiskStats} {
      grid-template-columns: repeat(2, 1fr);
      gap: var(--spacing-v2-small, 6px);
    }

    ${DiskIOStats} {
      flex-direction: column;
      align-items: flex-start;
      gap: calc(var(--spacing-v2-small, 6px) / 1.5);
    }
  }

  @media (max-width: 480px) {
    ${DiskContainer} {
      padding: var(--spacing-v2-medium, 12px);
      margin: calc(var(--spacing-v2-small, 6px) / 1.5) 0;
    }

    ${DiskItem} {
      padding: var(--spacing-v2-medium, 12px);
    }

    ${DiskStats} {
      grid-template-columns: 1fr;
      gap: var(--spacing-v2-small, 6px);
    }

    ${DiskStatItem} {
      flex-direction: row;
      justify-content: space-between;
    }

    ${DiskUsageBar} {
      height: 16px;
    }
  }
`;
