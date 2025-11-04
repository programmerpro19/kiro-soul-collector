/**
 * Swipe Theme Switcher Component
 * Provides theme switching with swipe gestures for mobile devices
 */

import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { media, spacing } from '../../styles/responsive';
import { ThemeConfig, ThemeType } from '../../styles/themes';
import { useTheme } from './ThemeProvider';

/**
 * Swipe Theme Switcher Props
 */
interface SwipeThemeSwitcherProps {
  className?: string;
  showLabels?: boolean;
  enableSwipe?: boolean;
  sensitivity?: number;
}

/**
 * Theme Switcher Container
 */
const SwitcherContainer = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${spacing.mobile.sm};
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${props => props.theme.colors.secondary};
  backdrop-filter: blur(1px);
  user-select: none;
  touch-action: pan-x;

  ${media.tablet} {
    padding: ${spacing.tablet.sm};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.md};
  }

  ${media.wide} {
    padding: ${spacing.wide.lg};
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
 * Theme Toggle Button
 */
const ThemeToggle = styled.button<{
  theme: ThemeConfig;
  $active: boolean;
  $swipeOffset: number;
}>`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 120px;
  min-height: 44px;
  padding: ${spacing.mobile.sm} ${spacing.mobile.md};
  background: ${props =>
    props.$active ? 'rgba(0, 0, 0, 0.8)' : 'transparent'};
  border: 1px solid
    ${props =>
      props.$active
        ? props.theme.colors.primary
        : props.theme.colors.secondary};
  color: ${props =>
    props.$active ? props.theme.colors.primary : props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props =>
    props.$active ? props.theme.effects.phosphorGlow : 'none'};
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  transform: translateX(${props => props.$swipeOffset}px);
  z-index: 2;

  ${media.tablet} {
    min-width: 140px;
    padding: ${spacing.tablet.sm} ${spacing.tablet.md};
  }

  ${media.desktop} {
    min-width: 160px;
    padding: ${spacing.desktop.sm} ${spacing.desktop.lg};
  }

  ${media.wide} {
    min-width: 180px;
    padding: ${spacing.wide.sm} ${spacing.wide.xl};
  }

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 10px ${props => props.theme.colors.glow};
    animation: glitch ${props => props.theme.effects.glitchIntensity}s
      ease-in-out;
  }

  &:active {
    transform: translateX(${props => props.$swipeOffset}px) scale(0.98);
  }

  @keyframes glitch {
    0% {
      transform: translateX(${props => props.$swipeOffset}px) translate(0);
    }
    20% {
      transform: translateX(${props => props.$swipeOffset}px)
        translate(-2px, 2px);
    }
    40% {
      transform: translateX(${props => props.$swipeOffset}px)
        translate(-2px, -2px);
    }
    60% {
      transform: translateX(${props => props.$swipeOffset}px)
        translate(2px, 2px);
    }
    80% {
      transform: translateX(${props => props.$swipeOffset}px)
        translate(2px, -2px);
    }
    100% {
      transform: translateX(${props => props.$swipeOffset}px) translate(0);
    }
  }
`;

/**
 * Theme Label
 */
const ThemeLabel = styled.span<{ theme: ThemeConfig }>`
  display: block;
  font-size: ${props => props.theme.typography.fontSize.small};
  opacity: 0.8;
  margin-top: 4px;

  ${media.maxMobile} {
    display: none;
  }
`;

/**
 * Swipe Indicator
 */
const SwipeIndicator = styled.div<{
  theme: ThemeConfig;
  $visible: boolean;
  $direction: 'left' | 'right';
}>`
  position: absolute;
  top: 50%;
  ${props => props.$direction}: 10px;
  transform: translateY(-50%);
  color: ${props => props.theme.colors.accent};
  font-size: ${props => props.theme.typography.fontSize.large};
  opacity: ${props => (props.$visible ? 1 : 0)};
  transition: opacity 0.2s ease-in-out;
  pointer-events: none;
  z-index: 3;

  animation: ${props => (props.$visible ? 'pulse' : 'none')} 1s ease-in-out
    infinite;

  @keyframes pulse {
    0%,
    100% {
      opacity: 0.6;
    }
    50% {
      opacity: 1;
    }
  }
`;

/**
 * Theme Preview
 */
const ThemePreview = styled.div<{
  theme: ThemeConfig;
  $themeType: ThemeType;
  $active: boolean;
}>`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: ${props => {
    const previewTheme =
      props.$themeType === 'retro-green'
        ? 'linear-gradient(45deg, #00ff4120, #00ff4140)'
        : 'linear-gradient(45deg, #b794f620, #b794f640)';
    return props.$active ? previewTheme : 'transparent';
  }};
  opacity: ${props => (props.$active ? 1 : 0)};
  transition: opacity 0.3s ease-in-out;
  pointer-events: none;
  z-index: 0;
`;

/**
 * Swipe Theme Switcher Component
 */
export const SwipeThemeSwitcher: React.FC<SwipeThemeSwitcherProps> = ({
  className = '',
  showLabels = true,
  enableSwipe = true,
  sensitivity = 50,
}) => {
  const { currentTheme, setTheme, themeConfig } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(
    null
  );
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [showSwipeIndicator, setShowSwipeIndicator] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right'>(
    'right'
  );

  /**
   * Handle theme toggle
   */
  const toggleTheme = () => {
    const newTheme: ThemeType =
      currentTheme === 'retro-green' ? 'kiro-purple-ghost' : 'retro-green';
    setTheme(newTheme);
  };

  /**
   * Handle touch start
   */
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!enableSwipe) return;

    const touch = e.targetTouches[0];
    setTouchStart({ x: touch.clientX, y: touch.clientY });
    setTouchEnd(null);
  };

  /**
   * Handle touch move
   */
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!enableSwipe || !touchStart) return;

    const touch = e.targetTouches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;

    // Only handle horizontal swipes
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      e.preventDefault();
      setSwipeOffset(deltaX * 0.5); // Dampen the movement
      setTouchEnd({ x: touch.clientX, y: touch.clientY });

      // Show swipe indicator
      if (Math.abs(deltaX) > sensitivity * 0.5) {
        setShowSwipeIndicator(true);
        setSwipeDirection(deltaX > 0 ? 'right' : 'left');
      } else {
        setShowSwipeIndicator(false);
      }
    }
  };

  /**
   * Handle touch end
   */
  const handleTouchEnd = () => {
    if (!enableSwipe || !touchStart || !touchEnd) {
      setSwipeOffset(0);
      setShowSwipeIndicator(false);
      return;
    }

    const deltaX = touchEnd.x - touchStart.x;
    const deltaY = touchEnd.y - touchStart.y;

    // Only trigger swipe if horizontal movement is greater than vertical
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > sensitivity) {
      toggleTheme();
    }

    // Reset state
    setTouchStart(null);
    setTouchEnd(null);
    setSwipeOffset(0);
    setShowSwipeIndicator(false);
  };

  /**
   * Handle keyboard navigation
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleTheme();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      toggleTheme();
    }
  };

  /**
   * Show swipe hint on mount (mobile only)
   */
  useEffect(() => {
    const isMobile = window.innerWidth <= 768;
    if (isMobile && enableSwipe) {
      const timer = setTimeout(() => {
        setShowSwipeIndicator(true);
        setSwipeDirection('right');

        const hideTimer = setTimeout(() => {
          setShowSwipeIndicator(false);
        }, 2000);

        return () => clearTimeout(hideTimer);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [enableSwipe]);

  return (
    <SwitcherContainer
      ref={containerRef}
      theme={themeConfig}
      className={className}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Switch to ${currentTheme === 'retro-green' ? 'Kiro Purple Ghost' : 'Retro Green'} theme`}
    >
      {/* Theme Previews */}
      <ThemePreview
        theme={themeConfig}
        $themeType="retro-green"
        $active={currentTheme === 'retro-green'}
      />
      <ThemePreview
        theme={themeConfig}
        $themeType="kiro-purple-ghost"
        $active={currentTheme === 'kiro-purple-ghost'}
      />

      {/* Theme Toggle Button */}
      <ThemeToggle
        theme={themeConfig}
        $active={true}
        $swipeOffset={swipeOffset}
        onClick={toggleTheme}
      >
        <div>
          {currentTheme === 'retro-green' ? 'RETRO GREEN' : 'KIRO PURPLE GHOST'}
          {showLabels && (
            <ThemeLabel theme={themeConfig}>
              {enableSwipe ? 'TAP OR SWIPE TO SWITCH' : 'TAP TO SWITCH'}
            </ThemeLabel>
          )}
        </div>
      </ThemeToggle>

      {/* Swipe Indicators */}
      <SwipeIndicator
        theme={themeConfig}
        $visible={showSwipeIndicator && swipeDirection === 'left'}
        $direction="left"
      >
        ◀
      </SwipeIndicator>
      <SwipeIndicator
        theme={themeConfig}
        $visible={showSwipeIndicator && swipeDirection === 'right'}
        $direction="right"
      >
        ▶
      </SwipeIndicator>
    </SwitcherContainer>
  );
};

/**
 * Compact Theme Switcher for mobile
 */
interface CompactThemeSwitcherProps {
  className?: string;
}

const CompactContainer = styled.div<{ theme: ThemeConfig }>`
  display: flex;
  align-items: center;
  gap: ${spacing.mobile.xs};
  padding: ${spacing.mobile.xs};
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid ${props => props.theme.colors.secondary};
  border-radius: 0;

  ${media.tablet} {
    gap: ${spacing.tablet.xs};
    padding: ${spacing.tablet.xs};
  }
`;

const CompactButton = styled.button<{
  theme: ThemeConfig;
  $active: boolean;
}>`
  width: 32px;
  height: 32px;
  background: ${props =>
    props.$active ? props.theme.colors.primary : 'transparent'};
  border: 1px solid
    ${props =>
      props.$active
        ? props.theme.colors.primary
        : props.theme.colors.secondary};
  color: ${props =>
    props.$active ? props.theme.colors.background : props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  cursor: pointer;
  transition: all 0.2s ease-in-out;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &:active {
    transform: scale(0.95);
  }
`;

export const CompactThemeSwitcher: React.FC<CompactThemeSwitcherProps> = ({
  className = '',
}) => {
  const { currentTheme, setTheme, themeConfig } = useTheme();

  const handleThemeChange = (theme: ThemeType) => {
    setTheme(theme);
  };

  return (
    <CompactContainer theme={themeConfig} className={className}>
      <CompactButton
        theme={themeConfig}
        $active={currentTheme === 'retro-green'}
        onClick={() => handleThemeChange('retro-green')}
        title="Retro Green Theme"
      >
        G
      </CompactButton>
      <CompactButton
        theme={themeConfig}
        $active={currentTheme === 'kiro-purple-ghost'}
        onClick={() => handleThemeChange('kiro-purple-ghost')}
        title="Kiro Purple Ghost Theme"
      >
        P
      </CompactButton>
    </CompactContainer>
  );
};
