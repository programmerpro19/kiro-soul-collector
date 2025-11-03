/**
 * System Info Styled Components
 * Theme-aware styling with mandatory CRT effects and responsive layout
 */

import styled from 'styled-components';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main System Container with CRT effects
 */
export const SystemContainer = styled.div<{ theme: ThemeConfig }>`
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
 * System Info Header
 */
export const SystemHeader = styled.h2<{ theme: ThemeConfig }>`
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
 * System Status Indicator
 */
export const SystemStatusIndicator = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  position: relative;
  z-index: 2;
`;

/**
 * System Status Badge
 */
export const SystemBadge = styled.div<{ $color: string }>`
  padding: 4px 12px;
  border: 1px solid ${props => props.$color};
  background: rgba(0, 0, 0, 0.6);
  color: ${props => props.$color};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: 0 0 8px ${props => props.$color};
  font-weight: bold;
  text-align: center;

  /* Status pulse animation */
  animation: status-pulse 3s ease-in-out infinite;

  @keyframes status-pulse {
    0%,
    100% {
      box-shadow: 0 0 5px ${props => props.$color}60;
      opacity: 1;
    }
    50% {
      box-shadow: 0 0 15px ${props => props.$color}80;
      opacity: 0.9;
    }
  }
`;

/**
 * System Uptime Bar Container
 */
export const SystemUptimeBar = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  height: 20px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.8);
  margin-bottom: 20px;
  overflow: hidden;
  z-index: 2;

  /* Inner glow effect */
  box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.6);
`;

/**
 * System Uptime Bar Fill
 */
export const SystemUptimeFill = styled.div<{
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
  box-shadow: 0 0 10px ${props => props.$color}60;
  transition: width 0.5s ease-in-out;

  /* Uptime stability animation */
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -30px;
    width: 30px;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.1),
      transparent
    );
    animation: uptime-flow 4s infinite;
  }

  @keyframes uptime-flow {
    0% {
      left: -30px;
    }
    100% {
      left: 100%;
    }
  }
`;

/**
 * System Uptime Label
 */
export const SystemUptimeLabel = styled.div<{ theme: ThemeConfig }>`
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
 * System Information Grid
 */
export const SystemGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  position: relative;
  z-index: 2;
`;

/**
 * Individual System Section
 */
export const SystemSection = styled.div<{ theme: ThemeConfig }>`
  padding: 16px;
  border: 1px solid ${props => props.theme.colors.secondary}60;
  background: rgba(0, 0, 0, 0.3);
  transition: all 0.2s ease-in-out;

  &:hover {
    border-color: ${props => props.theme.colors.accent}80;
    background: rgba(0, 0, 0, 0.5);
    box-shadow: 0 0 8px ${props => props.theme.colors.glow}40;
  }
`;

/**
 * System Section Title
 */
export const SystemSectionTitle = styled.h3<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.accent};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin: 0 0 12px 0;
  font-weight: normal;
  text-align: center;
  border-bottom: 1px solid ${props => props.theme.colors.secondary}40;
  padding-bottom: 8px;
`;

/**
 * System Info List
 */
export const SystemInfoList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

/**
 * Individual System Info Item
 */
export const SystemInfoItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);

  &:last-child {
    border-bottom: none;
  }
`;

/**
 * System Info Label
 */
export const SystemInfoLabel = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
  text-transform: uppercase;
  flex-shrink: 0;
  margin-right: 12px;
`;

/**
 * System Info Value with Theme-Appropriate Glow
 */
export const SystemInfoValue = styled.span<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;
  text-align: right;
  word-break: break-word;

  /* Subtle data animation */
  animation: data-glow 5s ease-in-out infinite;

  @keyframes data-glow {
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
 * Responsive Design maintaining CRT aesthetic
 */
export const SystemResponsiveContainer = styled.div`
  @media (max-width: 768px) {
    ${SystemGrid} {
      grid-template-columns: 1fr;
      gap: 16px;
    }

    ${SystemStatusIndicator} {
      flex-direction: column;
      gap: 8px;
      align-items: center;
    }

    ${SystemUptimeLabel} {
      font-size: 10px;
      padding: 0 4px;
    }
  }

  @media (max-width: 480px) {
    ${SystemContainer} {
      padding: 12px;
      margin: 4px 0;
    }

    ${SystemSection} {
      padding: 12px;
    }

    ${SystemInfoItem} {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }

    ${SystemInfoLabel} {
      margin-right: 0;
    }

    ${SystemInfoValue} {
      text-align: left;
      font-size: 11px;
    }

    ${SystemUptimeBar} {
      height: 16px;
    }

    ${SystemUptimeLabel} {
      font-size: 9px;
    }

    ${SystemBadge} {
      font-size: 10px;
      padding: 3px 8px;
    }
  }

  /* Theme switching validation - ensure immediate visual updates */
  * {
    transition:
      color 0.1s ease-in-out,
      border-color 0.1s ease-in-out,
      background-color 0.1s ease-in-out,
      text-shadow 0.1s ease-in-out,
      box-shadow 0.1s ease-in-out;
  }
`;
