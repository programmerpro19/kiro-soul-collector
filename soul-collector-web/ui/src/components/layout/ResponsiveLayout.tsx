/**
 * Responsive Layout Component
 * Provides adaptive grid layout that adjusts based on screen size
 */

import React, { ReactNode } from 'react';
import styled from 'styled-components';
import {
  ResponsiveContainer,
  ResponsiveGrid,
  ResponsiveMetricCard,
  media,
  spacing,
} from '../../styles/responsive';
import { ThemeConfig } from '../../styles/themes';
import { useTheme } from '../themes/ThemeProvider';

/**
 * Layout Props Interface
 */
interface ResponsiveLayoutProps {
  children: ReactNode;
  className?: string;
  fullHeight?: boolean;
  withScanlines?: boolean;
  autoFit?: boolean;
}

/**
 * Main Layout Container
 */
const LayoutContainer = styled.div<{
  theme: ThemeConfig;
  $fullHeight?: boolean;
}>`
  position: relative;
  width: 100%;
  min-height: ${props => (props.$fullHeight ? '100vh' : 'auto')};
  background: ${props => props.theme.colors.background};
  padding: ${spacing.mobile.sm};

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
 * Responsive Layout Component
 */
export const ResponsiveLayout: React.FC<ResponsiveLayoutProps> = ({
  children,
  className = '',
  fullHeight = false,
  withScanlines = true,
  autoFit = false,
}) => {
  const { themeConfig } = useTheme();

  return (
    <LayoutContainer
      theme={themeConfig}
      $fullHeight={fullHeight}
      className={className}
    >
      <ResponsiveContainer
        theme={themeConfig}
        withScanlines={withScanlines}
        fullHeight={fullHeight}
      >
        <ResponsiveGrid
          theme={themeConfig}
          className={autoFit ? 'auto-fit' : ''}
        >
          {children}
        </ResponsiveGrid>
      </ResponsiveContainer>
    </LayoutContainer>
  );
};

/**
 * Metric Card Wrapper Component
 */
interface MetricCardProps {
  children: ReactNode;
  title?: string;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  children,
  title,
  className = '',
}) => {
  const { themeConfig } = useTheme();

  return (
    <ResponsiveMetricCard theme={themeConfig} className={className}>
      {title && <MetricCardTitle theme={themeConfig}>{title}</MetricCardTitle>}
      <MetricCardContent>{children}</MetricCardContent>
    </ResponsiveMetricCard>
  );
};

/**
 * Metric Card Title
 */
const MetricCardTitle = styled.h3<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.large};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  margin: 0 0 ${spacing.mobile.md} 0;
  font-weight: normal;
  text-align: center;
  position: relative;
  z-index: 2;

  ${media.tablet} {
    margin: 0 0 ${spacing.tablet.md} 0;
    font-size: ${props => props.theme.typography.fontSize.xlarge};
  }

  ${media.desktop} {
    margin: 0 0 ${spacing.desktop.lg} 0;
  }

  ${media.wide} {
    margin: 0 0 ${spacing.wide.xl} 0;
    font-size: ${props => props.theme.typography.fontSize.xxlarge};
  }
`;

/**
 * Metric Card Content
 */
const MetricCardContent = styled.div`
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: ${spacing.mobile.sm};

  ${media.tablet} {
    gap: ${spacing.tablet.sm};
  }

  ${media.desktop} {
    gap: ${spacing.desktop.md};
  }

  ${media.wide} {
    gap: ${spacing.wide.lg};
  }
`;

/**
 * Responsive Dashboard Layout
 */
interface DashboardLayoutProps {
  children: ReactNode;
  sidebar?: ReactNode;
  header?: ReactNode;
  className?: string;
}

const DashboardContainer = styled.div<{ theme: ThemeConfig }>`
  display: grid;
  width: 100%;
  min-height: 100vh;
  background: ${props => props.theme.colors.background};

  /* Mobile: Single column layout */
  grid-template-areas:
    'header'
    'main'
    'sidebar';
  grid-template-rows: auto 1fr auto;
  grid-template-columns: 1fr;
  gap: ${spacing.mobile.sm};

  ${media.tablet} {
    /* Tablet: Header on top, sidebar and main side by side */
    grid-template-areas:
      'header header'
      'sidebar main';
    grid-template-rows: auto 1fr;
    grid-template-columns: 300px 1fr;
    gap: ${spacing.tablet.md};
  }

  ${media.desktop} {
    /* Desktop: Wider sidebar */
    grid-template-columns: 350px 1fr;
    gap: ${spacing.desktop.lg};
  }

  ${media.wide} {
    /* Wide: Even wider sidebar and more spacing */
    grid-template-columns: 400px 1fr;
    gap: ${spacing.wide.xl};
  }
`;

const DashboardHeader = styled.header`
  grid-area: header;
  position: relative;
  z-index: 10;
`;

const DashboardSidebar = styled.aside<{ theme: ThemeConfig }>`
  grid-area: sidebar;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${props => props.theme.colors.secondary};
  padding: ${spacing.mobile.md};
  position: relative;

  ${media.tablet} {
    padding: ${spacing.tablet.md};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.lg};
  }

  ${media.wide} {
    padding: ${spacing.wide.xl};
  }

  /* CRT effects */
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

  > * {
    position: relative;
    z-index: 2;
  }
`;

const DashboardMain = styled.main`
  grid-area: main;
  position: relative;
  overflow-x: hidden;
`;

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  sidebar,
  header,
  className = '',
}) => {
  const { themeConfig } = useTheme();

  return (
    <DashboardContainer theme={themeConfig} className={className}>
      {header && <DashboardHeader>{header}</DashboardHeader>}

      {sidebar && (
        <DashboardSidebar theme={themeConfig}>{sidebar}</DashboardSidebar>
      )}

      <DashboardMain>{children}</DashboardMain>
    </DashboardContainer>
  );
};

/**
 * Responsive Flex Layout
 */
interface FlexLayoutProps {
  children: ReactNode;
  direction?: 'row' | 'column';
  wrap?: boolean;
  justify?:
    | 'flex-start'
    | 'center'
    | 'flex-end'
    | 'space-between'
    | 'space-around'
    | 'space-evenly';
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  gap?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const FlexContainer = styled.div<{
  $direction: 'row' | 'column';
  $wrap: boolean;
  $justify: string;
  $align: string;
  $gap: string;
}>`
  display: flex;
  flex-direction: ${props => props.$direction};
  flex-wrap: ${props => (props.$wrap ? 'wrap' : 'nowrap')};
  justify-content: ${props => props.$justify};
  align-items: ${props => props.$align};
  gap: ${props => {
    switch (props.$gap) {
      case 'sm':
        return spacing.mobile.sm;
      case 'md':
        return spacing.mobile.md;
      case 'lg':
        return spacing.mobile.lg;
      case 'xl':
        return spacing.mobile.xl;
      default:
        return spacing.mobile.md;
    }
  }};

  ${media.tablet} {
    gap: ${props => {
      switch (props.$gap) {
        case 'sm':
          return spacing.tablet.sm;
        case 'md':
          return spacing.tablet.md;
        case 'lg':
          return spacing.tablet.lg;
        case 'xl':
          return spacing.tablet.xl;
        default:
          return spacing.tablet.md;
      }
    }};
  }

  ${media.desktop} {
    gap: ${props => {
      switch (props.$gap) {
        case 'sm':
          return spacing.desktop.sm;
        case 'md':
          return spacing.desktop.md;
        case 'lg':
          return spacing.desktop.lg;
        case 'xl':
          return spacing.desktop.xl;
        default:
          return spacing.desktop.md;
      }
    }};
  }

  ${media.wide} {
    gap: ${props => {
      switch (props.$gap) {
        case 'sm':
          return spacing.wide.sm;
        case 'md':
          return spacing.wide.md;
        case 'lg':
          return spacing.wide.lg;
        case 'xl':
          return spacing.wide.xl;
        default:
          return spacing.wide.md;
      }
    }};
  }
`;

export const FlexLayout: React.FC<FlexLayoutProps> = ({
  children,
  direction = 'row',
  wrap = false,
  justify = 'flex-start',
  align = 'stretch',
  gap = 'md',
  className = '',
}) => {
  return (
    <FlexContainer
      $direction={direction}
      $wrap={wrap}
      $justify={justify}
      $align={align}
      $gap={gap}
      className={className}
    >
      {children}
    </FlexContainer>
  );
};
