/**
 * Diagnostic Panel Styled Components
 *
 * CRT-themed styling for the diagnostic information panel
 */

import styled from 'styled-components';

export const DiagnosticContainer = styled.div`
  border: 1px solid ${props => props.theme.colors.secondary};
  background: ${props => props.theme.colors.background};
  padding: 16px;
  margin: 8px 0;
  font-family: ${props => props.theme.typography.fontFamily};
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
`;

export const DiagnosticHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
`;

export const DiagnosticSection = styled.div`
  margin-bottom: 12px;
  border: 1px solid ${props => props.theme.colors.secondary}40;
  background: ${props => props.theme.colors.background}80;
`;

export const DiagnosticCollapsible = styled.div`
  /* Container for collapsible sections */
`;

export const DiagnosticToggle = styled.div<{ $expanded: boolean }>`
  cursor: pointer;
  padding: 8px 12px;
  background: ${props => props.theme.colors.secondary}20;
  border-bottom: ${props =>
    props.$expanded ? `1px solid ${props.theme.colors.secondary}40` : 'none'};
  transition: background-color 0.2s ease;

  &:hover {
    background: ${props => props.theme.colors.secondary}30;
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &::before {
    content: '${props => (props.$expanded ? '▼' : '▶')}';
    margin-right: 8px;
    color: ${props => props.theme.colors.accent};
    font-size: 10px;
  }
`;

export const DiagnosticSectionHeader = styled.div`
  color: ${props => props.theme.colors.primary};
  font-weight: bold;
  font-size: 13px;
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  letter-spacing: 1px;
`;

export const DiagnosticDetails = styled.div`
  padding: 12px;
`;

export const DiagnosticItem = styled.div`
  margin-bottom: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;

  &:last-child {
    margin-bottom: 0;
  }
`;

export const DiagnosticLabel = styled.div`
  color: ${props => props.theme.colors.secondary};
  font-size: 12px;
  font-weight: bold;
  min-width: 140px;
`;

export const DiagnosticValue = styled.div`
  color: ${props => props.theme.colors.primary};
  font-size: 12px;
  font-family: monospace;
  text-shadow: ${props => props.theme.effects.phosphorGlow};
`;

export const DiagnosticStatus = styled.div<{
  $status: 'success' | 'warning' | 'error' | 'info';
}>`
  font-size: 11px;
  font-weight: bold;
  padding: 2px 6px;
  border-radius: 2px;
  display: inline-block;
  text-shadow: none;

  ${props => {
    switch (props.$status) {
      case 'success':
        return `
          color: #00ff00;
          background: #00ff0020;
          border: 1px solid #00ff0040;
        `;
      case 'warning':
        return `
          color: #ffaa00;
          background: #ffaa0020;
          border: 1px solid #ffaa0040;
        `;
      case 'error':
        return `
          color: #ff4444;
          background: #ff444420;
          border: 1px solid #ff444440;
        `;
      case 'info':
        return `
          color: ${props.theme.colors.accent};
          background: ${props.theme.colors.accent}20;
          border: 1px solid ${props.theme.colors.accent}40;
        `;
      default:
        return `
          color: ${props.theme.colors.primary};
          background: ${props.theme.colors.primary}20;
          border: 1px solid ${props.theme.colors.primary}40;
        `;
    }
  }}
`;

export const DiagnosticCode = styled.pre`
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.secondary}60;
  padding: 8px;
  margin: 4px 0;
  font-size: 10px;
  font-family: monospace;
  color: ${props => props.theme.colors.secondary};
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 120px;
  overflow-y: auto;

  /* Custom scrollbar for CRT theme */
  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-track {
    background: ${props => props.theme.colors.background};
  }

  &::-webkit-scrollbar-thumb {
    background: ${props => props.theme.colors.secondary}60;
    border-radius: 2px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: ${props => props.theme.colors.secondary}80;
  }
`;

export const DiagnosticActions = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 8px;
  padding: 12px;
`;

export const DiagnosticButton = styled.button`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 8px 12px;
  font-size: 11px;
  font-family: ${props => props.theme.typography.fontFamily};
  cursor: pointer;
  transition: all 0.2s ease;
  text-shadow: ${props => props.theme.effects.phosphorGlow};

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
    animation: glitch 0.3s ease-in-out;
  }

  &:active {
    transform: translateY(1px);
  }

  &:focus {
    outline: 1px solid ${props => props.theme.colors.accent};
    outline-offset: 2px;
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
