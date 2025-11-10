/**
 * Scrollable Container Component
 * Provides scrollable containers with CRT styling and mobile optimizations
 */

import React, { ReactNode, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { media, spacing } from '../../styles/responsive';
import { ThemeConfig } from '../../styles/themes';
import { useTheme } from '../themes/ThemeProvider';

/**
 * Scrollable Container Props
 */
interface ScrollableContainerProps {
  children: ReactNode;
  maxHeight?: string;
  className?: string;
  enableVirtualScrolling?: boolean;
  itemHeight?: number;
  overscan?: number;
  onScroll?: (scrollTop: number) => void;
  showScrollIndicator?: boolean;
}

/**
 * Scrollable Container Styled Component
 */
const ScrollContainer = styled.div<{
  theme: ThemeConfig;
  $maxHeight: string;
  $showScrollIndicator: boolean;
}>`
  position: relative;
  max-height: ${props => props.$maxHeight};
  overflow-y: auto;
  overflow-x: hidden;

  /* Smooth momentum scrolling for mobile */
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;

  /* Custom CRT scrollbar */
  &::-webkit-scrollbar {
    width: 8px;

    ${media.mobile} {
      width: 6px;
    }
  }

  &::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.3);
    border: 1px solid ${props => props.theme.colors.secondary};
    border-radius: 0;
  }

  &::-webkit-scrollbar-thumb {
    background: ${props => props.theme.colors.secondary};
    border-radius: 0;
    transition: all 0.2s ease-in-out;

    &:hover {
      background: ${props => props.theme.colors.primary};
      box-shadow: 0 0 5px ${props => props.theme.colors.glow};
    }
  }

  /* Firefox scrollbar */
  scrollbar-width: thin;
  scrollbar-color: ${props => props.theme.colors.secondary} rgba(0, 0, 0, 0.3);

  /* Scroll indicator */
  ${props =>
    props.$showScrollIndicator &&
    `
    &::after {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      width: 2px;
      height: 100%;
      background: linear-gradient(
        to bottom,
        ${props.theme.colors.primary}00,
        ${props.theme.colors.primary}80,
        ${props.theme.colors.primary}00
      );
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.3s ease-in-out;
    }
    
    &:hover::after {
      opacity: 1;
    }
  `}
`;

/**
 * Scroll Indicator Component
 */
const ScrollIndicator = styled.div<{
  theme: ThemeConfig;
  $progress: number;
  $visible: boolean;
}>`
  position: absolute;
  top: 0;
  right: 0;
  width: 4px;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid ${props => props.theme.colors.secondary};
  opacity: ${props => (props.$visible ? 1 : 0)};
  transition: opacity 0.3s ease-in-out;
  pointer-events: none;
  z-index: 10;

  &::after {
    content: '';
    position: absolute;
    top: ${props => props.$progress}%;
    left: 0;
    width: 100%;
    height: 20px;
    background: ${props => props.theme.colors.primary};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
    transform: translateY(-50%);
    transition: top 0.1s ease-out;
  }
`;

/**
 * Touch-friendly scroll area for mobile
 */
const TouchScrollArea = styled.div`
  /* Minimum touch target size for mobile */
  min-height: 44px;

  /* Enhanced touch scrolling */
  touch-action: pan-y;

  /* Prevent text selection during scroll */
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;

  /* Re-enable text selection for content */
  * {
    -webkit-user-select: text;
    -moz-user-select: text;
    -ms-user-select: text;
    user-select: text;
  }
`;

/**
 * Virtual Scrolling Item Container
 */
const VirtualItem = styled.div<{
  $height: number;
  $offset: number;
  $visible: boolean;
}>`
  position: absolute;
  top: ${props => props.$offset}px;
  left: 0;
  right: 0;
  height: ${props => props.$height}px;
  opacity: ${props => (props.$visible ? 1 : 0)};
  transition: opacity 0.1s ease-in-out;
`;

/**
 * Scrollable Container Component
 */
export const ScrollableContainer: React.FC<ScrollableContainerProps> = ({
  children,
  maxHeight = '400px',
  className = '',
  enableVirtualScrolling = false,
  itemHeight = 50,
  overscan = 5,
  onScroll,
  showScrollIndicator = true,
}) => {
  const { themeConfig } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [scrollTimeout, setScrollTimeout] = useState<ReturnType<
    typeof setTimeout
  > | null>(null);

  /**
   * Handle scroll events
   */
  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    const scrollTop = target.scrollTop;
    const scrollHeight = target.scrollHeight;
    const clientHeight = target.clientHeight;

    // Calculate scroll progress
    const progress =
      scrollHeight > clientHeight
        ? (scrollTop / (scrollHeight - clientHeight)) * 100
        : 0;

    setScrollProgress(progress);
    setIsScrolling(true);

    // Clear existing timeout
    if (scrollTimeout) {
      clearTimeout(scrollTimeout);
    }

    // Set new timeout to hide scroll indicator
    const timeout = setTimeout(() => {
      setIsScrolling(false);
    }, 1000);

    setScrollTimeout(timeout);

    // Call external scroll handler
    if (onScroll) {
      onScroll(scrollTop);
    }
  };

  /**
   * Cleanup timeout on unmount
   */
  useEffect(() => {
    return () => {
      if (scrollTimeout) {
        clearTimeout(scrollTimeout);
      }
    };
  }, [scrollTimeout]);

  /**
   * Virtual scrolling implementation
   */
  const renderVirtualContent = () => {
    if (!enableVirtualScrolling || !Array.isArray(children)) {
      return children;
    }

    const containerHeight = parseInt(maxHeight);
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const startIndex = Math.max(
      0,
      Math.floor((scrollProgress / 100) * (children.length - visibleCount)) -
        overscan
    );
    const endIndex = Math.min(
      children.length,
      startIndex + visibleCount + overscan * 2
    );

    return (
      <div
        style={{ height: children.length * itemHeight, position: 'relative' }}
      >
        {children.slice(startIndex, endIndex).map((child, index) => (
          <VirtualItem
            key={startIndex + index}
            $height={itemHeight}
            $offset={(startIndex + index) * itemHeight}
            $visible={true}
          >
            {child}
          </VirtualItem>
        ))}
      </div>
    );
  };

  return (
    <ScrollContainer
      ref={containerRef}
      theme={themeConfig}
      $maxHeight={maxHeight}
      $showScrollIndicator={showScrollIndicator}
      className={className}
      onScroll={handleScroll}
    >
      <TouchScrollArea>{renderVirtualContent()}</TouchScrollArea>

      {showScrollIndicator && (
        <ScrollIndicator
          theme={themeConfig}
          $progress={scrollProgress}
          $visible={isScrolling}
        />
      )}
    </ScrollContainer>
  );
};

/**
 * Mobile-optimized List Container
 */
interface MobileListProps {
  children: ReactNode;
  className?: string;
  itemMinHeight?: string;
  enableSwipeActions?: boolean;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

const MobileListContainer = styled.div<{
  theme: ThemeConfig;
  $itemMinHeight: string;
}>`
  display: flex;
  flex-direction: column;
  gap: ${spacing.mobile.xs};

  ${media.tablet} {
    gap: ${spacing.tablet.xs};
  }

  ${media.desktop} {
    gap: ${spacing.desktop.sm};
  }

  ${media.wide} {
    gap: ${spacing.wide.sm};
  }

  /* Mobile list items */
  > * {
    min-height: ${props => props.$itemMinHeight};
    padding: ${spacing.mobile.sm};
    border: 1px solid ${props => props.theme.colors.secondary};
    background: rgba(0, 0, 0, 0.4);
    transition: all 0.2s ease-in-out;

    /* Touch-friendly sizing */
    ${media.maxMobile} {
      min-height: 44px;
      padding: ${spacing.mobile.md};
    }

    /* Hover effects for non-touch devices */
    @media (hover: hover) {
      &:hover {
        background: rgba(0, 0, 0, 0.6);
        border-color: ${props => props.theme.colors.primary};
        box-shadow: 0 0 8px ${props => props.theme.colors.glow};
      }
    }

    /* Active state for touch devices */
    &:active {
      background: rgba(0, 0, 0, 0.8);
      transform: scale(0.98);
    }
  }
`;

export const MobileList: React.FC<MobileListProps> = ({
  children,
  className = '',
  itemMinHeight = '40px',
  enableSwipeActions = false,
  onSwipeLeft,
  onSwipeRight,
}) => {
  const { themeConfig } = useTheme();
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(
    null
  );

  /**
   * Handle touch start
   */
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!enableSwipeActions) return;

    const touch = e.targetTouches[0];
    setTouchStart({ x: touch.clientX, y: touch.clientY });
  };

  /**
   * Handle touch move
   */
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!enableSwipeActions || !touchStart) return;

    const touch = e.targetTouches[0];
    setTouchEnd({ x: touch.clientX, y: touch.clientY });
  };

  /**
   * Handle touch end
   */
  const handleTouchEnd = () => {
    if (!enableSwipeActions || !touchStart || !touchEnd) return;

    const deltaX = touchEnd.x - touchStart.x;
    const deltaY = touchEnd.y - touchStart.y;
    const minSwipeDistance = 50;

    // Only trigger swipe if horizontal movement is greater than vertical
    if (
      Math.abs(deltaX) > Math.abs(deltaY) &&
      Math.abs(deltaX) > minSwipeDistance
    ) {
      if (deltaX > 0 && onSwipeRight) {
        onSwipeRight();
      } else if (deltaX < 0 && onSwipeLeft) {
        onSwipeLeft();
      }
    }

    setTouchStart(null);
    setTouchEnd(null);
  };

  return (
    <MobileListContainer
      theme={themeConfig}
      $itemMinHeight={itemMinHeight}
      className={className}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {children}
    </MobileListContainer>
  );
};

/**
 * Collapsible Section Component for Mobile
 */
interface CollapsibleSectionProps {
  title: string;
  children: ReactNode;
  defaultExpanded?: boolean;
  className?: string;
}

const CollapsibleHeader = styled.button<{
  theme: ThemeConfig;
  $expanded: boolean;
}>`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${spacing.mobile.md};
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  cursor: pointer;
  transition: all 0.2s ease-in-out;

  /* Minimum touch target */
  min-height: 44px;

  ${media.tablet} {
    padding: ${spacing.tablet.md};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.lg};
  }

  &:hover {
    background: rgba(0, 0, 0, 0.8);
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &::after {
    content: '${props => (props.$expanded ? '▼' : '▶')}';
    font-size: ${props => props.theme.typography.fontSize.small};
    transition: transform 0.2s ease-in-out;
    transform: ${props =>
      props.$expanded ? 'rotate(0deg)' : 'rotate(-90deg)'};
  }
`;

const CollapsibleContent = styled.div<{ $expanded: boolean }>`
  max-height: ${props => (props.$expanded ? '1000px' : '0')};
  overflow: hidden;
  transition: max-height 0.3s ease-in-out;
  border-left: 1px solid ${props => props.theme?.colors?.secondary || '#008f11'};
  border-right: 1px solid
    ${props => props.theme?.colors?.secondary || '#008f11'};
  border-bottom: ${props =>
    props.$expanded
      ? `1px solid ${props.theme?.colors?.secondary || '#008f11'}`
      : 'none'};
`;

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  children,
  defaultExpanded = false,
  className = '',
}) => {
  const { themeConfig } = useTheme();
  const [expanded, setExpanded] = useState(defaultExpanded);

  const toggleExpanded = () => {
    setExpanded(!expanded);
  };

  return (
    <div className={className}>
      <CollapsibleHeader
        theme={themeConfig}
        $expanded={expanded}
        onClick={toggleExpanded}
      >
        {title}
      </CollapsibleHeader>
      <CollapsibleContent $expanded={expanded}>{children}</CollapsibleContent>
    </div>
  );
};
