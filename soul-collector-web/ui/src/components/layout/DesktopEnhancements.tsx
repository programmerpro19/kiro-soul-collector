/**
 * Desktop Enhancement Components
 * Provides desktop-specific features like resizable panels, context menus, and keyboard navigation
 */

import React, { ReactNode, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { media, spacing } from '../../styles/responsive';
import { ThemeConfig } from '../../styles/themes';
import { useTheme } from '../themes/ThemeProvider';

/**
 * Resizable Panel Props
 */
interface ResizablePanelProps {
  children: ReactNode;
  initialWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  className?: string;
  onResize?: (width: number) => void;
  resizeHandle?: 'left' | 'right' | 'both';
}

/**
 * Resizable Panel Container
 */
const ResizablePanelContainer = styled.div<{
  theme: ThemeConfig;
  $width: number;
}>`
  position: relative;
  width: ${props => props.$width}px;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${props => props.theme.colors.secondary};
  backdrop-filter: blur(1px);
  display: flex;
  flex-direction: column;
  transition: width 0.1s ease-out;

  /* Hide on mobile */
  ${media.maxTablet} {
    display: none;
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
`;

/**
 * Resize Handle
 */
const ResizeHandle = styled.div<{
  theme: ThemeConfig;
  $position: 'left' | 'right';
  $isDragging: boolean;
}>`
  position: absolute;
  top: 0;
  ${props => props.$position}: -4px;
  width: 8px;
  height: 100%;
  cursor: col-resize;
  background: ${props =>
    props.$isDragging ? props.theme.colors.primary : 'transparent'};
  border: ${props =>
    props.$isDragging ? `1px solid ${props.theme.colors.primary}` : 'none'};
  box-shadow: ${props =>
    props.$isDragging ? `0 0 8px ${props.theme.colors.glow}` : 'none'};
  z-index: 10;
  transition: all 0.2s ease-in-out;

  &:hover {
    background: ${props => props.theme.colors.secondary};
    border: 1px solid ${props => props.theme.colors.secondary};
    box-shadow: 0 0 6px ${props => props.theme.colors.glow};
  }

  /* Visual indicator */
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 2px;
    height: 20px;
    background: ${props => props.theme.colors.secondary};
    opacity: ${props => (props.$isDragging ? 1 : 0.5)};
  }
`;

/**
 * Panel Content
 */
const PanelContent = styled.div`
  position: relative;
  z-index: 2;
  flex: 1;
  overflow: hidden;
  padding: ${spacing.desktop.md};

  ${media.wide} {
    padding: ${spacing.wide.lg};
  }
`;

/**
 * Resizable Panel Component
 */
export const ResizablePanel: React.FC<ResizablePanelProps> = ({
  children,
  initialWidth = 300,
  minWidth = 200,
  maxWidth = 600,
  className = '',
  onResize,
  resizeHandle = 'right',
}) => {
  const { themeConfig } = useTheme();
  const [width, setWidth] = useState(initialWidth);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{
    x: number;
    width: number;
  } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /**
   * Handle mouse down on resize handle
   */
  const handleMouseDown = (
    e: React.MouseEvent,
    _position: 'left' | 'right'
  ) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({
      x: e.clientX,
      width: width,
    });
  };

  /**
   * Handle mouse move during resize
   */
  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging || !dragStart) return;

    const deltaX = e.clientX - dragStart.x;
    let newWidth: number;

    if (resizeHandle === 'right') {
      newWidth = dragStart.width + deltaX;
    } else {
      newWidth = dragStart.width - deltaX;
    }

    // Clamp width to min/max bounds
    newWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));

    setWidth(newWidth);

    if (onResize) {
      onResize(newWidth);
    }
  };

  /**
   * Handle mouse up to end resize
   */
  const handleMouseUp = () => {
    setIsDragging(false);
    setDragStart(null);
  };

  /**
   * Set up global mouse event listeners
   */
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isDragging, dragStart]);

  return (
    <ResizablePanelContainer
      ref={panelRef}
      theme={themeConfig}
      $width={width}
      className={className}
    >
      {(resizeHandle === 'left' || resizeHandle === 'both') && (
        <ResizeHandle
          theme={themeConfig}
          $position="left"
          $isDragging={isDragging}
          onMouseDown={e => handleMouseDown(e, 'left')}
        />
      )}

      {(resizeHandle === 'right' || resizeHandle === 'both') && (
        <ResizeHandle
          theme={themeConfig}
          $position="right"
          $isDragging={isDragging}
          onMouseDown={e => handleMouseDown(e, 'right')}
        />
      )}

      <PanelContent>{children}</PanelContent>
    </ResizablePanelContainer>
  );
};

/**
 * Context Menu Props
 */
interface ContextMenuProps {
  children: ReactNode;
  menuItems: Array<{
    label: string;
    action: () => void;
    disabled?: boolean;
    separator?: boolean;
  }>;
  className?: string;
}

/**
 * Context Menu Container
 */
const ContextMenuContainer = styled.div`
  position: relative;
  display: inline-block;
`;

/**
 * Context Menu Overlay
 */
const ContextMenuOverlay = styled.div<{
  $visible: boolean;
  $x: number;
  $y: number;
}>`
  position: fixed;
  top: ${props => props.$y}px;
  left: ${props => props.$x}px;
  z-index: 1000;
  opacity: ${props => (props.$visible ? 1 : 0)};
  pointer-events: ${props => (props.$visible ? 'auto' : 'none')};
  transition: opacity 0.2s ease-in-out;
`;

/**
 * Context Menu List
 */
const ContextMenuList = styled.ul<{ theme: ThemeConfig }>`
  background: rgba(0, 0, 0, 0.9);
  border: 1px solid ${props => props.theme.colors.primary};
  box-shadow: 0 0 20px ${props => props.theme.colors.glow};
  backdrop-filter: blur(2px);
  list-style: none;
  margin: 0;
  padding: ${spacing.desktop.xs};
  min-width: 150px;

  /* CRT scanlines */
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
    background-size: 100% 2px;
    pointer-events: none;
    opacity: ${props => props.theme.effects.scanlineOpacity};
  }
`;

/**
 * Context Menu Item
 */
const ContextMenuItem = styled.li<{
  theme: ThemeConfig;
  $disabled: boolean;
  $separator: boolean;
}>`
  padding: ${spacing.desktop.xs} ${spacing.desktop.sm};
  color: ${props =>
    props.$disabled
      ? props.theme.colors.secondary
      : props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props =>
    props.$disabled ? 'none' : props.theme.effects.phosphorGlow};
  cursor: ${props => (props.$disabled ? 'not-allowed' : 'pointer')};
  transition: all 0.2s ease-in-out;
  position: relative;
  z-index: 1;

  ${props =>
    props.$separator &&
    `
    border-bottom: 1px solid ${props.theme.colors.secondary};
    margin-bottom: ${spacing.desktop.xs};
    padding-bottom: ${spacing.desktop.xs};
  `}

  &:hover {
    ${props =>
      !props.$disabled &&
      `
      background: rgba(0, 0, 0, 0.8);
      color: ${props.theme.colors.accent};
      text-shadow: 0 0 8px ${props.theme.colors.accent};
      animation: glitch ${props.theme.effects.glitchIntensity}s ease-in-out;
    `}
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
 * Context Menu Component
 */
export const ContextMenu: React.FC<ContextMenuProps> = ({
  children,
  menuItems,
  className = '',
}) => {
  const { themeConfig } = useTheme();
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * Handle right click
   */
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();

    // Only show context menu on desktop
    if (window.innerWidth <= 768) return;

    setPosition({ x: e.clientX, y: e.clientY });
    setVisible(true);
  };

  /**
   * Handle menu item click
   */
  const handleMenuItemClick = (action: () => void, disabled: boolean) => {
    if (!disabled) {
      action();
    }
    setVisible(false);
  };

  /**
   * Handle click outside to close menu
   */
  const handleClickOutside = (e: MouseEvent) => {
    if (
      containerRef.current &&
      !containerRef.current.contains(e.target as Node)
    ) {
      setVisible(false);
    }
  };

  /**
   * Set up click outside listener
   */
  useEffect(() => {
    if (visible) {
      document.addEventListener('click', handleClickOutside);
      document.addEventListener('contextmenu', handleClickOutside);

      return () => {
        document.removeEventListener('click', handleClickOutside);
        document.removeEventListener('contextmenu', handleClickOutside);
      };
    }
  }, [visible]);

  /**
   * Handle escape key
   */
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVisible(false);
      }
    };

    if (visible) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [visible]);

  return (
    <ContextMenuContainer
      ref={containerRef}
      className={className}
      onContextMenu={handleContextMenu}
    >
      {children}

      <ContextMenuOverlay $visible={visible} $x={position.x} $y={position.y}>
        <ContextMenuList theme={themeConfig}>
          {menuItems.map((item, index) => (
            <ContextMenuItem
              key={index}
              theme={themeConfig}
              $disabled={item.disabled || false}
              $separator={item.separator || false}
              onClick={() =>
                handleMenuItemClick(item.action, item.disabled || false)
              }
            >
              {item.label}
            </ContextMenuItem>
          ))}
        </ContextMenuList>
      </ContextMenuOverlay>
    </ContextMenuContainer>
  );
};

/**
 * Multi-Column Layout Props
 */
interface MultiColumnLayoutProps {
  children: ReactNode;
  columns?: number;
  gap?: string;
  className?: string;
  minColumnWidth?: string;
  autoFit?: boolean;
}

/**
 * Multi-Column Container
 */
const MultiColumnContainer = styled.div<{
  $columns: number;
  $gap: string;
  $minColumnWidth: string;
  $autoFit: boolean;
}>`
  display: grid;
  gap: ${props => props.$gap};

  /* Desktop: Use specified columns */
  ${media.desktop} {
    grid-template-columns: ${props =>
      props.$autoFit
        ? `repeat(auto-fit, minmax(${props.$minColumnWidth}, 1fr))`
        : `repeat(${props.$columns}, 1fr)`};
  }

  /* Wide: More columns for very wide screens */
  ${media.wide} {
    grid-template-columns: ${props =>
      props.$autoFit
        ? `repeat(auto-fit, minmax(${props.$minColumnWidth}, 1fr))`
        : `repeat(${Math.min(props.$columns + 1, 6)}, 1fr)`};
  }

  /* Tablet: Reduce columns */
  ${media.maxDesktop} {
    grid-template-columns: ${props =>
      props.$autoFit
        ? `repeat(auto-fit, minmax(${props.$minColumnWidth}, 1fr))`
        : `repeat(${Math.max(1, props.$columns - 1)}, 1fr)`};
  }

  /* Mobile: Single column */
  ${media.maxTablet} {
    grid-template-columns: 1fr;
  }
`;

/**
 * Multi-Column Layout Component
 */
export const MultiColumnLayout: React.FC<MultiColumnLayoutProps> = ({
  children,
  columns = 3,
  gap = spacing.desktop.lg,
  className = '',
  minColumnWidth = '300px',
  autoFit = false,
}) => {
  return (
    <MultiColumnContainer
      $columns={columns}
      $gap={gap}
      $minColumnWidth={minColumnWidth}
      $autoFit={autoFit}
      className={className}
    >
      {children}
    </MultiColumnContainer>
  );
};

/**
 * Keyboard Navigation Hook
 */
export const useKeyboardNavigation = (
  items: Array<{ id: string; element?: HTMLElement }>,
  onSelect?: (id: string) => void,
  enabled: boolean = true
) => {
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          setIsNavigating(true);
          setFocusedIndex(prev => Math.max(0, prev - 1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setIsNavigating(true);
          setFocusedIndex(prev => Math.min(items.length - 1, prev + 1));
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (onSelect && items[focusedIndex]) {
            onSelect(items[focusedIndex].id);
          }
          break;
        case 'Home':
          e.preventDefault();
          setIsNavigating(true);
          setFocusedIndex(0);
          break;
        case 'End':
          e.preventDefault();
          setIsNavigating(true);
          setFocusedIndex(items.length - 1);
          break;
        case 'Escape':
          setIsNavigating(false);
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [enabled, items, focusedIndex, onSelect]);

  // Focus the current item
  useEffect(() => {
    if (isNavigating && items[focusedIndex]?.element) {
      items[focusedIndex].element.focus();
    }
  }, [focusedIndex, isNavigating, items]);

  return {
    focusedIndex,
    isNavigating,
    setFocusedIndex,
    setIsNavigating,
  };
};

/**
 * Hover Enhancement Component
 */
interface HoverEnhancementProps {
  children: ReactNode;
  className?: string;
  glitchIntensity?: number;
  enableGlow?: boolean;
}

const HoverEnhancedContainer = styled.div<{
  theme: ThemeConfig;
  $glitchIntensity: number;
  $enableGlow: boolean;
}>`
  position: relative;
  transition: all 0.2s ease-in-out;

  /* Desktop hover effects */
  @media (hover: hover) {
    &:hover {
      ${props =>
        props.$enableGlow &&
        `
        box-shadow: 0 0 15px ${props.theme.colors.glow};
        border-color: ${props.theme.colors.accent};
      `}

      animation: enhanced-glitch ${props =>
        props.$glitchIntensity}s ease-in-out;

      /* Enhanced scanline effect on hover */
      &::before {
        opacity: ${props => props.theme.effects.scanlineOpacity * 2};
      }
    }
  }

  @keyframes enhanced-glitch {
    0% {
      transform: translate(0);
      filter: hue-rotate(0deg);
    }
    10% {
      transform: translate(-2px, 2px);
      filter: hue-rotate(90deg);
    }
    20% {
      transform: translate(-2px, -2px);
      filter: hue-rotate(180deg);
    }
    30% {
      transform: translate(2px, 2px);
      filter: hue-rotate(270deg);
    }
    40% {
      transform: translate(2px, -2px);
      filter: hue-rotate(360deg);
    }
    50% {
      transform: translate(-1px, 1px);
      filter: hue-rotate(45deg);
    }
    60% {
      transform: translate(-1px, -1px);
      filter: hue-rotate(135deg);
    }
    70% {
      transform: translate(1px, 1px);
      filter: hue-rotate(225deg);
    }
    80% {
      transform: translate(1px, -1px);
      filter: hue-rotate(315deg);
    }
    90% {
      transform: translate(0, 1px);
      filter: hue-rotate(180deg);
    }
    100% {
      transform: translate(0);
      filter: hue-rotate(0deg);
    }
  }
`;

export const HoverEnhancement: React.FC<HoverEnhancementProps> = ({
  children,
  className = '',
  glitchIntensity = 0.5,
  enableGlow = true,
}) => {
  const { themeConfig } = useTheme();

  return (
    <HoverEnhancedContainer
      theme={themeConfig}
      $glitchIntensity={glitchIntensity}
      $enableGlow={enableGlow}
      className={className}
    >
      {children}
    </HoverEnhancedContainer>
  );
};
