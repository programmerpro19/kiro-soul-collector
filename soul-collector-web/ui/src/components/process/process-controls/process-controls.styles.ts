/**
 * Process Controls Styled Components
 * CRT-themed styling for process monitoring controls interface
 */

import styled from 'styled-components';
import { ThemeConfig } from '../../../styles/themes';

/**
 * Main container with CRT effects
 */
export const ProcessControlsContainer = styled.div<{ theme: ThemeConfig }>`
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
export const ProcessControlsHeader = styled.h2<{ theme: ThemeConfig }>`
  margin: 0 0 20px 0;
  font-size: ${props => props.theme.typography.fontSize.large};
  font-weight: bold;
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  color: ${props => props.theme.colors.accent};
  text-transform: uppercase;
`;

/**
 * Control section container
 */
export const ControlSection = styled.div`
  margin-bottom: 24px;

  &:last-child {
    margin-bottom: 0;
  }
`;

/**
 * Section title
 */
export const SectionTitle = styled.h3<{ theme: ThemeConfig }>`
  margin: 0 0 12px 0;
  font-size: ${props => props.theme.typography.fontSize.medium};
  font-weight: bold;
  color: ${props => props.theme.colors.accent};
  text-transform: uppercase;
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-bottom: 1px solid ${props => props.theme.colors.secondary};
  padding-bottom: 4px;
`;

/**
 * Control row container
 */
export const ControlRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;

  &:last-child {
    margin-bottom: 0;
  }
`;

/**
 * Control label
 */
export const ControlLabel = styled.label<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => props.theme.colors.primary};
  text-transform: uppercase;
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  min-width: 140px;
  font-weight: bold;
`;

/**
 * Basic control input
 */
export const ControlInput = styled.input<{ theme: ThemeConfig }>`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 6px 10px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-radius: 2px;
  width: 80px;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 6px ${props => props.theme.colors.glow};
  }

  &:hover {
    border-color: ${props => props.theme.colors.accent};
  }
`;

/**
 * Control select dropdown
 */
export const ControlSelect = styled.select<{ theme: ThemeConfig }>`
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
 * Control button
 */
export const ControlButton = styled.button<{ theme: ThemeConfig }>`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 8px 16px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-radius: 2px;
  cursor: pointer;
  text-transform: uppercase;

  &:hover:not(:disabled) {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 6px ${props => props.theme.colors.glow};
  }

  &:active:not(:disabled) {
    background: ${props => props.theme.colors.secondary}20;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Button variants */
  &.crt-button-primary {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
  }

  &.crt-button-secondary {
    border-color: ${props => props.theme.colors.secondary};
    color: ${props => props.theme.colors.secondary};
  }

  &.crt-button-small {
    padding: 4px 8px;
    font-size: ${props => props.theme.typography.fontSize.small};
  }
`;

/**
 * Toggle switch container
 */
export const ToggleSwitch = styled.div<{
  theme: ThemeConfig;
  $enabled: boolean;
}>`
  position: relative;
  width: 50px;
  height: 24px;
  background: ${props =>
    props.$enabled
      ? props.theme.colors.accent + '40'
      : props.theme.colors.secondary + '40'};
  border: 1px solid
    ${props =>
      props.$enabled
        ? props.theme.colors.accent
        : props.theme.colors.secondary};
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 6px ${props => props.theme.colors.glow};
  }
`;

/**
 * Toggle slider
 */
export const ToggleSlider = styled.div<{
  theme: ThemeConfig;
  $enabled: boolean;
}>`
  position: absolute;
  top: 2px;
  left: ${props => (props.$enabled ? '26px' : '2px')};
  width: 18px;
  height: 18px;
  background: ${props =>
    props.$enabled ? props.theme.colors.accent : props.theme.colors.secondary};
  border-radius: 50%;
  transition: all 0.3s ease;
  box-shadow: 0 0 4px
    ${props => (props.$enabled ? props.theme.colors.glow : 'transparent')};
`;

/**
 * Threshold configuration grid
 */
export const ThresholdGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin-bottom: 16px;

  @media (min-width: 600px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (min-width: 900px) {
    grid-template-columns: repeat(3, 1fr);
  }
`;

/**
 * Individual threshold item
 */
export const ThresholdItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

/**
 * Threshold label
 */
export const ThresholdLabel = styled.label<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => props.theme.colors.primary};
  text-transform: uppercase;
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  font-weight: bold;
`;

/**
 * Threshold input group
 */
export const ThresholdInputGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

/**
 * Threshold input
 */
export const ThresholdInput = styled.input<{ theme: ThemeConfig }>`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 6px 10px;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  border-radius: 2px;
  width: 60px;
  text-align: center;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 6px ${props => props.theme.colors.glow};
  }

  &:hover {
    border-color: ${props => props.theme.colors.accent};
  }
`;

/**
 * Threshold unit label
 */
export const ThresholdUnit = styled.span<{ theme: ThemeConfig }>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => props.theme.colors.secondary};
  font-weight: bold;
`;

/**
 * Export section container
 */
export const ExportSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;

  @media (min-width: 600px) {
    flex-direction: row;
    justify-content: space-between;
  }
`;

/**
 * Export button group
 */
export const ExportButtonGroup = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 4px;
`;

/**
 * Status indicator
 */
export const StatusIndicator = styled.div<{
  theme: ThemeConfig;
  $active: boolean;
}>`
  display: flex;
  align-items: center;
  gap: 6px;

  &::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${props =>
      props.$active ? props.theme.colors.accent : props.theme.colors.secondary};
    box-shadow: ${props =>
      props.$active ? `0 0 6px ${props.theme.colors.glow}` : 'none'};
  }
`;

/**
 * Status text
 */
export const StatusText = styled.span<{
  theme: ThemeConfig;
  $alert?: boolean;
}>`
  font-size: ${props => props.theme.typography.fontSize.small};
  color: ${props => (props.$alert ? '#ff4444' : props.theme.colors.primary)};
  font-weight: bold;
  text-transform: uppercase;
`;
