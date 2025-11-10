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
 * Mode Selector Container
 */
const ModeSelectorContainer = styled.div<ThemedProps>`
  position: relative;
  display: inline-block;
`;

/**
 * Mode Indicator Badge (now clickable)
 */
const ModeIndicator = styled.button<
  ThemedProps & { mode: 'wasm' | 'backend'; $isOpen: boolean }
>`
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
  cursor: pointer;
  transition: all 0.2s ease;
  width: 100%;
  justify-content: space-between;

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

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
    animation: glitch 0.3s ease-in-out;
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

  &::after {
    content: '${props => (props.$isOpen ? '▲' : '▼')}';
    font-size: 10px;
    margin-left: auto;
    transition: transform 0.2s ease;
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
 * Mode Dropdown Menu
 */
const ModeDropdown = styled.div<ThemedProps & { $isOpen: boolean }>`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.95);
  border: 1px solid ${props => props.theme.colors.secondary};
  border-top: none;
  border-radius: 0 0 4px 4px;
  max-height: ${props => (props.$isOpen ? '400px' : '0')};
  overflow: hidden;
  transition: max-height 0.3s ease;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.8);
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
 * Mode Option in Dropdown
 */
const ModeOption = styled.a<ThemedProps & { $active?: boolean }>`
  display: block;
  padding: 4px 8px;
  color: ${props =>
    props.$active ? props.theme.colors.accent : props.theme.colors.primary};
  text-decoration: none;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: 11px;
  letter-spacing: 0.3px;
  background: ${props =>
    props.$active ? `${props.theme.colors.accent}20` : 'transparent'};
  transition: all 0.2s ease;
  cursor: pointer;
  border-bottom: 1px solid ${props => props.theme.colors.secondary}30;
  line-height: 1.2;

  /* Responsive option sizing */
  ${media.tablet} {
    padding: 5px 10px;
    font-size: 12px;
  }

  ${media.desktop} {
    padding: 6px 12px;
    font-size: 12px;
  }

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: ${props => `${props.theme.colors.accent}30`};
    color: ${props => props.theme.colors.accent};
    box-shadow: inset 0 0 10px ${props => props.theme.colors.glow};
  }

  &::before {
    content: '${props => (props.$active ? '●' : '○')}';
    margin-right: 6px;
    color: ${props =>
      props.$active ? props.theme.colors.accent : props.theme.colors.secondary};
    font-size: 8px;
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
 * system to prevent overlap issues. Now features a functional dropdown
 * for mode selection.
 */
export const V2ModeNavigation: React.FC<V2ModeNavigationProps> = ({
  mode,
  version,
  connectionStatus = 'disconnected',
  connectionStatusComponent,
  'data-testid': testId,
}) => {
  const currentPath = window.location.pathname;
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('[data-mode-selector]')) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isDropdownOpen]);

  const handleModeIndicatorClick = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleModeSelect = (href: string) => {
    setIsDropdownOpen(false);
    window.location.href = href;
  };

  // Define available modes with their display names and paths
  const availableModes = [
    {
      path: '/wasm/v2',
      label: 'WASM V2',
      description: 'Browser-based monitoring',
      isNew: true,
    },
    {
      path: '/full-soul/v2',
      label: 'BACKEND V2',
      description: 'Full system access',
      isNew: true,
    },
    {
      path: '/wasm/v1',
      label: 'WASM V1',
      description: 'Legacy browser mode',
      isNew: false,
    },
    {
      path: '/full-soul/v1',
      label: 'BACKEND V1',
      description: 'Legacy backend mode',
      isNew: false,
    },
  ];

  const currentMode = availableModes.find(m => m.path === currentPath);
  const displayLabel = currentMode
    ? currentMode.label
    : `${mode.toUpperCase()} MODE ${version.toUpperCase()}`;

  return (
    <ModeNavigationContainer data-testid={testId}>
      <ModeSelectorContainer data-mode-selector>
        <div style={{ position: 'relative' }}>
          <ModeIndicator
            mode={mode}
            $isOpen={isDropdownOpen}
            onClick={handleModeIndicatorClick}
          >
            <span>{displayLabel}</span>
          </ModeIndicator>
          {version === 'v2' && <V2Badge>NEW</V2Badge>}
        </div>

        <ModeDropdown $isOpen={isDropdownOpen}>
          {availableModes.map(modeOption => (
            <ModeOption
              key={modeOption.path}
              href={modeOption.path}
              $active={currentPath === modeOption.path}
              onClick={e => {
                e.preventDefault();
                handleModeSelect(modeOption.path);
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ lineHeight: '1.1' }}>{modeOption.label}</div>
                  <div
                    style={{
                      fontSize: '9px',
                      opacity: 0.6,
                      marginTop: '1px',
                      lineHeight: '1.0',
                    }}
                  >
                    {modeOption.description}
                  </div>
                </div>
                {modeOption.isNew && (
                  <span
                    style={{
                      fontSize: '8px',
                      background: 'var(--color-accent)',
                      color: 'var(--color-background)',
                      padding: '1px 3px',
                      borderRadius: '1px',
                      fontWeight: 'bold',
                    }}
                  >
                    NEW
                  </span>
                )}
              </div>
            </ModeOption>
          ))}
        </ModeDropdown>
      </ModeSelectorContainer>

      {/* Connection Status - only show when dropdown is closed */}
      {!isDropdownOpen && (
        <div style={{ marginTop: '8px' }}>
          {mode === 'backend' && connectionStatusComponent ? (
            <div
              style={{
                padding: '8px',
                border: '1px solid var(--color-secondary)',
                borderRadius: '4px',
                background: 'rgba(0, 0, 0, 0.7)',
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
            <ConnectionStatus $status="connected">
              Browser-based
            </ConnectionStatus>
          )}
        </div>
      )}
    </ModeNavigationContainer>
  );
};

export default V2ModeNavigation;
