/**
 * CPU Monitor Styled Components
 * Theme-aware styling with mandatory CRT effects
 */

import styled from 'styled-components';
import { media } from '../../../styles/responsive';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main CPU Container with CRT effects
 */
export const CpuContainer = styled.div<{ theme: ThemeConfig }>`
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
 * CPU Monitor Header
 */
export const CpuHeader = styled.h2<{ theme: ThemeConfig }>`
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
 * Overall CPU Statistics Container
 */
export const CpuOverallStats = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-v2-medium, 12px);
  flex-wrap: wrap;
  gap: var(--spacing-v2-small, 6px);
  position: relative;
  z-index: 2;

  ${media.tablet} {
    margin-bottom: var(--spacing-v2-medium, 12px);
    gap: var(--spacing-v2-small, 6px);
  }

  ${media.desktop} {
    margin-bottom: var(--spacing-v2-medium, 12px);
    gap: var(--spacing-v2-medium, 12px);
  }

  ${media.wide} {
    margin-bottom: var(--spacing-v2-large, 18px);
    gap: var(--spacing-v2-medium, 12px);
  }

  /* Mobile: Stack vertically */
  ${media.maxMobile} {
    flex-direction: column;
    align-items: flex-start;
    gap: calc(var(--spacing-v2-small, 6px) / 2);
  }
`;

/**
 * Individual CPU Stat Item
 */
export const CpuStatItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

/**
 * CPU Stat Label
 */
export const CpuStatLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
`;

/**
 * CPU Stat Value with usage-based coloring
 */
export const CpuStatValue = styled.span<{
  theme: ThemeConfig;
  $usage: number;
}>`
  color: ${props => {
    if (props.$usage >= 90) return '#ff4444';
    if (props.$usage >= 70) return '#ffff44';
    return props.theme.colors.primary;
  }};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => {
    if (props.$usage >= 90) return '0 0 10px #ff4444';
    if (props.$usage >= 70) return '0 0 10px #ffff44';
    return props.theme.effects.phosphorGlow;
  }};
  font-weight: bold;
  min-width: 60px;
  text-align: right;
`;

/**
 * CPU Cores List Container
 */
export const CpuCoresList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-v2-small, 6px);
  position: relative;
  z-index: 2;
  flex: 1;
  overflow-y: auto;
  max-height: 400px;

  ${media.tablet} {
    gap: var(--spacing-v2-small, 6px);
    max-height: 450px;
  }

  ${media.desktop} {
    gap: var(--spacing-v2-medium, 12px);
    max-height: 500px;
  }

  ${media.wide} {
    gap: var(--spacing-v2-medium, 12px);
    max-height: 600px;
  }

  /* Custom scrollbar for CRT aesthetic */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.3);
    border: 1px solid ${props => props.theme?.colors?.secondary || '#008f11'};
  }

  &::-webkit-scrollbar-thumb {
    background: ${props => props.theme?.colors?.secondary || '#008f11'};
    border-radius: 0;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: ${props => props.theme?.colors?.primary || '#00ff41'};
    box-shadow: 0 0 5px ${props => props.theme?.colors?.glow || '#00ff4180'};
  }
`;

/**
 * Individual CPU Core Item
 */
export const CpuCoreItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--spacing-v2-small, 6px);
  padding: calc(var(--spacing-v2-small, 6px) / 2) 0;
  min-height: 32px;

  ${media.tablet} {
    gap: var(--spacing-v2-small, 6px);
    padding: calc(var(--spacing-v2-small, 6px) / 2) 0;
    min-height: 36px;
  }

  ${media.desktop} {
    gap: var(--spacing-v2-medium, 12px);
    padding: calc(var(--spacing-v2-small, 6px) / 2) 0;
    min-height: 40px;
  }

  ${media.wide} {
    gap: var(--spacing-v2-medium, 12px);
    padding: calc(var(--spacing-v2-small, 6px) / 2) 0;
    min-height: 44px;
  }

  /* Mobile: Stack vertically for very small screens */
  @media (max-width: 480px) {
    flex-direction: column;
    align-items: flex-start;
    gap: calc(var(--spacing-v2-small, 6px) / 2);
    padding: var(--spacing-v2-small, 6px) 0;
  }
`;

/**
 * CPU Core Label
 */
export const CpuCoreLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  min-width: 80px;
  font-weight: normal;
`;

/**
 * CPU Core Usage Bar Container
 */
export const CpuCoreBar = styled.div<{ theme: ThemeConfig }>`
  flex: 1;
  height: 16px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.8);
  position: relative;
  overflow: hidden;

  /* Subtle inner glow */
  box-shadow: inset 0 0 5px rgba(0, 0, 0, 0.5);
`;

/**
 * CPU Core Usage Bar Fill
 */
export const CpuCoreFill = styled.div<{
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
    ${props => props.$color}dd,
    ${props => props.$color}
  );
  box-shadow: 0 0 8px ${props => props.$color}80;
  transition: width 0.3s ease-in-out;

  /* Animated shimmer effect for high usage */
  ${props =>
    props.$progress > 80 &&
    `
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
        rgba(255, 255, 255, 0.2),
        transparent
      );
      animation: shimmer 2s infinite;
    }
    
    @keyframes shimmer {
      0% { left: -100%; }
      100% { left: 100%; }
    }
  `}
`;

/**
 * CPU Core Usage Value
 */
export const CpuCoreValue = styled.span<{
  theme: ThemeConfig;
  $usage: number;
}>`
  color: ${props => {
    if (props.$usage >= 90) return '#ff4444';
    if (props.$usage >= 70) return '#ffff44';
    return props.theme.colors.primary;
  }};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => {
    if (props.$usage >= 90) return '0 0 10px #ff4444';
    if (props.$usage >= 70) return '0 0 10px #ffff44';
    return props.theme.effects.phosphorGlow;
  }};
  min-width: 50px;
  text-align: right;
  font-weight: bold;
`;

/**
 * Responsive Design
 */
export const CpuResponsiveContainer = styled.div`
  @media (max-width: 768px) {
    ${CpuOverallStats} {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }

    ${CpuCoreItem} {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }

    ${CpuCoreBar} {
      width: 100%;
      min-width: 200px;
    }
  }

  @media (max-width: 480px) {
    ${CpuContainer} {
      padding: 12px;
      margin: 4px 0;
    }

    ${CpuCoreLabel} {
      min-width: 60px;
      font-size: 10px;
    }

    ${CpuCoreValue} {
      min-width: 40px;
      font-size: 10px;
    }
  }
`;
