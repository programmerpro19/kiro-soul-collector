/**
 * GPU Monitor Styled Components
 * Theme-aware styling with mandatory CRT effects and responsive design
 */

import styled from 'styled-components';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main GPU Container with CRT effects
 */
export const GpuContainer = styled.div<{ theme: ThemeConfig }>`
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
 * GPU Monitor Header
 */
export const GpuHeader = styled.h2<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.large};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin: 0 0 var(--spacing-v2-medium, 12px) 0;
  font-weight: normal;
  text-align: center;
  position: relative;
  z-index: 2;
`;

/**
 * GPU List Container
 */
export const GpuList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-v2-medium, 12px);
  position: relative;
  z-index: 2;
`;

/**
 * Individual GPU Item with Interactive Effects
 */
export const GpuItem = styled.div<{ theme: ThemeConfig }>`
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
 * GPU Information Section
 */
export const GpuInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-v2-small, 6px);
  margin-bottom: var(--spacing-v2-medium, 12px);
`;

/**
 * GPU Name
 */
export const GpuName = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
`;

/**
 * GPU Specifications
 */
export const GpuSpecs = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  opacity: 0.8;
`;

/**
 * GPU Usage Bars Container
 */
export const GpuUsageBars = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-v2-small, 6px);
  margin-bottom: var(--spacing-v2-medium, 12px);
`;

/**
 * Individual GPU Usage Bar
 */
export const GpuUsageBar = styled.div<{ theme: ThemeConfig }>`
  display: flex;
  align-items: center;
  gap: var(--spacing-v2-small, 6px);
  height: 20px;
`;

/**
 * GPU Usage Label
 */
export const GpuUsageLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  min-width: 32px;
  font-weight: normal;

  &:last-child {
    min-width: 120px;
    text-align: right;
    color: ${props => props.theme.colors.primary};
    font-weight: bold;
  }
`;

/**
 * GPU Usage Bar Fill with CRT Screen Flicker Animation
 */
export const GpuUsageFill = styled.div<{
  $progress: number;
  $color: string;
  $type: 'utilization' | 'memory';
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
    box-shadow: 0 0 10px ${props => props.$color}60;
    transition: width 0.4s ease-in-out;
  }

  /* GPU processing animation */
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -40px;
    width: 40px;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.2),
      transparent
    );
    animation: ${props =>
        props.$type === 'utilization' ? 'gpu-compute' : 'gpu-memory'}
      3s infinite;
  }

  @keyframes gpu-compute {
    0% {
      left: -40px;
    }
    100% {
      left: 100%;
    }
  }

  @keyframes gpu-memory {
    0% {
      left: -40px;
    }
    50% {
      left: 50%;
    }
    100% {
      left: 100%;
    }
  }

  /* High usage flicker effect */
  ${props =>
    props.$progress >= 85 &&
    `
    &::before {
      animation: gpu-flicker 1.2s ease-in-out infinite;
    }
    
    @keyframes gpu-flicker {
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
`;

/**
 * GPU Statistics Grid
 */
export const GpuStats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: var(--spacing-v2-medium, 12px);
  margin-bottom: var(--spacing-v2-medium, 12px);
`;

/**
 * Individual GPU Stat Item
 */
export const GpuStatItem = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--spacing-v2-small, 6px) / 1.5);
`;

/**
 * GPU Stat Label
 */
export const GpuStatLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
  text-transform: uppercase;
`;

/**
 * GPU Stat Value with critical state styling
 */
export const GpuStatValue = styled.span<{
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
    animation: critical-pulse 1.8s ease-in-out infinite;
    
    @keyframes critical-pulse {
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
 * GPU Temperature Display with Theme-Appropriate Glow
 */
export const GpuTemperature = styled.div<{
  theme: ThemeConfig;
  $temperature: number;
  $color: string;
}>`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 8px;
  border: 1px solid ${props => props.$color}60;
  background: rgba(0, 0, 0, 0.6);
  color: ${props => props.$color};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: 0 0 8px ${props => props.$color};
  font-weight: bold;
  text-align: center;

  /* Temperature warning animation */
  ${props =>
    props.$temperature >= 85 &&
    `
    animation: temp-warning 2s ease-in-out infinite;
    
    @keyframes temp-warning {
      0%, 100% { 
        border-color: ${props.$color}60;
        background: rgba(0, 0, 0, 0.6);
      }
      50% { 
        border-color: ${props.$color};
        background: rgba(255, 68, 68, 0.1);
      }
    }
  `}
`;

/**
 * No GPU Data Display
 */
export const GpuNoData = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
  position: relative;
  z-index: 2;
`;

/**
 * Responsive Design
 */
export const GpuResponsiveContainer = styled.div`
  @media (max-width: 768px) {
    ${GpuStats} {
      grid-template-columns: repeat(2, 1fr);
      gap: var(--spacing-v2-small, 6px);
    }

    ${GpuUsageBar} {
      flex-direction: column;
      height: auto;
      gap: calc(var(--spacing-v2-small, 6px) / 1.5);
    }

    ${GpuUsageLabel} {
      min-width: auto;
      text-align: left;

      &:last-child {
        text-align: left;
      }
    }
  }

  @media (max-width: 480px) {
    ${GpuContainer} {
      padding: var(--spacing-v2-medium, 12px);
      margin: calc(var(--spacing-v2-small, 6px) / 1.5) 0;
    }

    ${GpuItem} {
      padding: var(--spacing-v2-medium, 12px);
    }

    ${GpuStats} {
      grid-template-columns: 1fr;
      gap: var(--spacing-v2-small, 6px);
    }

    ${GpuStatItem} {
      flex-direction: row;
      justify-content: space-between;
    }

    ${GpuUsageBars} {
      gap: var(--spacing-v2-small, 6px);
    }

    ${GpuUsageBar} {
      height: 16px;
    }
  }
`;
