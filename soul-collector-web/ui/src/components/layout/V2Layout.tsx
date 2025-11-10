/**
 * V2 Layout System Component
 *
 * Implements CSS Grid layout to prevent UI element overlap and provide
 * responsive design across different screen sizes.
 *
 * Addresses Requirements:
 * - 4.1: Implement CSS Grid layout to prevent overlap
 * - 4.2: Ensure all UI boxes and components are distinctly visible
 * - 4.3: Create responsive layout that works across different screen sizes
 * - 4.4: Proper z-index management for layered components
 */

import React from 'react';
import styled from 'styled-components';
import { media, spacing } from '../../styles/responsive';
import { ThemedProps } from '../../styles/styled-components';

/**
 * Main V2 Layout Container using CSS Grid
 */
const V2LayoutContainer = styled.div<ThemedProps>`
  display: grid;
  min-height: 100vh;
  width: 100%;
  background: ${props => props.theme.colors.background};

  /* Mobile-first grid layout */
  grid-template-areas:
    'header header header'
    'mode-nav theme-switcher theme-switcher'
    'main main main'
    'footer footer footer';

  grid-template-rows: auto auto 1fr auto;
  grid-template-columns: auto 1fr auto;

  gap: ${spacing.mobile.sm};
  padding: ${spacing.mobile.sm};

  /* Tablet layout */
  ${media.tablet} {
    grid-template-areas:
      'mode-nav header theme-switcher'
      'main main main'
      'footer footer footer';

    grid-template-rows: auto 1fr auto;
    grid-template-columns: auto 1fr auto;

    gap: ${spacing.tablet.md};
    padding: ${spacing.tablet.md};
  }

  /* Desktop layout */
  ${media.desktop} {
    grid-template-areas:
      'mode-nav header theme-switcher'
      'main main main'
      'footer footer footer';

    gap: ${spacing.desktop.lg};
    padding: ${spacing.desktop.lg};
  }

  /* Wide screen layout */
  ${media.wide} {
    gap: ${spacing.wide.xl};
    padding: ${spacing.wide.xl};
  }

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
 * Header Area - Contains main title and subtitle
 */
const HeaderArea = styled.header<ThemedProps>`
  grid-area: header;
  text-align: center;
  z-index: 10;

  /* Ensure header content doesn't overlap with navigation */
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  /* Responsive padding */
  padding: ${spacing.mobile.md} ${spacing.mobile.sm};

  ${media.tablet} {
    padding: ${spacing.tablet.lg} ${spacing.tablet.md};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.xl} ${spacing.desktop.lg};
  }

  ${media.wide} {
    padding: ${spacing.wide.xxl} ${spacing.wide.xl};
  }
`;

/**
 * Mode Navigation Area - Contains mode indicator and navigation
 */
const ModeNavigationArea = styled.div<ThemedProps>`
  grid-area: mode-nav;
  z-index: 100;

  /* Ensure proper alignment */
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;

  /* Responsive positioning */
  ${media.maxTablet} {
    /* On mobile, center the mode navigation */
    align-items: center;
    justify-content: center;
  }
`;

/**
 * Theme Switcher Area - Contains theme switching controls
 */
const ThemeSwitcherArea = styled.div<ThemedProps>`
  grid-area: theme-switcher;
  z-index: 100;

  /* Ensure proper alignment */
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;

  /* Responsive positioning */
  ${media.maxTablet} {
    /* On mobile, center the theme switcher */
    align-items: center;
    justify-content: center;
  }
`;

/**
 * Main Content Area - Contains dashboard components
 */
const MainContentArea = styled.main<ThemedProps>`
  grid-area: main;
  z-index: 1;

  /* Ensure content area takes available space */
  width: 100%;
  overflow-x: hidden;
  overflow-y: auto;

  /* Add subtle background for content separation */
  background: rgba(0, 0, 0, 0.1);
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 4px;

  /* Responsive padding */
  padding: ${spacing.mobile.md};

  ${media.tablet} {
    padding: ${spacing.tablet.lg};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.xl};
  }

  ${media.wide} {
    padding: ${spacing.wide.xxl};
  }

  /* CRT scanline effect */
  position: relative;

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

  /* Ensure content is above scanlines */
  > * {
    position: relative;
    z-index: 2;
  }
`;

/**
 * Footer Area - Optional footer content
 */
const FooterArea = styled.footer<ThemedProps>`
  grid-area: footer;
  z-index: 10;

  /* Center footer content */
  display: flex;
  justify-content: center;
  align-items: center;

  /* Minimal footer styling */
  padding: ${spacing.mobile.sm};
  border-top: 1px solid ${props => props.theme.colors.secondary};

  ${media.tablet} {
    padding: ${spacing.tablet.md};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.lg};
  }

  ${media.wide} {
    padding: ${spacing.wide.xl};
  }
`;

/**
 * V2 Layout Component Props
 */
export interface V2LayoutProps {
  /** Header content (title, subtitle) */
  header: React.ReactNode;

  /** Mode navigation content */
  modeNavigation: React.ReactNode;

  /** Theme switcher content */
  themeSwitcher: React.ReactNode;

  /** Main dashboard content */
  children: React.ReactNode;

  /** Optional footer content */
  footer?: React.ReactNode;

  /** Test ID for component testing */
  'data-testid'?: string;
}

/**
 * V2 Layout Component
 *
 * Provides a structured grid layout that prevents UI element overlap
 * and ensures responsive behavior across all screen sizes.
 */
export const V2Layout: React.FC<V2LayoutProps> = ({
  header,
  modeNavigation,
  themeSwitcher,
  children,
  footer,
  'data-testid': testId,
}) => {
  return (
    <V2LayoutContainer data-testid={testId}>
      <HeaderArea>{header}</HeaderArea>

      <ModeNavigationArea>{modeNavigation}</ModeNavigationArea>

      <ThemeSwitcherArea>{themeSwitcher}</ThemeSwitcherArea>

      <MainContentArea>{children}</MainContentArea>

      {footer && <FooterArea>{footer}</FooterArea>}
    </V2LayoutContainer>
  );
};

/**
 * Export layout areas for external styling if needed
 */
export {
  FooterArea,
  HeaderArea,
  MainContentArea,
  ModeNavigationArea,
  ThemeSwitcherArea,
  V2LayoutContainer,
};
