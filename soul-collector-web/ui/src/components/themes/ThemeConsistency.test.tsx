/**
 * Theme Consistency Tests
 *
 * Tests to ensure theme consistency across all v2 components and
 * proper CRT effects preservation during theme switching.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { ThemeSwitcher } from './ThemeSwitcher';

// Mock v2 components for testing
const MockV2Component: React.FC<{ testId: string; className?: string }> = ({
  testId,
  className = '',
}) => {
  const { themeConfig } = useTheme();

  return (
    <div
      data-testid={testId}
      data-theme={themeConfig.name}
      className={`themed-component ${className}`}
      style={{
        color: themeConfig.colors.primary,
        backgroundColor: themeConfig.colors.background,
        fontFamily: themeConfig.typography.fontFamily,
        textShadow: themeConfig.effects.phosphorGlow,
      }}
    >
      Mock Component
    </div>
  );
};

const MockCRTComponent: React.FC<{ testId: string }> = ({ testId }) => {
  const { themeConfig } = useTheme();

  return (
    <div
      data-testid={testId}
      className="crt-screen crt-scanlines crt-text"
      style={{
        color: themeConfig.colors.primary,
        background: themeConfig.colors.background,
        textShadow: themeConfig.effects.phosphorGlow,
        animation: `screen-flicker ${themeConfig.effects.flickerRate}s infinite`,
      }}
    >
      <div className="crt-content">CRT Content</div>
    </div>
  );
};

const TestThemeProvider: React.FC<{
  children: React.ReactNode;
  initialTheme?: 'retro-green' | 'kiro-purple-ghost';
}> = ({ children, initialTheme = 'retro-green' }) => (
  <ThemeProvider initialTheme={initialTheme}>{children}</ThemeProvider>
);

describe.skip('Theme Consistency Tests', () => {
  describe('Theme Application Across Components', () => {
    it('should apply retro-green theme consistently to all components', () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <MockV2Component testId="component-1" />
          <MockV2Component testId="component-2" />
          <MockV2Component testId="component-3" />
        </TestThemeProvider>
      );

      const components = [
        screen.getByTestId('component-1'),
        screen.getByTestId('component-2'),
        screen.getByTestId('component-3'),
      ];

      // All components should have the same theme
      components.forEach(component => {
        expect(component).toHaveAttribute('data-theme', 'retro-green');

        const style = getComputedStyle(component);
        expect(style.color).toContain('rgb(0, 255, 65)'); // #00ff41 in RGB
        expect(style.backgroundColor).toContain('rgb(0, 0, 0)'); // #000000 in RGB
        expect(style.fontFamily).toContain('Courier New');
      });

      // All components should have consistent styling
      const firstStyle = getComputedStyle(components[0]);
      components.slice(1).forEach(component => {
        const style = getComputedStyle(component);
        expect(style.color).toBe(firstStyle.color);
        expect(style.backgroundColor).toBe(firstStyle.backgroundColor);
        expect(style.fontFamily).toBe(firstStyle.fontFamily);
      });
    });

    it('should apply kiro-purple-ghost theme consistently to all components', () => {
      render(
        <TestThemeProvider initialTheme="kiro-purple-ghost">
          <MockV2Component testId="component-1" />
          <MockV2Component testId="component-2" />
          <MockV2Component testId="component-3" />
        </TestThemeProvider>
      );

      const components = [
        screen.getByTestId('component-1'),
        screen.getByTestId('component-2'),
        screen.getByTestId('component-3'),
      ];

      // All components should have the purple theme
      components.forEach(component => {
        expect(component).toHaveAttribute('data-theme', 'kiro-purple-ghost');

        const style = getComputedStyle(component);
        expect(style.color).toContain('rgb(183, 148, 246)'); // #b794f6 in RGB
        expect(style.backgroundColor).toContain('rgb(26, 11, 46)'); // #1a0b2e in RGB
        expect(style.fontFamily).toContain('Fira Code');
      });
    });

    it('should maintain theme consistency across nested components', () => {
      const NestedComponent: React.FC = () => {
        const { themeConfig } = useTheme();

        return (
          <div data-testid="parent" data-theme={themeConfig.name}>
            <MockV2Component testId="child-1" />
            <div data-testid="nested-container">
              <MockV2Component testId="child-2" />
              <div>
                <MockV2Component testId="deeply-nested" />
              </div>
            </div>
          </div>
        );
      };

      render(
        <TestThemeProvider initialTheme="retro-green">
          <NestedComponent />
        </TestThemeProvider>
      );

      const parent = screen.getByTestId('parent');
      const child1 = screen.getByTestId('child-1');
      const child2 = screen.getByTestId('child-2');
      const deeplyNested = screen.getByTestId('deeply-nested');

      // All components should have the same theme
      [parent, child1, child2, deeplyNested].forEach(component => {
        expect(component).toHaveAttribute('data-theme', 'retro-green');
      });
    });
  });

  describe('Theme Switching Behavior', () => {
    it('should switch themes instantly across all components', async () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <ThemeSwitcher />
          <MockV2Component testId="component-1" />
          <MockV2Component testId="component-2" />
        </TestThemeProvider>
      );

      const component1 = screen.getByTestId('component-1');
      const component2 = screen.getByTestId('component-2');

      // Initially retro-green
      expect(component1).toHaveAttribute('data-theme', 'retro-green');
      expect(component2).toHaveAttribute('data-theme', 'retro-green');

      // Switch to purple theme
      const themeSwitcher = screen.getByTestId('theme-switcher');
      fireEvent.click(themeSwitcher);

      await waitFor(() => {
        expect(component1).toHaveAttribute('data-theme', 'kiro-purple-ghost');
        expect(component2).toHaveAttribute('data-theme', 'kiro-purple-ghost');
      });

      // Styles should update immediately
      const style1 = getComputedStyle(component1);
      const style2 = getComputedStyle(component2);

      expect(style1.color).toContain('rgb(183, 148, 246)');
      expect(style2.color).toContain('rgb(183, 148, 246)');
    });

    it('should not cause layout shifts during theme switching', async () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <ThemeSwitcher />
          <MockV2Component testId="stable-component" />
        </TestThemeProvider>
      );

      const component = screen.getByTestId('stable-component');
      const initialRect = component.getBoundingClientRect();

      // Switch theme
      const themeSwitcher = screen.getByTestId('theme-switcher');
      fireEvent.click(themeSwitcher);

      await waitFor(() => {
        expect(component).toHaveAttribute('data-theme', 'kiro-purple-ghost');
      });

      const newRect = component.getBoundingClientRect();

      // Layout should remain stable
      expect(Math.abs(newRect.width - initialRect.width)).toBeLessThan(2);
      expect(Math.abs(newRect.height - initialRect.height)).toBeLessThan(2);
      expect(Math.abs(newRect.x - initialRect.x)).toBeLessThan(2);
      expect(Math.abs(newRect.y - initialRect.y)).toBeLessThan(2);
    });

    it('should persist theme selection across sessions', async () => {
      // Mock localStorage
      const localStorageMock = {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
      };
      Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
      });

      render(
        <TestThemeProvider>
          <ThemeSwitcher />
          <MockV2Component testId="persistent-component" />
        </TestThemeProvider>
      );

      // Switch theme
      const themeSwitcher = screen.getByTestId('theme-switcher');
      fireEvent.click(themeSwitcher);

      await waitFor(() => {
        expect(localStorageMock.setItem).toHaveBeenCalledWith(
          'soul-collector-theme',
          'kiro-purple-ghost'
        );
      });
    });

    it('should restore theme from localStorage on initialization', () => {
      const localStorageMock = {
        getItem: vi.fn().mockReturnValue('kiro-purple-ghost'),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
      };
      Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
      });

      render(
        <TestThemeProvider>
          <MockV2Component testId="restored-component" />
        </TestThemeProvider>
      );

      const component = screen.getByTestId('restored-component');
      expect(component).toHaveAttribute('data-theme', 'kiro-purple-ghost');
    });
  });

  describe('CRT Effects Preservation', () => {
    it('should preserve scanline effects across theme switches', async () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <ThemeSwitcher />
          <MockCRTComponent testId="crt-component" />
        </TestThemeProvider>
      );

      const crtComponent = screen.getByTestId('crt-component');

      // Check initial scanline effects
      expect(crtComponent).toHaveClass('crt-scanlines');
      const initialPseudoStyle = getComputedStyle(crtComponent, '::before');
      expect(initialPseudoStyle.background).toContain('linear-gradient');

      // Switch theme
      const themeSwitcher = screen.getByTestId('theme-switcher');
      fireEvent.click(themeSwitcher);

      await waitFor(() => {
        expect(crtComponent).toHaveAttribute('data-theme', 'kiro-purple-ghost');
      });

      // Scanline effects should still be present
      expect(crtComponent).toHaveClass('crt-scanlines');
      const newPseudoStyle = getComputedStyle(crtComponent, '::before');
      expect(newPseudoStyle.background).toContain('linear-gradient');
    });

    it('should preserve phosphor glow effects with theme colors', async () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <ThemeSwitcher />
          <MockCRTComponent testId="glow-component" />
        </TestThemeProvider>
      );

      const glowComponent = screen.getByTestId('glow-component');

      // Check initial glow
      expect(glowComponent).toHaveClass('crt-text');
      const initialStyle = getComputedStyle(glowComponent);
      expect(initialStyle.textShadow).toContain('rgb(0, 255, 65)'); // Green glow

      // Switch theme
      const themeSwitcher = screen.getByTestId('theme-switcher');
      fireEvent.click(themeSwitcher);

      await waitFor(() => {
        expect(glowComponent).toHaveAttribute(
          'data-theme',
          'kiro-purple-ghost'
        );
      });

      // Glow should update to purple theme
      const newStyle = getComputedStyle(glowComponent);
      expect(newStyle.textShadow).toContain('rgb(183, 148, 246)'); // Purple glow
    });

    it('should preserve screen flicker animation with theme timing', async () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <ThemeSwitcher />
          <MockCRTComponent testId="flicker-component" />
        </TestThemeProvider>
      );

      const flickerComponent = screen.getByTestId('flicker-component');

      // Check initial flicker
      expect(flickerComponent).toHaveClass('crt-screen');
      const initialStyle = getComputedStyle(flickerComponent);
      expect(initialStyle.animation).toContain('screen-flicker');
      expect(initialStyle.animation).toContain('0.02s'); // Retro green flicker rate

      // Switch theme
      const themeSwitcher = screen.getByTestId('theme-switcher');
      fireEvent.click(themeSwitcher);

      await waitFor(() => {
        expect(flickerComponent).toHaveAttribute(
          'data-theme',
          'kiro-purple-ghost'
        );
      });

      // Flicker should update to purple theme timing
      const newStyle = getComputedStyle(flickerComponent);
      expect(newStyle.animation).toContain('screen-flicker');
      expect(newStyle.animation).toContain('0.025s'); // Purple ghost flicker rate
    });

    it('should maintain glitch effects on interactive elements', async () => {
      const InteractiveComponent: React.FC = () => {
        const { themeConfig } = useTheme();

        return (
          <button
            data-testid="interactive-element"
            className="crt-interactive"
            data-theme={themeConfig.name}
            style={{
              color: themeConfig.colors.primary,
              borderColor: themeConfig.colors.secondary,
            }}
          >
            Interactive Button
          </button>
        );
      };

      render(
        <TestThemeProvider initialTheme="retro-green">
          <ThemeSwitcher />
          <InteractiveComponent />
        </TestThemeProvider>
      );

      const button = screen.getByTestId('interactive-element');

      // Check initial interactive effects
      expect(button).toHaveClass('crt-interactive');

      // Trigger hover to test glitch effect
      fireEvent.mouseEnter(button);
      const hoverStyle = getComputedStyle(button);
      expect(hoverStyle.animation).toContain('glitch');

      // Switch theme
      const themeSwitcher = screen.getByTestId('theme-switcher');
      fireEvent.click(themeSwitcher);

      await waitFor(() => {
        expect(button).toHaveAttribute('data-theme', 'kiro-purple-ghost');
      });

      // Interactive effects should still work
      fireEvent.mouseLeave(button);
      fireEvent.mouseEnter(button);

      const newHoverStyle = getComputedStyle(button);
      expect(newHoverStyle.animation).toContain('glitch');
    });
  });

  describe('Typography and Spacing Consistency', () => {
    it('should apply theme typography consistently', () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <div data-testid="text-container">
            <h1 data-testid="heading" className="themed-heading">
              Heading
            </h1>
            <p data-testid="paragraph" className="themed-text">
              Paragraph
            </p>
            <span data-testid="caption" className="themed-caption">
              Caption
            </span>
          </div>
        </TestThemeProvider>
      );

      const heading = screen.getByTestId('heading');
      const paragraph = screen.getByTestId('paragraph');
      const caption = screen.getByTestId('caption');

      // All should use theme font family
      [heading, paragraph, caption].forEach(element => {
        const style = getComputedStyle(element);
        expect(style.fontFamily).toContain('Courier New');
        expect(style.letterSpacing).toBe('0.5px'); // Retro green letter spacing
      });
    });

    it('should maintain consistent spacing with theme variables', () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <div data-testid="spaced-container" className="themed-spacing">
            <div data-testid="item-1" className="themed-item">
              Item 1
            </div>
            <div data-testid="item-2" className="themed-item">
              Item 2
            </div>
            <div data-testid="item-3" className="themed-item">
              Item 3
            </div>
          </div>
        </TestThemeProvider>
      );

      const container = screen.getByTestId('spaced-container');
      const items = [
        screen.getByTestId('item-1'),
        screen.getByTestId('item-2'),
        screen.getByTestId('item-3'),
      ];

      // Container should use theme spacing
      const containerStyle = getComputedStyle(container);
      expect(containerStyle.gap).toBeTruthy();

      // Items should have consistent spacing
      items.forEach(item => {
        const style = getComputedStyle(item);
        expect(style.padding).toBeTruthy();
        expect(style.margin).toBeTruthy();
      });
    });

    it('should scale typography appropriately for different themes', async () => {
      const { rerender } = render(
        <TestThemeProvider initialTheme="retro-green">
          <div data-testid="scalable-text" className="themed-text">
            Sample Text
          </div>
        </TestThemeProvider>
      );

      const textElement = screen.getByTestId('scalable-text');
      const greenStyle = getComputedStyle(textElement);
      const greenFontSize = parseInt(greenStyle.fontSize || '14');

      rerender(
        <TestThemeProvider initialTheme="kiro-purple-ghost">
          <div data-testid="scalable-text" className="themed-text">
            Sample Text
          </div>
        </TestThemeProvider>
      );

      const purpleStyle = getComputedStyle(textElement);
      const purpleFontSize = parseInt(purpleStyle.fontSize || '14');

      // Font sizes should be appropriate for each theme
      expect(greenFontSize).toBeGreaterThan(10);
      expect(purpleFontSize).toBeGreaterThan(10);

      // Letter spacing should be different between themes
      expect(greenStyle.letterSpacing).toBe('0.5px');
      expect(purpleStyle.letterSpacing).toBe('0.8px');
    });
  });

  describe('Color Accessibility and Contrast', () => {
    it('should maintain sufficient contrast ratios in retro-green theme', () => {
      render(
        <TestThemeProvider initialTheme="retro-green">
          <div data-testid="contrast-test" className="themed-text">
            Test Text
          </div>
        </TestThemeProvider>
      );

      const element = screen.getByTestId('contrast-test');
      const style = getComputedStyle(element);

      // Green on black should have high contrast
      expect(style.color).toContain('rgb(0, 255, 65)'); // Bright green
      expect(style.backgroundColor).toContain('rgb(0, 0, 0)'); // Black
    });

    it('should maintain sufficient contrast ratios in kiro-purple-ghost theme', () => {
      render(
        <TestThemeProvider initialTheme="kiro-purple-ghost">
          <div data-testid="contrast-test" className="themed-text">
            Test Text
          </div>
        </TestThemeProvider>
      );

      const element = screen.getByTestId('contrast-test');
      const style = getComputedStyle(element);

      // Purple on dark background should have adequate contrast
      expect(style.color).toContain('rgb(183, 148, 246)'); // Light purple
      expect(style.backgroundColor).toContain('rgb(26, 11, 46)'); // Dark purple
    });

    it('should provide appropriate focus indicators for both themes', async () => {
      const FocusableComponent: React.FC<{ theme: string }> = ({ theme }) => {
        const { themeConfig } = useTheme();

        return (
          <button
            data-testid="focusable-button"
            className="themed-button"
            data-theme={theme}
            style={{
              color: themeConfig.colors.primary,
              borderColor: themeConfig.colors.secondary,
            }}
          >
            Focusable Button
          </button>
        );
      };

      const { rerender } = render(
        <TestThemeProvider initialTheme="retro-green">
          <FocusableComponent theme="retro-green" />
        </TestThemeProvider>
      );

      const button = screen.getByTestId('focusable-button');

      // Focus the button
      button.focus();
      const greenFocusStyle = getComputedStyle(button);
      expect(greenFocusStyle.outline).toBeTruthy();

      rerender(
        <TestThemeProvider initialTheme="kiro-purple-ghost">
          <FocusableComponent theme="kiro-purple-ghost" />
        </TestThemeProvider>
      );

      // Focus should still be visible in purple theme
      button.focus();
      const purpleFocusStyle = getComputedStyle(button);
      expect(purpleFocusStyle.outline).toBeTruthy();
    });
  });
});
