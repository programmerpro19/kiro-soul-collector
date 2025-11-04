/**
 * Responsive Design System
 * Implements breakpoint system and adaptive grid layout for all screen sizes
 */

import styled, { css } from 'styled-components';
import { ThemeConfig } from './themes';

/**
 * Breakpoint definitions for responsive design
 */
export const breakpoints = {
  mobile: '320px',
  tablet: '768px',
  desktop: '1024px',
  wide: '1440px',
} as const;

/**
 * Media query helpers
 */
export const media = {
  mobile: `@media (min-width: ${breakpoints.mobile})`,
  tablet: `@media (min-width: ${breakpoints.tablet})`,
  desktop: `@media (min-width: ${breakpoints.desktop})`,
  wide: `@media (min-width: ${breakpoints.wide})`,

  // Max-width queries for mobile-first approach
  maxMobile: `@media (max-width: ${parseInt(breakpoints.tablet) - 1}px)`,
  maxTablet: `@media (max-width: ${parseInt(breakpoints.desktop) - 1}px)`,
  maxDesktop: `@media (max-width: ${parseInt(breakpoints.wide) - 1}px)`,
} as const;

/**
 * Responsive spacing system
 */
export const spacing = {
  mobile: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    xxl: '24px',
  },
  tablet: {
    xs: '6px',
    sm: '12px',
    md: '16px',
    lg: '20px',
    xl: '24px',
    xxl: '32px',
  },
  desktop: {
    xs: '8px',
    sm: '16px',
    md: '20px',
    lg: '24px',
    xl: '32px',
    xxl: '40px',
  },
  wide: {
    xs: '10px',
    sm: '20px',
    md: '24px',
    lg: '32px',
    xl: '40px',
    xxl: '48px',
  },
} as const;

/**
 * Responsive typography system
 */
export const responsiveTypography = {
  mobile: {
    small: '10px',
    medium: '12px',
    large: '14px',
    xlarge: '16px',
    xxlarge: '18px',
  },
  tablet: {
    small: '12px',
    medium: '14px',
    large: '16px',
    xlarge: '18px',
    xxlarge: '22px',
  },
  desktop: {
    small: '12px',
    medium: '14px',
    large: '16px',
    xlarge: '18px',
    xxlarge: '24px',
  },
  wide: {
    small: '14px',
    medium: '16px',
    large: '18px',
    xlarge: '20px',
    xxlarge: '28px',
  },
} as const;

/**
 * Adaptive Grid System
 */
export interface GridConfig {
  columns: number;
  gap: string;
  minItemWidth?: string;
}

export const gridConfigs: Record<keyof typeof breakpoints, GridConfig> = {
  mobile: { columns: 1, gap: '8px', minItemWidth: '280px' },
  tablet: { columns: 2, gap: '12px', minItemWidth: '320px' },
  desktop: { columns: 3, gap: '16px', minItemWidth: '300px' },
  wide: { columns: 4, gap: '20px', minItemWidth: '320px' },
};

/**
 * Responsive Grid Container
 */
export const ResponsiveGrid = styled.div<{ theme: ThemeConfig }>`
  display: grid;
  width: 100%;
  padding: ${spacing.mobile.md};
  gap: ${gridConfigs.mobile.gap};
  grid-template-columns: repeat(${gridConfigs.mobile.columns}, 1fr);

  ${media.tablet} {
    padding: ${spacing.tablet.md};
    gap: ${gridConfigs.tablet.gap};
    grid-template-columns: repeat(${gridConfigs.tablet.columns}, 1fr);
  }

  ${media.desktop} {
    padding: ${spacing.desktop.md};
    gap: ${gridConfigs.desktop.gap};
    grid-template-columns: repeat(${gridConfigs.desktop.columns}, 1fr);
  }

  ${media.wide} {
    padding: ${spacing.wide.md};
    gap: ${gridConfigs.wide.gap};
    grid-template-columns: repeat(${gridConfigs.wide.columns}, 1fr);
  }

  /* Auto-fit grid for dynamic content */
  &.auto-fit {
    ${media.mobile} {
      grid-template-columns: repeat(
        auto-fit,
        minmax(${gridConfigs.mobile.minItemWidth}, 1fr)
      );
    }

    ${media.tablet} {
      grid-template-columns: repeat(
        auto-fit,
        minmax(${gridConfigs.tablet.minItemWidth}, 1fr)
      );
    }

    ${media.desktop} {
      grid-template-columns: repeat(
        auto-fit,
        minmax(${gridConfigs.desktop.minItemWidth}, 1fr)
      );
    }

    ${media.wide} {
      grid-template-columns: repeat(
        auto-fit,
        minmax(${gridConfigs.wide.minItemWidth}, 1fr)
      );
    }
  }
`;

/**
 * Responsive Container Component
 */
export const ResponsiveContainer = styled.div<{
  theme: ThemeConfig;
  withScanlines?: boolean;
  fullHeight?: boolean;
}>`
  position: relative;
  width: 100%;
  max-width: 100vw;
  margin: 0 auto;
  padding: ${spacing.mobile.md};
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid ${props => props.theme.colors.secondary};
  backdrop-filter: blur(1px);

  ${props =>
    props.fullHeight &&
    css`
      min-height: 100vh;
    `}

  ${media.tablet} {
    padding: ${spacing.tablet.md};
    max-width: 1200px;
  }

  ${media.desktop} {
    padding: ${spacing.desktop.lg};
    max-width: 1400px;
  }

  ${media.wide} {
    padding: ${spacing.wide.xl};
    max-width: 1600px;
  }

  /* CRT Scanline overlay effect */
  ${props =>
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
 * Responsive Metric Card Component
 */
export const ResponsiveMetricCard = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${props => props.theme.colors.secondary};
  padding: ${spacing.mobile.md};
  margin: ${spacing.mobile.sm} 0;
  min-height: 200px;
  display: flex;
  flex-direction: column;

  ${media.tablet} {
    padding: ${spacing.tablet.md};
    margin: ${spacing.tablet.sm} 0;
    min-height: 220px;
  }

  ${media.desktop} {
    padding: ${spacing.desktop.lg};
    margin: ${spacing.desktop.sm} 0;
    min-height: 240px;
  }

  ${media.wide} {
    padding: ${spacing.wide.xl};
    margin: ${spacing.wide.sm} 0;
    min-height: 260px;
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

  /* Content should be above CRT effects */
  > * {
    position: relative;
    z-index: 2;
  }
`;

/**
 * Responsive Text Components
 */
export const ResponsiveText = styled.span<{
  theme: ThemeConfig;
  size?: 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge';
}>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-size: ${props => responsiveTypography.mobile[props.size || 'medium']};

  ${media.tablet} {
    font-size: ${props => responsiveTypography.tablet[props.size || 'medium']};
  }

  ${media.desktop} {
    font-size: ${props => responsiveTypography.desktop[props.size || 'medium']};
  }

  ${media.wide} {
    font-size: ${props => responsiveTypography.wide[props.size || 'medium']};
  }
`;

/**
 * Responsive Heading Components
 */
export const ResponsiveHeading = styled.h1<{
  theme: ThemeConfig;
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: normal;
  margin: 0 0 ${spacing.mobile.md} 0;

  font-size: ${props => {
    const level = props.level || 1;
    const sizes = [
      'xxlarge',
      'xlarge',
      'large',
      'medium',
      'medium',
      'small',
    ] as const;
    return responsiveTypography.mobile[sizes[level - 1]];
  }};

  ${media.tablet} {
    margin: 0 0 ${spacing.tablet.md} 0;
    font-size: ${props => {
      const level = props.level || 1;
      const sizes = [
        'xxlarge',
        'xlarge',
        'large',
        'medium',
        'medium',
        'small',
      ] as const;
      return responsiveTypography.tablet[sizes[level - 1]];
    }};
  }

  ${media.desktop} {
    margin: 0 0 ${spacing.desktop.lg} 0;
    font-size: ${props => {
      const level = props.level || 1;
      const sizes = [
        'xxlarge',
        'xlarge',
        'large',
        'medium',
        'medium',
        'small',
      ] as const;
      return responsiveTypography.desktop[sizes[level - 1]];
    }};
  }

  ${media.wide} {
    margin: 0 0 ${spacing.wide.xl} 0;
    font-size: ${props => {
      const level = props.level || 1;
      const sizes = [
        'xxlarge',
        'xlarge',
        'large',
        'medium',
        'medium',
        'small',
      ] as const;
      return responsiveTypography.wide[sizes[level - 1]];
    }};
  }
`;

/**
 * CSS Custom Properties for Responsive Values
 */
export const applyResponsivePropertiesToDOM = (): void => {
  const root = document.documentElement;

  // Apply spacing variables
  Object.entries(spacing).forEach(([breakpoint, values]) => {
    Object.entries(values).forEach(([size, value]) => {
      root.style.setProperty(`--spacing-${breakpoint}-${size}`, value);
    });
  });

  // Apply typography variables
  Object.entries(responsiveTypography).forEach(([breakpoint, values]) => {
    Object.entries(values).forEach(([size, value]) => {
      root.style.setProperty(`--font-size-${breakpoint}-${size}`, value);
    });
  });

  // Apply breakpoint variables
  Object.entries(breakpoints).forEach(([name, value]) => {
    root.style.setProperty(`--breakpoint-${name}`, value);
  });

  // Apply grid configuration variables
  Object.entries(gridConfigs).forEach(([breakpoint, config]) => {
    root.style.setProperty(
      `--grid-${breakpoint}-columns`,
      config.columns.toString()
    );
    root.style.setProperty(`--grid-${breakpoint}-gap`, config.gap);
    if (config.minItemWidth) {
      root.style.setProperty(
        `--grid-${breakpoint}-min-width`,
        config.minItemWidth
      );
    }
  });
};

/**
 * Utility function to get current breakpoint
 */
export const getCurrentBreakpoint = (): keyof typeof breakpoints => {
  const width = window.innerWidth;

  if (width >= parseInt(breakpoints.wide)) return 'wide';
  if (width >= parseInt(breakpoints.desktop)) return 'desktop';
  if (width >= parseInt(breakpoints.tablet)) return 'tablet';
  return 'mobile';
};

/**
 * Hook for responsive values
 */
export const useResponsiveValue = <T>(
  values: Record<keyof typeof breakpoints, T>
): T => {
  const currentBreakpoint = getCurrentBreakpoint();
  return values[currentBreakpoint];
};
