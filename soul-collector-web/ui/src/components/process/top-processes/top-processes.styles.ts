/**
 * Top Processes Component Styles
 *
 * CRT-themed styled components for the top processes display.
 * Follows the aesthetic guide for consistent theming.
 */

import styled from 'styled-components';

export const TopProcessesContainer = styled.div`
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;
  padding: var(--card-padding-v2, 14px);
  margin: var(--component-gap-v2, 12px) 0;
  position: relative;

  /* CRT scanlines effect */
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
  }

  /* Loading state */
  &.crt-loading {
    opacity: 0.7;

    .crt-text {
      text-align: center;
      color: ${props => props.theme.colors.secondary};
      font-style: italic;
    }
  }
`;

export const TopProcessesHeader = styled.h3`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin: 0 0 var(--spacing-v2-medium, 12px) 0;
  text-align: center;
  text-transform: uppercase;
`;

export const TopProcessesTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
`;

export const TopProcessesTableHeader = styled.thead`
  border-bottom: 1px solid ${props => props.theme.colors.secondary};
`;

export const TopProcessesTableBody = styled.tbody``;

export const TopProcessesTableRow = styled.tr<{ $clickable?: boolean }>`
  border-bottom: 1px solid ${props => `${props.theme.colors.secondary}40`};
  transition: all 0.2s ease-in-out;

  ${props =>
    props.$clickable &&
    `
    cursor: pointer;
    
    &:hover {
      background: ${props.theme.colors.secondary}20;
      border-color: ${props.theme.colors.accent};
      box-shadow: 0 0 5px ${props.theme.colors.glow};
    }
  `}

  &:last-child {
    border-bottom: none;
  }
`;

export const TopProcessesTableHeaderCell = styled.th`
  color: ${props => props.theme.colors.accent};
  text-align: left;
  padding: var(--spacing-v2-small, 6px) var(--spacing-v2-small, 6px);
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  border-bottom: 1px solid ${props => props.theme.colors.secondary};
`;

export const TopProcessesTableCell = styled.td<{ $truncate?: boolean }>`
  color: ${props => props.theme.colors.primary};
  padding: var(--spacing-v2-small, 6px) var(--spacing-v2-small, 6px);
  vertical-align: middle;
  text-shadow: ${props => props.theme.effects.phosphorGlow};

  ${props =>
    props.$truncate &&
    `
    max-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const ProcessUsageBar = styled.div`
  position: relative;
  width: 60px;
  height: 12px;
  background: ${props => `${props.theme.colors.secondary}40`};
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 2px;
  overflow: hidden;
`;

export const ProcessUsageFill = styled.div<{
  $progress: number;
  $color: string;
}>`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: ${props => Math.max(0, Math.min(100, props.$progress))}%;
  background: ${props => props.$color};
  transition: width 0.3s ease-in-out;
  box-shadow: 0 0 3px ${props => props.$color}80;
`;

export const ProcessUsageText = styled.span`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 10px;
  color: ${props => props.theme.colors.primary};
  text-shadow: 1px 1px 2px ${props => props.theme.colors.background};
  font-weight: bold;
  z-index: 1;
`;

export const ProcessStatusIndicator = styled.span<{ $color: string }>`
  color: ${props => props.$color};
  font-size: 11px;
  font-weight: bold;
  text-transform: uppercase;
  text-shadow: 0 0 3px ${props => props.$color}80;
`;

export const TopProcessesNoData = styled.div`
  text-align: center;
  color: ${props => props.theme.colors.secondary};
  font-style: italic;
  padding: var(--spacing-v2-large, 18px);
`;

export const TopProcessesControls = styled.div`
  display: flex;
  justify-content: center;
  margin-top: var(--spacing-v2-medium, 12px);
  padding-top: var(--spacing-v2-small, 6px);
  border-top: 1px solid ${props => `${props.theme.colors.secondary}40`};
`;

export const ShowMoreButton = styled.button`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  padding: var(--spacing-v2-small, 6px) var(--spacing-v2-medium, 12px);
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  text-transform: uppercase;
  letter-spacing: 0.5px;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
    text-shadow: ${props => props.theme.effects.phosphorGlow};

    /* Glitch effect on hover */
    animation: glitch 0.3s ease-in-out;
  }

  &:focus {
    outline: 1px solid ${props => props.theme.colors.accent};
    outline-offset: 2px;
  }

  &:active {
    transform: scale(0.98);
  }

  @keyframes glitch {
    0% {
      transform: translate(0);
    }
    20% {
      transform: translate(-1px, 1px);
    }
    40% {
      transform: translate(-1px, -1px);
    }
    60% {
      transform: translate(1px, 1px);
    }
    80% {
      transform: translate(1px, -1px);
    }
    100% {
      transform: translate(0);
    }
  }
`;
