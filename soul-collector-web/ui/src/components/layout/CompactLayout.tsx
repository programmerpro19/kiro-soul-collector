/**
 * Compact Layout Component for V2 UI Density Enhancement
 *
 * Provides a wrapper component that applies compact spacing and layout
 * optimizations for v2 components to increase information density while
 * maintaining readability.
 *
 * Addresses Requirements:
 * - 7.1: Define new CSS variables for v2 compact spacing
 * - 7.2: Create CompactLayout component wrapper for v2 components
 * - 7.3: Implement responsive breakpoints that maintain readability
 * - 7.4: Reduce whitespace within UI cards and boxes
 * - 7.5: Ensure information density improvements don't compromise readability
 */

import React from 'react';
import styled from 'styled-components';
import { ThemedProps } from '../../styles/styled-components';

/**
 * Compact Layout Container
 * Uses v2 spacing variables for reduced padding and margins
 */
const CompactContainer = styled.div<ThemedProps & CompactLayoutProps>`
  /* Use v2 compact spacing variables */
  --component-gap: var(--spacing-v2-componentGap);
  --card-padding: var(--spacing-v2-cardPadding);
  --spacing-small: var(--spacing-v2-small);
  --spacing-medium: var(--spacing-v2-medium);
  --spacing-large: var(--spacing-v2-large);

  /* Apply compact layout styles */
  display: ${props => props.display || 'flex'};
  flex-direction: ${props => props.direction || 'column'};
  gap: var(--component-gap);
  padding: ${props => (props.noPadding ? '0' : 'var(--card-padding)')};

  /* Responsive behavior */
  width: 100%;
  box-sizing: border-box;

  /* CRT styling integration */
  background: ${props =>
    props.noBackground ? 'transparent' : 'rgba(0, 0, 0, 0.3)'};
  border: ${props =>
    props.noBorder ? 'none' : `1px solid ${props.theme.colors.secondary}`};

  /* Responsive adjustments for readability */
  @media (max-width: 768px) {
    /* Slightly increase spacing on mobile for touch targets */
    --component-gap: calc(var(--spacing-v2-componentGap) + 2px);
    --card-padding: calc(var(--spacing-v2-cardPadding) + 2px);
  }

  @media (max-width: 480px) {
    /* Ensure minimum touch target sizes on small screens */
    --component-gap: calc(var(--spacing-v2-componentGap) + 4px);
    --card-padding: calc(var(--spacing-v2-cardPadding) + 4px);
  }

  /* High DPI displays can handle tighter spacing */
  @media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
    --component-gap: var(--spacing-v2-componentGap);
    --card-padding: var(--spacing-v2-cardPadding);
  }
`;

/**
 * Compact Grid Layout
 * Optimized grid system for v2 components
 */
const CompactGridContainer = styled.div<ThemedProps & CompactGridProps>`
  display: grid;
  gap: var(--spacing-v2-componentGap);
  padding: ${props =>
    props.noPadding ? '0' : 'var(--spacing-v2-cardPadding)'};

  /* Dynamic grid columns based on props */
  grid-template-columns: ${props => {
    if (props.columns) {
      if (typeof props.columns === 'number') {
        return `repeat(${props.columns}, 1fr)`;
      }
      return props.columns;
    }
    return 'repeat(auto-fit, minmax(300px, 1fr))';
  }};

  /* Responsive grid adjustments */
  @media (max-width: 1200px) {
    grid-template-columns: ${props =>
      props.tabletColumns || 'repeat(auto-fit, minmax(280px, 1fr))'};
  }

  @media (max-width: 768px) {
    grid-template-columns: ${props => props.mobileColumns || '1fr'};
    gap: calc(var(--spacing-v2-componentGap) + 2px);
  }

  @media (max-width: 480px) {
    gap: calc(var(--spacing-v2-componentGap) + 4px);
    padding: ${props =>
      props.noPadding ? '0' : 'calc(var(--spacing-v2-cardPadding) + 4px)'};
  }
`;

/**
 * Compact Card Component
 * Reduced padding card for v2 components
 */
const CompactCardContainer = styled.div<ThemedProps & CompactCardProps>`
  background: ${props =>
    props.transparent ? 'transparent' : 'rgba(0, 0, 0, 0.4)'};
  border: ${props =>
    props.noBorder ? 'none' : `1px solid ${props.theme.colors.secondary}`};
  padding: var(--spacing-v2-cardPadding);
  border-radius: ${props => (props.rounded ? '4px' : '0')};

  /* Compact spacing for internal elements */
  & > * + * {
    margin-top: var(--spacing-v2-small);
  }

  /* Compact headings */
  & h1,
  & h2,
  & h3,
  & h4,
  & h5,
  & h6 {
    margin: 0 0 var(--spacing-v2-small) 0;
    line-height: 1.2;
  }

  /* Compact paragraphs */
  & p {
    margin: 0 0 var(--spacing-v2-small) 0;
    line-height: 1.3;
  }

  /* Compact lists */
  & ul,
  & ol {
    margin: 0 0 var(--spacing-v2-small) 0;
    padding-left: var(--spacing-v2-medium);
  }

  & li {
    margin-bottom: calc(var(--spacing-v2-small) / 2);
  }

  /* CRT effects */
  position: relative;

  ${props =>
    props.withScanlines &&
    `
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

  /* Ensure content is above scanlines */
  & > * {
    position: relative;
    z-index: 2;
  }
`;

/**
 * Compact Layout Props
 */
export interface CompactLayoutProps {
  /** Layout display type */
  display?: 'flex' | 'grid' | 'block' | 'inline-flex';
  /** Flex direction */
  direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  /** Remove default padding */
  noPadding?: boolean;
  /** Remove background */
  noBackground?: boolean;
  /** Remove border */
  noBorder?: boolean;
  /** Custom class name */
  className?: string;
  /** Test ID */
  'data-testid'?: string;
}

/**
 * Compact Grid Props
 */
export interface CompactGridProps {
  /** Number of columns or CSS grid template */
  columns?: number | string;
  /** Tablet breakpoint columns */
  tabletColumns?: string;
  /** Mobile breakpoint columns */
  mobileColumns?: string;
  /** Remove default padding */
  noPadding?: boolean;
  /** Custom class name */
  className?: string;
  /** Test ID */
  'data-testid'?: string;
}

/**
 * Compact Card Props
 */
export interface CompactCardProps {
  /** Transparent background */
  transparent?: boolean;
  /** Remove border */
  noBorder?: boolean;
  /** Rounded corners */
  rounded?: boolean;
  /** Add scanline effects */
  withScanlines?: boolean;
  /** Custom class name */
  className?: string;
  /** Test ID */
  'data-testid'?: string;
}

/**
 * Compact Layout Component
 *
 * Main wrapper component for v2 compact layouts
 */
export const CompactLayout: React.FC<
  React.PropsWithChildren<CompactLayoutProps>
> = ({ children, ...props }) => {
  return <CompactContainer {...props}>{children}</CompactContainer>;
};

/**
 * Compact Grid Component
 *
 * Grid layout with compact spacing for v2 components
 */
export const CompactGrid: React.FC<
  React.PropsWithChildren<CompactGridProps>
> = ({ children, ...props }) => {
  return <CompactGridContainer {...props}>{children}</CompactGridContainer>;
};

/**
 * Compact Card Component
 *
 * Card component with reduced padding for v2 layouts
 */
export const CompactCard: React.FC<
  React.PropsWithChildren<CompactCardProps>
> = ({ children, ...props }) => {
  return <CompactCardContainer {...props}>{children}</CompactCardContainer>;
};

/**
 * Utility hook for accessing v2 spacing values
 */
export const useCompactSpacing = () => {
  return {
    small: 'var(--spacing-v2-small)',
    medium: 'var(--spacing-v2-medium)',
    large: 'var(--spacing-v2-large)',
    componentGap: 'var(--spacing-v2-componentGap)',
    cardPadding: 'var(--spacing-v2-cardPadding)',
  };
};

/**
 * CSS-in-JS helper for compact spacing
 */
export const compactSpacing = {
  small: 'var(--spacing-v2-small)',
  medium: 'var(--spacing-v2-medium)',
  large: 'var(--spacing-v2-large)',
  componentGap: 'var(--spacing-v2-componentGap)',
  cardPadding: 'var(--spacing-v2-cardPadding)',
};
