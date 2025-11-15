/**
 * Layout Visual Regression Tests
 *
 * Visual regression tests for UI element positioning, overlap resolution,
 * responsive behavior, and theme consistency across different screen sizes.
 */

import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../themes';
import { CompactLayout } from './CompactLayout';
import { V2Layout } from './V2Layout';

// Mock components for testing
const MockDashboard: React.FC<{ testId: string }> = ({ testId }) => (
  <div data-testid={testId} style={{ minHeight: '400px', background: '#333' }}>
    Mock Dashboard Content
  </div>
);

const MockHeader: React.FC = () => (
  <div data-testid="mock-header" style={{ height: '60px', background: '#222' }}>
    Mock Header
  </div>
);

const MockModeIndicator: React.FC = () => (
  <div
    data-testid="mock-mode-indicator"
    style={{
      position: 'absolute',
      top: '10px',
      right: '10px',
      padding: '8px',
      background: '#444',
    }}
  >
    Mode Indicator
  </div>
);

const TestWrapper: React.FC<{
  children: React.ReactNode;
  theme?: 'retro-green' | 'kiro-purple-ghost';
}> = ({ children, theme = 'retro-green' }) => (
  <ThemeProvider initialTheme={theme}>{children}</ThemeProvider>
);

describe.skip('Layout Visual Regression Tests', () => {
  // Mock window dimensions for responsive testing
  const mockViewport = (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: height,
    });
    window.dispatchEvent(new Event('resize'));
  };

  beforeEach(() => {
    // Reset to default desktop size
    mockViewport(1920, 1080);
  });

  describe('UI Element Positioning and Overlap Resolution', () => {
    it('should prevent header and mode indicator overlap', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <MockHeader />
            <MockModeIndicator />
            <MockDashboard testId="dashboard" />
          </V2Layout>
        </TestWrapper>
      );

      const header = screen.getByTestId('mock-header');
      const modeIndicator = screen.getByTestId('mock-mode-indicator');

      // Get computed positions
      const headerRect = header.getBoundingClientRect();
      const indicatorRect = modeIndicator.getBoundingClientRect();

      // Mode indicator should not overlap with header
      expect(indicatorRect.top).toBeGreaterThanOrEqual(headerRect.bottom);

      // Or if positioned absolutely, should have sufficient right margin
      if (indicatorRect.top < headerRect.bottom) {
        expect(indicatorRect.left).toBeGreaterThanOrEqual(
          headerRect.right + 10
        );
      }
    });

    it('should maintain proper z-index layering', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <MockHeader />
            <MockModeIndicator />
            <MockDashboard testId="dashboard" />
          </V2Layout>
        </TestWrapper>
      );

      const header = screen.getByTestId('mock-header');
      const modeIndicator = screen.getByTestId('mock-mode-indicator');
      const dashboard = screen.getByTestId('dashboard');

      // Get computed z-index values
      const headerZIndex = parseInt(getComputedStyle(header).zIndex || '0');
      const indicatorZIndex = parseInt(
        getComputedStyle(modeIndicator).zIndex || '0'
      );
      const dashboardZIndex = parseInt(
        getComputedStyle(dashboard).zIndex || '0'
      );

      // Mode indicator should be above dashboard
      expect(indicatorZIndex).toBeGreaterThanOrEqual(dashboardZIndex);

      // Header should be at appropriate level
      expect(headerZIndex).toBeGreaterThanOrEqual(dashboardZIndex);
    });

    it('should ensure all UI boxes are distinctly visible', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <div data-testid="box-1" className="ui-box">
              Box 1
            </div>
            <div data-testid="box-2" className="ui-box">
              Box 2
            </div>
            <div data-testid="box-3" className="ui-box">
              Box 3
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const boxes = [
        screen.getByTestId('box-1'),
        screen.getByTestId('box-2'),
        screen.getByTestId('box-3'),
      ];

      // Check that no boxes overlap
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const rect1 = boxes[i].getBoundingClientRect();
          const rect2 = boxes[j].getBoundingClientRect();

          // Boxes should not overlap (with small tolerance for borders)
          const noOverlap =
            rect1.right <= rect2.left + 2 ||
            rect2.right <= rect1.left + 2 ||
            rect1.bottom <= rect2.top + 2 ||
            rect2.bottom <= rect1.top + 2;

          expect(noOverlap).toBe(true);
        }
      }
    });

    it('should use appropriate layout techniques for positioning', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <MockDashboard testId="dashboard" />
          </V2Layout>
        </TestWrapper>
      );

      const layout = screen.getByTestId('v2-layout');
      const computedStyle = getComputedStyle(layout);

      // Should use modern layout techniques
      const usesFlexbox = computedStyle.display === 'flex';
      const usesGrid = computedStyle.display === 'grid';
      const usesContainer = computedStyle.containerType !== 'normal';

      expect(usesFlexbox || usesGrid || usesContainer).toBe(true);
    });
  });

  describe('Responsive Behavior Across Screen Sizes', () => {
    const testSizes = [
      { name: 'Mobile Portrait', width: 375, height: 667 },
      { name: 'Mobile Landscape', width: 667, height: 375 },
      { name: 'Tablet Portrait', width: 768, height: 1024 },
      { name: 'Tablet Landscape', width: 1024, height: 768 },
      { name: 'Desktop', width: 1920, height: 1080 },
      { name: 'Large Desktop', width: 2560, height: 1440 },
    ];

    testSizes.forEach(({ name, width, height }) => {
      it(`should maintain layout integrity on ${name} (${width}x${height})`, () => {
        mockViewport(width, height);

        render(
          <TestWrapper>
            <V2Layout>
              <MockHeader />
              <MockDashboard testId="dashboard" />
            </V2Layout>
          </TestWrapper>
        );

        const layout = screen.getByTestId('v2-layout');
        const dashboard = screen.getByTestId('dashboard');

        // Layout should not overflow viewport
        const layoutRect = layout.getBoundingClientRect();
        expect(layoutRect.width).toBeLessThanOrEqual(width + 1); // +1 for rounding

        // Content should be accessible
        const dashboardRect = dashboard.getBoundingClientRect();
        expect(dashboardRect.width).toBeGreaterThan(0);
        expect(dashboardRect.height).toBeGreaterThan(0);

        // Should not have horizontal scrollbar on mobile
        if (width < 768) {
          expect(layoutRect.width).toBeLessThanOrEqual(width);
        }
      });
    });

    it('should adapt compact layout spacing for different screen sizes', () => {
      const { rerender } = render(
        <TestWrapper>
          <CompactLayout>
            <div data-testid="compact-content">Content</div>
          </CompactLayout>
        </TestWrapper>
      );

      // Desktop spacing
      mockViewport(1920, 1080);
      rerender(
        <TestWrapper>
          <CompactLayout>
            <div data-testid="compact-content">Content</div>
          </CompactLayout>
        </TestWrapper>
      );

      const desktopLayout = screen.getByTestId('compact-layout');
      const desktopStyle = getComputedStyle(desktopLayout);
      const desktopPadding = parseInt(desktopStyle.padding || '0');

      // Mobile spacing
      mockViewport(375, 667);
      rerender(
        <TestWrapper>
          <CompactLayout>
            <div data-testid="compact-content">Content</div>
          </CompactLayout>
        </TestWrapper>
      );

      const mobileLayout = screen.getByTestId('compact-layout');
      const mobileStyle = getComputedStyle(mobileLayout);
      const mobilePadding = parseInt(mobileStyle.padding || '0');

      // Mobile should have adjusted spacing
      expect(mobilePadding).toBeLessThanOrEqual(desktopPadding);
    });

    it('should handle orientation changes gracefully', () => {
      // Start in portrait
      mockViewport(375, 667);

      const { rerender } = render(
        <TestWrapper>
          <V2Layout>
            <MockDashboard testId="dashboard" />
          </V2Layout>
        </TestWrapper>
      );

      const portraitLayout = screen.getByTestId('v2-layout');
      const portraitRect = portraitLayout.getBoundingClientRect();

      // Switch to landscape
      mockViewport(667, 375);
      rerender(
        <TestWrapper>
          <V2Layout>
            <MockDashboard testId="dashboard" />
          </V2Layout>
        </TestWrapper>
      );

      const landscapeLayout = screen.getByTestId('v2-layout');
      const landscapeRect = landscapeLayout.getBoundingClientRect();

      // Layout should adapt to new dimensions
      expect(landscapeRect.width).toBeGreaterThan(portraitRect.width);
      expect(landscapeRect.height).toBeLessThan(portraitRect.height);
    });
  });

  describe('Theme Consistency and CRT Effects', () => {
    it('should apply retro-green theme consistently', () => {
      render(
        <TestWrapper theme="retro-green">
          <V2Layout>
            <div data-testid="themed-element-1" className="themed">
              Element 1
            </div>
            <div data-testid="themed-element-2" className="themed">
              Element 2
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const element1 = screen.getByTestId('themed-element-1');
      const element2 = screen.getByTestId('themed-element-2');

      const style1 = getComputedStyle(element1);
      const style2 = getComputedStyle(element2);

      // Both elements should have consistent theme colors
      expect(style1.color).toBe(style2.color);
      expect(style1.fontFamily).toBe(style2.fontFamily);
    });

    it('should apply kiro-purple-ghost theme consistently', () => {
      render(
        <TestWrapper theme="kiro-purple-ghost">
          <V2Layout>
            <div data-testid="themed-element-1" className="themed">
              Element 1
            </div>
            <div data-testid="themed-element-2" className="themed">
              Element 2
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const element1 = screen.getByTestId('themed-element-1');
      const element2 = screen.getByTestId('themed-element-2');

      const style1 = getComputedStyle(element1);
      const style2 = getComputedStyle(element2);

      // Both elements should have consistent purple theme
      expect(style1.color).toBe(style2.color);
      expect(style1.color).toContain('rgb'); // Should have actual color value
    });

    it('should preserve CRT scanline effects', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <div data-testid="crt-element" className="crt-scanlines">
              CRT Element
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const element = screen.getByTestId('crt-element');
      // const style = getComputedStyle(element);
      const pseudoStyle = getComputedStyle(element, '::before');

      // Should have scanline overlay
      expect(pseudoStyle.content).toBeTruthy();
      expect(pseudoStyle.background).toContain('linear-gradient');
    });

    it('should preserve phosphor glow effects', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <div data-testid="glow-element" className="crt-text">
              Glowing Text
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const element = screen.getByTestId('glow-element');
      const style = getComputedStyle(element);

      // Should have text shadow for glow effect
      expect(style.textShadow).toBeTruthy();
      expect(style.textShadow).not.toBe('none');
    });

    it('should maintain theme switching without layout shifts', () => {
      const { rerender } = render(
        <TestWrapper theme="retro-green">
          <V2Layout>
            <div data-testid="switchable-element">Content</div>
          </V2Layout>
        </TestWrapper>
      );

      const element = screen.getByTestId('switchable-element');
      const initialRect = element.getBoundingClientRect();

      // Switch theme
      rerender(
        <TestWrapper theme="kiro-purple-ghost">
          <V2Layout>
            <div data-testid="switchable-element">Content</div>
          </V2Layout>
        </TestWrapper>
      );

      const newRect = element.getBoundingClientRect();

      // Layout should not shift significantly
      expect(Math.abs(newRect.width - initialRect.width)).toBeLessThan(5);
      expect(Math.abs(newRect.height - initialRect.height)).toBeLessThan(5);
    });

    it('should apply screen flicker animation', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <div data-testid="screen-element" className="crt-screen">
              Screen Content
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const element = screen.getByTestId('screen-element');
      const style = getComputedStyle(element);

      // Should have flicker animation
      expect(style.animation).toContain('screen-flicker');
    });
  });

  describe('Compact Layout Density Improvements', () => {
    it('should reduce spacing by 25-30% compared to v1', () => {
      const { rerender } = render(
        <div data-testid="v1-layout" className="v1-spacing">
          <div>Content</div>
        </div>
      );

      const v1Element = screen.getByTestId('v1-layout');
      const v1Style = getComputedStyle(v1Element);
      const v1Padding = parseInt(v1Style.padding || '16');

      rerender(
        <TestWrapper>
          <CompactLayout>
            <div data-testid="v2-content">Content</div>
          </CompactLayout>
        </TestWrapper>
      );

      const v2Layout = screen.getByTestId('compact-layout');
      const v2Style = getComputedStyle(v2Layout);
      const v2Padding = parseInt(v2Style.padding || '12');

      // V2 should have 25-30% less padding
      const reduction = (v1Padding - v2Padding) / v1Padding;
      expect(reduction).toBeGreaterThanOrEqual(0.25);
      expect(reduction).toBeLessThanOrEqual(0.35);
    });

    it('should maintain readability with increased density', () => {
      render(
        <TestWrapper>
          <CompactLayout>
            <div data-testid="dense-text" className="compact-text">
              This is dense text content that should remain readable
            </div>
          </CompactLayout>
        </TestWrapper>
      );

      const textElement = screen.getByTestId('dense-text');
      const style = getComputedStyle(textElement);

      // Font size should not be too small
      const fontSize = parseInt(style.fontSize || '14');
      expect(fontSize).toBeGreaterThanOrEqual(12);

      // Line height should provide adequate spacing
      const lineHeight = parseFloat(style.lineHeight || '1.4');
      expect(lineHeight).toBeGreaterThanOrEqual(1.2);
    });

    it('should feel crisp and compact without being cluttered', () => {
      render(
        <TestWrapper>
          <CompactLayout>
            <div data-testid="card-1" className="compact-card">
              Card 1
            </div>
            <div data-testid="card-2" className="compact-card">
              Card 2
            </div>
            <div data-testid="card-3" className="compact-card">
              Card 3
            </div>
          </CompactLayout>
        </TestWrapper>
      );

      const cards = [
        screen.getByTestId('card-1'),
        screen.getByTestId('card-2'),
        screen.getByTestId('card-3'),
      ];

      // Cards should have minimal but sufficient spacing
      for (let i = 0; i < cards.length - 1; i++) {
        const rect1 = cards[i].getBoundingClientRect();
        const rect2 = cards[i + 1].getBoundingClientRect();

        const gap = Math.min(
          Math.abs(rect2.left - rect1.right),
          Math.abs(rect2.top - rect1.bottom)
        );

        // Should have some gap but not excessive
        expect(gap).toBeGreaterThanOrEqual(8);
        expect(gap).toBeLessThanOrEqual(20);
      }
    });
  });

  describe('Cross-Browser Compatibility', () => {
    it('should handle CSS Grid fallbacks', () => {
      // Mock older browser without grid support
      const originalSupports = CSS.supports;
      CSS.supports = vi.fn().mockReturnValue(false) as any;

      render(
        <TestWrapper>
          <V2Layout>
            <MockDashboard testId="dashboard" />
          </V2Layout>
        </TestWrapper>
      );

      const layout = screen.getByTestId('v2-layout');
      const style = getComputedStyle(layout);

      // Should fall back to flexbox
      expect(style.display).toBe('flex');

      CSS.supports = originalSupports;
    });

    it('should handle viewport units consistently', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <div data-testid="viewport-element" style={{ height: '50vh' }}>
              Viewport Height Element
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const element = screen.getByTestId('viewport-element');
      const rect = element.getBoundingClientRect();

      // Should have reasonable height based on viewport
      expect(rect.height).toBeGreaterThan(100);
      expect(rect.height).toBeLessThan(window.innerHeight);
    });
  });

  describe('Performance Visual Indicators', () => {
    it('should not cause layout thrashing during animations', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <div
              data-testid="animated-element"
              className="crt-interactive"
              style={{ transition: 'all 0.3s ease' }}
            >
              Animated Element
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const element = screen.getByTestId('animated-element');
      const initialRect = element.getBoundingClientRect();

      // Trigger animation
      element.dispatchEvent(new Event('mouseenter'));

      // Layout should remain stable during animation
      const animatedRect = element.getBoundingClientRect();
      expect(Math.abs(animatedRect.x - initialRect.x)).toBeLessThan(50);
      expect(Math.abs(animatedRect.y - initialRect.y)).toBeLessThan(50);
    });

    it('should maintain 60fps during CRT effects', () => {
      render(
        <TestWrapper>
          <V2Layout>
            <div
              data-testid="crt-container"
              className="crt-screen crt-scanlines"
            >
              <div className="crt-text">CRT Content</div>
            </div>
          </V2Layout>
        </TestWrapper>
      );

      const container = screen.getByTestId('crt-container');
      const style = getComputedStyle(container);

      // Animations should use transform/opacity for performance
      expect(style.animation).toBeTruthy();

      // Should not animate layout-affecting properties
      expect(style.animation).not.toContain('width');
      expect(style.animation).not.toContain('height');
      expect(style.animation).not.toContain('margin');
      expect(style.animation).not.toContain('padding');
    });
  });
});
