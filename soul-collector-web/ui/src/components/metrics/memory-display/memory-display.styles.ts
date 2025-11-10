/**
 * Memory Display Styled Components
 * Theme-aware styling with mandatory CRT effects
 */

import styled from 'styled-components';
import { media, spacing } from '../../../styles/responsive';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main Memory Container with CRT effects
 */
export const MemoryContainer = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  padding: var(--spacing-v2-cardPadding, 14px);
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(1px);
  margin: var(--spacing-v2-small, 6px) 0;
  min-height: 200px;
  display: flex;
  flex-direction: column;

  ${media.tablet} {
    padding: var(--spacing-v2-cardPadding, 14px);
    margin: var(--spacing-v2-small, 6px) 0;
    min-height: 220px;
  }

  ${media.desktop} {
    padding: var(--spacing-v2-cardPadding, 14px);
    margin: var(--spacing-v2-small, 6px) 0;
    min-height: 240px;
  }

  ${media.wide} {
    padding: var(--spacing-v2-cardPadding, 14px);
    margin: var(--spacing-v2-small, 6px) 0;
    min-height: 260px;
  }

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
 * Memory Monitor Header
 */
export const MemoryHeader = styled.h2<{ theme: ThemeConfig }>`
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
 * Memory Usage Bar Container
 */
export const MemoryUsageBar = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  height: 24px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.8);
  margin-bottom: 16px;
  overflow: hidden;
  z-index: 2;

  /* Inner glow effect */
  box-shadow: inset 0 0 8px rgba(0, 0, 0, 0.6);
`;

/**
 * Memory Usage Bar Fill
 */
export const MemoryUsageFill = styled.div<{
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
    ${props => props.$color}aa,
    ${props => props.$color}
  );
  box-shadow: 0 0 12px ${props => props.$color}60;
  transition: width 0.5s ease-in-out;

  /* Pulsing effect for critical usage */
  ${props =>
    props.$progress >= 90 &&
    `
    animation: critical-pulse 1.5s ease-in-out infinite;
    
    @keyframes critical-pulse {
      0%, 100% { 
        box-shadow: 0 0 12px ${props.$color}60;
        opacity: 1;
      }
      50% { 
        box-shadow: 0 0 20px ${props.$color}80;
        opacity: 0.9;
      }
    }
  `}

  /* Animated data flow effect */
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.1),
      transparent
    );
    animation: data-flow 3s infinite;
  }

  @keyframes data-flow {
    0% {
      left: -100%;
    }
    100% {
      left: 100%;
    }
  }
`;

/**
 * Memory Usage Label
 */
export const MemoryUsageLabel = styled.div<{ theme: ThemeConfig }>`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow:
    ${props => props.theme.effects.phosphorGlow},
    0 0 3px rgba(0, 0, 0, 0.8);
  font-weight: bold;
  white-space: nowrap;
  z-index: 3;
`;

/**
 * Memory Statistics Grid
 */
export const MemoryStatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: ${spacing.mobile.sm};
  margin-bottom: ${spacing.mobile.md};
  position: relative;
  z-index: 2;

  ${media.tablet} {
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: ${spacing.tablet.sm};
    margin-bottom: ${spacing.tablet.md};
  }

  ${media.desktop} {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: ${spacing.desktop.md};
    margin-bottom: ${spacing.desktop.lg};
  }

  ${media.wide} {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: ${spacing.wide.lg};
    margin-bottom: ${spacing.wide.xl};
  }

  /* Mobile: 2 columns max */
  ${media.maxMobile} {
    grid-template-columns: repeat(2, 1fr);
    gap: ${spacing.mobile.xs};
  }
`;

/**
 * Individual Memory Stat Item
 */
export const MemoryStatItem = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--spacing-v2-small, 6px) / 1.5);
`;

/**
 * Memory Stat Label
 */
export const MemoryStatLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
`;

/**
 * Memory Stat Value with critical state styling
 */
export const MemoryStatValue = styled.span<{
  theme: ThemeConfig;
  $critical: boolean;
}>`
  color: ${props => (props.$critical ? '#ff4444' : props.theme.colors.primary)};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props =>
    props.$critical ? '0 0 10px #ff4444' : props.theme.effects.phosphorGlow};
  font-weight: bold;
  text-align: center;

  ${props =>
    props.$critical &&
    `
    animation: critical-blink 2s ease-in-out infinite;
    
    @keyframes critical-blink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
  `}
`;

/**
 * Memory Breakdown Container
 */
export const MemoryBreakdown = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-v2-small, 6px);
  margin-top: var(--spacing-v2-medium, 12px);
  position: relative;
  z-index: 2;
`;

/**
 * Memory Breakdown Item
 */
export const MemoryBreakdownItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-v2-small, 6px);
`;

/**
 * Memory Breakdown Color Indicator
 */
export const MemoryBreakdownColor = styled.div<{ $color: string }>`
  width: 12px;
  height: 12px;
  background: ${props => props.$color};
  border: 1px solid ${props => props.$color};
  box-shadow: 0 0 6px ${props => props.$color}80;
  flex-shrink: 0;
`;

/**
 * Memory Breakdown Label
 */
export const MemoryBreakdownLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  min-width: 80px;
`;

/**
 * Memory Breakdown Value
 */
export const MemoryBreakdownValue = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
`;

/**
 * Responsive Design
 */
export const MemoryResponsiveContainer = styled.div`
  @media (max-width: 768px) {
    ${MemoryStatsGrid} {
      grid-template-columns: repeat(2, 1fr);
      gap: var(--spacing-v2-medium, 12px);
    }

    ${MemoryUsageLabel} {
      font-size: 10px;
      padding: 0 4px;
    }
  }

  @media (max-width: 480px) {
    ${MemoryContainer} {
      padding: var(--spacing-v2-medium, 12px);
      margin: calc(var(--spacing-v2-small, 6px) / 1.5) 0;
    }

    ${MemoryStatsGrid} {
      grid-template-columns: 1fr;
      gap: var(--spacing-v2-small, 6px);
    }

    ${MemoryStatItem} {
      flex-direction: row;
      justify-content: space-between;
    }

    ${MemoryUsageBar} {
      height: 20px;
    }

    ${MemoryUsageLabel} {
      font-size: 9px;
    }
  }
`;
