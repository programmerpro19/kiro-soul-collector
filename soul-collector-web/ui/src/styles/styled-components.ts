/**
 * Styled Components Utilities for CRT Theme Integration
 * Provides theme-aware styled components following the aesthetic guide
 */

import styled, { css } from 'styled-components';
import { ThemeConfig } from './themes';

/**
 * Theme-aware styled component props
 */
export interface ThemedProps {
  theme: ThemeConfig;
}

/**
 * CRT Text Component with Phosphor Glow
 */
export const CRTText = styled.span<ThemedProps>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  filter: brightness(1.1);
`;

/**
 * CRT Heading Components
 */
export const CRTHeading = styled.h1<ThemedProps>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.xxlarge};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin: 0 0 16px 0;
  font-weight: normal;
`;

export const CRTSubheading = styled.h2<ThemedProps>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.xlarge};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin: 0 0 12px 0;
  font-weight: normal;
`;

/**
 * CRT Button Component
 */
export const CRTButton = styled.button<ThemedProps>`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  padding: 8px 16px;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  text-shadow: ${props => props.theme.effects.phosphorGlow};

  &:hover {
    border-color: ${(props: ThemedProps) => props.theme.colors.accent};
    box-shadow: 0 0 10px ${(props: ThemedProps) => props.theme.colors.glow};
    animation: glitch
      ${(props: ThemedProps) => props.theme.effects.glitchIntensity}s
      ease-in-out;
  }

  &:focus {
    outline: 1px solid ${(props: ThemedProps) => props.theme.colors.accent};
    outline-offset: 2px;
    box-shadow: 0 0 15px ${(props: ThemedProps) => props.theme.colors.glow};
  }

  &:active {
    transform: scale(0.98);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    border-color: ${(props: ThemedProps) => props.theme.colors.secondary};
    box-shadow: none;
  }
`;

/**
 * CRT Input Component
 */
export const CRTInput = styled.input<ThemedProps>`
  background: rgba(0, 0, 0, 0.8);
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  padding: 8px 12px;
  transition: all 0.2s ease-in-out;
  text-shadow: ${props => props.theme.effects.phosphorGlow};

  &::placeholder {
    color: ${(props: ThemedProps) => props.theme.colors.secondary};
    opacity: 0.7;
  }

  &:focus {
    outline: 1px solid ${(props: ThemedProps) => props.theme.colors.accent};
    outline-offset: 2px;
    background: rgba(0, 0, 0, 0.9);
    box-shadow: 0 0 10px ${(props: ThemedProps) => props.theme.colors.glow};
  }
`;

/**
 * CRT Container Component with Scanlines
 */
export const CRTContainer = styled.div<
  ThemedProps & { withScanlines?: boolean }
>`
  position: relative;
  padding: 20px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(1px);

  ${(props: ThemedProps & { withScanlines?: boolean }) =>
    props.withScanlines &&
    css`
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(
          transparent 50%,
          ${props.theme.colors.scanline} 50%
        );
        background-size: 100% 4px;
        pointer-events: none;
        opacity: ${props.theme.effects.scanlineOpacity};
        z-index: 1;
      }
    `}
`;

/**
 * CRT Screen Component with Flicker Effect
 */
export const CRTScreen = styled.div<ThemedProps>`
  position: relative;
  min-height: 100vh;
  background: ${props => props.theme.colors.background};
  overflow-x: hidden;
  overflow-y: auto;

  /* Screen flicker animation */
  animation: screen-flicker
    ${(props: ThemedProps) => props.theme.effects.flickerRate * 50}s infinite;

  @keyframes screen-flicker {
    0%,
    100% {
      opacity: 1;
      filter: brightness(1);
    }
    50% {
      opacity: 0.98;
      filter: brightness(1.02);
    }
  }
`;

/**
 * CRT Panel Component
 */
export const CRTPanel = styled.div<ThemedProps>`
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${props => props.theme.colors.secondary};
  padding: 16px;
  margin: 8px 0;
  position: relative;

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
      ${(props: ThemedProps) => props.theme.colors.scanline} 50%,
      transparent 51%
    );
    background-size: 20px 20px;
    opacity: 0.03;
    pointer-events: none;
  }
`;

/**
 * CRT Progress Bar Component
 */
export const CRTProgressBar = styled.div<ThemedProps & { progress: number }>`
  width: 100%;
  height: 20px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.8);
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    width: ${(props: ThemedProps & { progress: number }) => props.progress}%;
    background: linear-gradient(
      90deg,
      ${(props: ThemedProps & { progress: number }) =>
        props.theme.colors.primary},
      ${(props: ThemedProps & { progress: number }) =>
        props.theme.colors.accent}
    );
    box-shadow: 0 0 10px
      ${(props: ThemedProps & { progress: number }) => props.theme.colors.glow};
    transition: width 0.3s ease-in-out;
  }
`;

/**
 * CRT Alert Component
 */
export const CRTAlert = styled.div<
  ThemedProps & { variant?: 'error' | 'warning' | 'success' }
>`
  padding: 12px 16px;
  border: 1px solid;
  margin: 8px 0;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};

  ${(props: ThemedProps & { variant?: 'error' | 'warning' | 'success' }) => {
    switch (props.variant) {
      case 'error':
        return css`
          color: #ff4444;
          border-color: #ff4444;
          background: rgba(255, 68, 68, 0.1);
          text-shadow: 0 0 10px #ff4444;
        `;
      case 'warning':
        return css`
          color: #ffff44;
          border-color: #ffff44;
          background: rgba(255, 255, 68, 0.1);
          text-shadow: 0 0 10px #ffff44;
        `;
      case 'success':
        return css`
          color: #44ff44;
          border-color: #44ff44;
          background: rgba(68, 255, 68, 0.1);
          text-shadow: 0 0 10px #44ff44;
        `;
      default:
        return css`
          color: ${props.theme.colors.primary};
          border-color: ${props.theme.colors.secondary};
          background: rgba(0, 0, 0, 0.3);
          text-shadow: ${props.theme.effects.phosphorGlow};
        `;
    }
  }}
`;

/**
 * Glitch Animation Keyframes
 */
export const glitchAnimation = css`
  @keyframes glitch {
    0% {
      transform: translate(0);
    }
    20% {
      transform: translate(-2px, 2px);
    }
    40% {
      transform: translate(-2px, -2px);
    }
    60% {
      transform: translate(2px, 2px);
    }
    80% {
      transform: translate(2px, -2px);
    }
    100% {
      transform: translate(0);
    }
  }
`;
