/**
 * Process List Styled Components
 * CRT-themed styling for process monitoring interface
 */

import styled from 'styled-components';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main container with CRT effects
 */
export const ProcessListContainer = styled.div<{ theme: ThemeConfig }>`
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
export const ProcessListHeader = styled.h2<{ theme: ThemeConfig }>`
  margin: 0 0 16px 0;
  font-size: ${props => props.theme.typography.fontSize.large};
  font-weight: bold;
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  color: ${props => props.theme.colors.accent};
  text-transform: uppercase;
`;

/**
 * Controls container
 */
export const ProcessListControls = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  align-items: center;
`;

/**
 * Search input
 */
export const ProcessSearchInput = styled.input<{ theme: ThemeConfig }>`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 8px 12px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-radius: 2px;
  flex: 1;
  min-width: 200px;

  &::placeholder {
    color: ${props => props.theme.colors.secondary};
  }

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &:hover {
    border-color: ${props => props.theme.colors.accent};
  }
`;

/**
 * Sort select dropdown
 */
export const ProcessSortSelect = styled.select<{ theme: ThemeConfig }>`
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 8px 12px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-radius: 2px;
  min-width: 150px;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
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
 * Process table
 */
export const ProcessTable = styled.table<{ theme: ThemeConfig }>`
  width: 100%;
  border-collapse: collapse;
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
`;

/**
 * Table header
 */
export const ProcessTableHeader = styled.thead<{ theme: ThemeConfig }>`
  border-bottom: 1px solid ${props => props.theme.colors.secondary};
`;

/**
 * Table header cell
 */
export const ProcessTableHeaderCell = styled.th<{
  theme: ThemeConfig;
  $sortable?: boolean;
}>`
  text-align: left;
  padding: 8px 12px;
  font-weight: bold;
  color: ${props => props.theme.colors.accent};
  text-transform: uppercase;
  cursor: ${props => (props.$sortable ? 'pointer' : 'default')};
  user-select: none;

  ${props =>
    props.$sortable &&
    `
    &:hover {
      color: ${props.theme.colors.primary};
      background: ${props.theme.colors.secondary}20;
    }
  `}

  /* Column widths */
  &:nth-child(1) {
    width: 80px;
  } /* PID */
  &:nth-child(2) {
    width: auto;
  } /* NAME */
  &:nth-child(3) {
    width: 100px;
  } /* STATUS */
  &:nth-child(4) {
    width: 120px;
  } /* CPU */
  &:nth-child(5) {
    width: 100px;
  } /* MEMORY */
`;

/**
 * Table body
 */
export const ProcessTableBody = styled.tbody``;

/**
 * Table row
 */
export const ProcessTableRow = styled.tr<{
  theme: ThemeConfig;
  $clickable?: boolean;
}>`
  border-bottom: 1px solid ${props => props.theme.colors.secondary}40;
  cursor: ${props => (props.$clickable ? 'pointer' : 'default')};

  &:hover {
    background: ${props => props.theme.colors.secondary}20;

    ${props =>
      props.$clickable &&
      `
      background: ${props.theme.colors.secondary}30;
    `}
  }

  ${props =>
    props.$clickable &&
    `
    &:active {
      background: ${props.theme.colors.secondary}40;
    }
  `}
`;

/**
 * Table cell
 */
export const ProcessTableCell = styled.td<{
  theme: ThemeConfig;
  $truncate?: boolean;
}>`
  padding: 8px 12px;
  color: ${props => props.theme.colors.primary};
  vertical-align: middle;

  ${props =>
    props.$truncate &&
    `
    max-width: 200px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

/**
 * Process status indicator
 */
export const ProcessStatusIndicator = styled.span<{
  theme: ThemeConfig;
  $color: string;
}>`
  color: ${props => props.$color};
  font-weight: bold;
  font-size: ${props => props.theme.typography.fontSize.small};
  text-transform: uppercase;
`;

/**
 * Usage bar container
 */
export const ProcessUsageBar = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  width: 100%;
  height: 16px;
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 2px;
  overflow: hidden;
`;

/**
 * Usage bar fill
 */
export const ProcessUsageFill = styled.div<{
  theme: ThemeConfig;
  $progress: number;
  $color: string;
}>`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: ${props => props.$progress}%;
  background: ${props => props.$color};
  transition: width 0.3s ease-in-out;
  opacity: 0.7;
`;

/**
 * Usage text overlay
 */
export const ProcessUsageText = styled.span<{ theme: ThemeConfig }>`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: ${props => props.theme.typography.fontSize.small};
  font-weight: bold;
  color: ${props => props.theme.colors.primary};
  text-shadow: 1px 1px 2px ${props => props.theme.colors.background};
  z-index: 1;
`;

/**
 * No data message
 */
export const ProcessNoData = styled.div<{ theme: ThemeConfig }>`
  text-align: center;
  padding: 40px 20px;
  color: ${props => props.theme.colors.secondary};
  font-style: italic;
`;
