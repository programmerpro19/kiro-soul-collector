/**
 * V2 Mode Navigation Component
 *
 * Enhanced mode navigation that works with the V2 layout system
 * to prevent overlap issues and provide better responsive behavior.
 */

import React from 'react';
import styled from 'styled-components';
import { media, spacing } from '../../styles/responsive';
import { ThemedProps } from '../../styles/styled-components';

/**
 * Mode Navigation Container
 */
const ModeNavigationContainer = styled.div<ThemedProps>`
  display: flex;
  flex-direction: column;
  gap: ${spacing.mobile.sm};

  ${media.tablet} {
    gap: ${spacing.tablet.md};
  }

  ${media.desktop} {
    gap: ${spacing.desktop.lg};
  }

  ${media.wide} {
    gap: ${spacing.wide.xl};
  }
`;

/**
 * Mode Indicator Badge
 */
const ModeIndicator = styled.div<ThemedProps & { mode: 'wasm' | 'backend' }>`
  position: relative;
  padding: ${spacing.mobile.sm} ${spacing.mobile.md};
  background: ${props =>
    props.mode === 'wasm' ? 'rgba(255, 165, 0, 0.2)' : 'rgba(0, 255, 65, 0.2)'};
  border: 1px solid
    ${props => (props.mode === 'wasm' ? '#ffa500' : props.theme.colors.primary)};
  border-radius: 4px;
  color: ${props =>
    props.mode === 'wasm' ? '#ffa500' : props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: ${spacing.mobile.sm};

  /* Responsive sizing */
  ${media.tablet} {
    padding: ${spacing.tablet.sm} ${spacing.tablet.md};
    font-size: ${props => props.theme.typography.fontSize.medium};
    gap: ${spacing.tablet.sm};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.sm} ${spacing.desktop.md};
    gap: ${spacing.desktop.sm};
  }

  ${media.wide} {
    padding: ${spacing.wide.sm} ${spacing.wide.md};
    gap: ${spacing.wide.sm};
  }

  &::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${props =>
      props.mode === 'wasm' ? '#ffa500' : props.theme.colors.primary};
    animation: ${props =>
      props.mode === 'backend' ? 'pulse 2s infinite' : 'none'};

    /* Responsive indicator size */
    ${media.tablet} {
      width: 10px;
      height: 10px;
    }

    ${media.desktop} {
      width: 12px;
      height: 12px;
    }
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.3;
    }
  }
`;

/**
 * V2 Enhancement Badge
 */
const V2Badge = styled.div<ThemedProps>`
  position: absolute;
  top: -6px;
  right: -6px;
  background: ${props => props.theme.colors.accent};
  color: ${props => props.theme.colors.background};
  padding: 2px 6px;
  font-size: 10px;
  border-radius: 2px;
  font-weight: bold;
  letter-spacing: 0.5px;
  z-index: 10;

  /* Responsive badge sizing */
  ${media.tablet} {
    top: -8px;
    right: -8px;
    padding: 3px 8px;
    font-size: 11px;
  }

  ${media.desktop} {
    padding: 4px 10px;
    font-size: 12px;
  }
`;

/**
 * Navigation Links Container
 */
const NavigationLinks = styled.div<ThemedProps>`
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: rgba(0, 0, 0, 0.7);
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;
  padding: ${spacing.mobile.sm};

  /* Responsive padding */
  ${media.tablet} {
    padding: ${spacing.tablet.sm};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.sm};
  }

  ${media.wide} {
    padding: ${spacing.wide.sm};
  }
`;

/**
 * Navigation Link
 */
const NavigationLink = styled.a<ThemedProps & { $active?: boolean }>`
  display: block;
  padding: 6px 12px;
  color: ${props =>
    props.$active ? props.theme.colors.accent : props.theme.colors.secondary};
  text-decoration: none;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: 11px;
  letter-spacing: 0.5px;
  border: 1px solid
    ${props =>
      props.$active ? props.theme.colors.accent : props.theme.colors.secondary};
  border-radius: 2px;
  background: ${props =>
    props.$active ? `${props.theme.colors.accent}10` : 'transparent'};
  transition: all 0.2s ease;
  cursor: pointer;

  /* Responsive link sizing */
  ${media.tablet} {
    padding: 8px 14px;
    font-size: 12px;
  }

  ${media.desktop} {
    padding: 10px 16px;
    font-size: 13px;
  }

  ${media.wide} {
    padding: 12px 18px;
    font-size: 14px;
  }

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
    animation: glitch 0.3s ease-in-out;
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

/**
 * Connection Status Display
 */
const ConnectionStatus = styled.div<
  ThemedProps & {
    $status: 'connected' | 'disconnected' | 'connecting' | 'error';
  }
>`
  padding: 4px 8px;
  font-size: 10px;
  color: ${props => {
    switch (props.$status) {
      case 'connected':
        return '#00ff00';
      case 'connecting':
        return '#ffff00';
      case 'error':
        return '#ff4444';
      case 'disconnected':
        return '#ff4444';
      default:
        return props.theme.colors.secondary;
    }
  }};
  border-top: 1px solid ${props => props.theme.colors.secondary};
  margin-top: 4px;
  padding-top: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: ${props => props.theme.typography.fontFamily};

  /* Responsive status sizing */
  ${media.tablet} {
    padding: 6px 10px;
    font-size: 11px;
    gap: 8px;
  }

  ${media.desktop} {
    padding: 8px 12px;
    font-size: 12px;
    gap: 10px;
  }

  &::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    animation: ${props =>
      props.$status === 'connecting' ? 'pulse 1s infinite' : 'none'};

    /* Responsive indicator size */
    ${media.tablet} {
      width: 8px;
      height: 8px;
    }

    ${media.desktop} {
      width: 10px;
      height: 10px;
    }
  }
`;

/**
 * V2 Mode Navigation Props
 */
export interface V2ModeNavigationProps {
  /** Current mode */
  mode: 'wasm' | 'backend';

  /** Current version */
  version: 'v1' | 'v2';

  /** Connection status for backend mode */
  connectionStatus?: 'connected' | 'disconnected' | 'connecting' | 'error';

  /** Connection status component for enhanced status display */
  connectionStatusComponent?: React.ReactNode;

  /** Test ID for component testing */
  'data-testid'?: string;
}

/**
 * V2 Mode Navigation Component
 *
 * Provides mode switching navigation that integrates with the V2 layout
 * system to prevent overlap issues.
 */
export const V2ModeNavigation: React.FC<V2ModeNavigationProps> = ({
  mode,
  version,
  connectionStatus = 'disconnected',
  connectionStatusComponent,
  'data-testid': testId,
}) => {
  const currentPath = window.location.pathname;

  return (
    <ModeNavigationContainer data-testid={testId}>
      <div style={{ position: 'relative' }}>
        <ModeIndicator mode={mode}>
          {mode.toUpperCase()} MODE {version.toUpperCase()}
        </ModeIndicator>
        {version === 'v2' && <V2Badge>NEW</V2Badge>}
      </div>

      <NavigationLinks>
        <NavigationLink href="/wasm/v1" $active={currentPath === '/wasm/v1'}>
          ▸ WASM V1
        </NavigationLink>

        <NavigationLink href="/wasm/v2" $active={currentPath === '/wasm/v2'}>
          ▸ WASM V2
        </NavigationLink>

        <NavigationLink
          href="/full-soul/v1"
          $active={currentPath === '/full-soul/v1'}
        >
          ▸ Backend V1
        </NavigationLink>

        <NavigationLink
          href="/full-soul/v2"
          $active={currentPath === '/full-soul/v2'}
        >
          ▸ Backend V2
        </NavigationLink>

        {/* Connection Status */}
        {mode === 'backend' && connectionStatusComponent ? (
          <div
            style={{
              borderTop: '1px solid var(--color-secondary)',
              marginTop: '4px',
              paddingTop: '8px',
            }}
          >
            {connectionStatusComponent}
          </div>
        ) : mode === 'backend' ? (
          <ConnectionStatus $status={connectionStatus}>
            {connectionStatus === 'connected' && 'Server Online'}
            {connectionStatus === 'connecting' && 'Connecting...'}
            {connectionStatus === 'disconnected' && 'Server Offline'}
            {connectionStatus === 'error' && 'Connection Error'}
          </ConnectionStatus>
        ) : (
          <ConnectionStatus $status="connected">Browser-based</ConnectionStatus>
        )}
      </NavigationLinks>
    </ModeNavigationContainer>
  );
};

export default V2ModeNavigation;
