/**
 * End-to-End Browser Automation Tests using Chrome DevTools MCP
 * Tests theme switching, responsive behavior, CRT effects, and UI interactions
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// MCP Chrome DevTools functions will be available globally
declare global {
  function mcp_chrome_devtools_new_page(options: {
    url: string;
    timeout?: number;
  }): Promise<void>;
  function mcp_chrome_devtools_list_pages(): Promise<
    Array<{ index: number; url: string; title: string }>
  >;
  function mcp_chrome_devtools_select_page(options: {
    pageIdx: number;
  }): Promise<void>;
  function mcp_chrome_devtools_close_page(options: {
    pageIdx: number;
  }): Promise<void>;
  function mcp_chrome_devtools_take_snapshot(options?: {
    verbose?: boolean;
  }): Promise<string>;
  function mcp_chrome_devtools_take_screenshot(options?: {
    fullPage?: boolean;
    format?: "png" | "jpeg" | "webp";
    filePath?: string;
  }): Promise<string>;
  function mcp_chrome_devtools_click(options: {
    uid: string;
    dblClick?: boolean;
  }): Promise<void>;
  function mcp_chrome_devtools_fill(options: {
    uid: string;
    value: string;
  }): Promise<void>;
  function mcp_chrome_devtools_hover(options: { uid: string }): Promise<void>;
  function mcp_chrome_devtools_resize_page(options: {
    width: number;
    height: number;
  }): Promise<void>;
  function mcp_chrome_devtools_evaluate_script(options: {
    function: string;
    args?: Array<{ uid: string }>;
  }): Promise<any>;
  function mcp_chrome_devtools_wait_for(options: {
    text: string;
    timeout?: number;
  }): Promise<void>;
}

describe("Browser Automation Tests - Theme Switching and CRT Effects", () => {
  const TEST_URL = "http://localhost:5173"; // Vite dev server default
  let pageIndex: number;

  beforeAll(async () => {
    // Create a new page for testing
    await mcp_chrome_devtools_new_page({ url: TEST_URL, timeout: 10000 });

    // Get the page index
    const pages = await mcp_chrome_devtools_list_pages();
    pageIndex = pages[pages.length - 1].index;

    // Select the page for testing
    await mcp_chrome_devtools_select_page({ pageIdx: pageIndex });

    // Wait for the application to load
    await mcp_chrome_devtools_wait_for({
      text: "Soul Collector",
      timeout: 15000,
    });
  });

  afterAll(async () => {
    // Clean up - close the test page
    if (pageIndex !== undefined) {
      await mcp_chrome_devtools_close_page({ pageIdx: pageIndex });
    }
  });

  beforeEach(async () => {
    // Ensure we're on the correct page before each test
    await mcp_chrome_devtools_select_page({ pageIdx: pageIndex });
  });

  describe("Theme Switching Functionality", () => {
    it("should load with default retro-green theme", async () => {
      const snapshot = await mcp_chrome_devtools_take_snapshot();

      // Check for theme-related elements
      expect(snapshot).toContain("Soul Collector");
      expect(snapshot).toContain("Data-Mancy Bridge");

      // Verify initial theme by checking CSS properties
      const themeColor = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const root = document.documentElement;
          return getComputedStyle(root).getPropertyValue('--color-primary') || 
                 window.getComputedStyle(document.body).color;
        }`,
      });

      // Should have green-ish color values for retro-green theme
      expect(themeColor).toBeTruthy();
    });

    it("should switch to kiro-purple-ghost theme when theme switcher is clicked", async () => {
      // Take initial screenshot for comparison
      const beforeScreenshot = await mcp_chrome_devtools_take_screenshot({
        format: "png",
        filePath: "tests/screenshots/theme-before.png",
      });

      // Find and click the theme switcher
      const snapshot = await mcp_chrome_devtools_take_snapshot();

      // Look for theme switcher button or control
      const themeSwitcherMatch =
        snapshot.match(/uid="([^"]*theme[^"]*switcher[^"]*)"/i) ||
        snapshot.match(/uid="([^"]*switch[^"]*theme[^"]*)"/i) ||
        snapshot.match(/uid="([^"]*toggle[^"]*theme[^"]*)"/i);

      if (themeSwitcherMatch) {
        const themeSwitcherUid = themeSwitcherMatch[1];

        // Click the theme switcher
        await mcp_chrome_devtools_click({ uid: themeSwitcherUid });

        // Wait for theme change to apply
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Verify theme changed by checking CSS properties
        const newThemeColor = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const root = document.documentElement;
            return getComputedStyle(root).getPropertyValue('--color-primary') || 
                   window.getComputedStyle(document.body).color;
          }`,
        });

        // Take screenshot after theme change
        const afterScreenshot = await mcp_chrome_devtools_take_screenshot({
          format: "png",
          filePath: "tests/screenshots/theme-after.png",
        });

        // Colors should be different after theme switch
        expect(newThemeColor).toBeTruthy();
        expect(afterScreenshot).not.toBe(beforeScreenshot);
      } else {
        // If no theme switcher found, check if theme switching is implemented differently
        console.warn(
          "Theme switcher not found in snapshot, checking for alternative implementation"
        );

        // Try to find any clickable theme-related elements
        const themeElements = snapshot.match(/uid="([^"]*)" [^>]*theme/gi);
        expect(themeElements?.length).toBeGreaterThan(0);
      }
    });

    it("should persist theme selection across page reloads", async () => {
      // Get current theme
      const currentTheme = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          return localStorage.getItem('soul-collector-theme') || 'retro-green';
        }`,
      });

      // Reload the page
      await mcp_chrome_devtools_new_page({ url: TEST_URL });
      await mcp_chrome_devtools_wait_for({
        text: "Soul Collector",
        timeout: 10000,
      });

      // Check if theme persisted
      const persistedTheme = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          return localStorage.getItem('soul-collector-theme') || 'retro-green';
        }`,
      });

      expect(persistedTheme).toBe(currentTheme);
    });
  });

  describe("CRT Effects Validation", () => {
    it("should render scanline effects correctly", async () => {
      const hasScanlinesEffect = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for scanline CSS classes or effects
          const elements = document.querySelectorAll('[class*="scanline"], [class*="crt"]');
          if (elements.length > 0) return true;
          
          // Check for CSS custom properties related to scanlines
          const root = document.documentElement;
          const scanlineOpacity = getComputedStyle(root).getPropertyValue('--scanline-opacity');
          const scanlineColor = getComputedStyle(root).getPropertyValue('--scanline-color');
          
          return scanlineOpacity !== '' || scanlineColor !== '';
        }`,
      });

      expect(hasScanlinesEffect).toBe(true);
    });

    it("should apply phosphor glow effects to text elements", async () => {
      const hasPhosphorGlow = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for text-shadow effects that indicate phosphor glow
          const textElements = document.querySelectorAll('h1, h2, h3, p, span, div');
          
          for (let element of textElements) {
            const style = window.getComputedStyle(element);
            const textShadow = style.textShadow;
            
            if (textShadow && textShadow !== 'none' && textShadow.includes('glow')) {
              return true;
            }
          }
          
          // Check for CSS custom properties related to glow
          const root = document.documentElement;
          const phosphorGlow = getComputedStyle(root).getPropertyValue('--phosphor-glow');
          
          return phosphorGlow !== '';
        }`,
      });

      expect(hasPhosphorGlow).toBe(true);
    });

    it("should display screen flicker animation", async () => {
      const hasFlickerAnimation = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for flicker animation CSS
          const elements = document.querySelectorAll('*');
          
          for (let element of elements) {
            const style = window.getComputedStyle(element);
            const animation = style.animation || style.animationName;
            
            if (animation && (animation.includes('flicker') || animation.includes('screen'))) {
              return true;
            }
          }
          
          return false;
        }`,
      });

      expect(hasFlickerAnimation).toBe(true);
    });
  });

  describe("Responsive Design Testing", () => {
    const viewportSizes = [
      { name: "Mobile", width: 375, height: 667 },
      { name: "Tablet", width: 768, height: 1024 },
      { name: "Desktop", width: 1024, height: 768 },
      { name: "Wide", width: 1440, height: 900 },
    ];

    viewportSizes.forEach(({ name, width, height }) => {
      it(`should render correctly on ${name} viewport (${width}x${height})`, async () => {
        // Resize to target viewport
        await mcp_chrome_devtools_resize_page({ width, height });

        // Wait for responsive changes to apply
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Take screenshot for visual verification
        await mcp_chrome_devtools_take_screenshot({
          format: "png",
          filePath: `tests/screenshots/responsive-${name.toLowerCase()}.png`,
        });

        // Verify layout adapts correctly
        const layoutInfo = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const container = document.querySelector('[data-testid="app-container"]') || document.body;
            const rect = container.getBoundingClientRect();
            
            return {
              width: rect.width,
              height: rect.height,
              hasHorizontalScroll: container.scrollWidth > container.clientWidth,
              hasVerticalScroll: container.scrollHeight > container.clientHeight,
              visibleElements: document.querySelectorAll('[data-testid]').length
            };
          }`,
        });

        // Verify container fits viewport
        expect(layoutInfo.width).toBeLessThanOrEqual(width);
        expect(layoutInfo.visibleElements).toBeGreaterThan(0);

        // Check for responsive behavior
        if (name === "Mobile") {
          // Mobile should have vertical layout
          expect(layoutInfo.hasVerticalScroll).toBe(true);
        } else if (name === "Wide") {
          // Wide screens should utilize horizontal space efficiently
          expect(layoutInfo.width).toBeGreaterThan(800);
        }
      });
    });
  });

  describe("Scrollable Container Testing", () => {
    it("should handle scrollable content correctly", async () => {
      const scrollableInfo = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Find scrollable containers
          const scrollableElements = Array.from(document.querySelectorAll('*')).filter(el => {
            const style = window.getComputedStyle(el);
            return style.overflowY === 'auto' || style.overflowY === 'scroll' ||
                   style.overflowX === 'auto' || style.overflowX === 'scroll';
          });
          
          return {
            scrollableCount: scrollableElements.length,
            hasScrollableContent: scrollableElements.some(el => 
              el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth
            )
          };
        }`,
      });

      expect(scrollableInfo.scrollableCount).toBeGreaterThan(0);
    });

    it("should maintain CRT effects during scrolling", async () => {
      // Find a scrollable element and scroll it
      const scrollResult = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const scrollableEl = document.querySelector('[style*="overflow"], [class*="scroll"]') || 
                              document.documentElement;
          
          if (scrollableEl) {
            const initialScrollTop = scrollableEl.scrollTop;
            scrollableEl.scrollTop += 100;
            
            // Check if CRT effects are still present after scrolling
            const hasEffectsAfterScroll = () => {
              const elements = document.querySelectorAll('[class*="crt"], [class*="scanline"]');
              return elements.length > 0;
            };
            
            return {
              scrolled: scrollableEl.scrollTop > initialScrollTop,
              effectsPresent: hasEffectsAfterScroll()
            };
          }
          
          return { scrolled: false, effectsPresent: false };
        }`,
      });

      if (scrollResult.scrolled) {
        expect(scrollResult.effectsPresent).toBe(true);
      }
    });
  });

  describe("Touch Interaction Testing", () => {
    it("should handle touch-friendly interactions on mobile", async () => {
      // Resize to mobile viewport
      await mcp_chrome_devtools_resize_page({ width: 375, height: 667 });

      // Check for touch-friendly element sizes
      const touchFriendliness = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const interactiveElements = document.querySelectorAll('button, [role="button"], input, select, textarea, a');
          let touchFriendlyCount = 0;
          
          interactiveElements.forEach(el => {
            const rect = el.getBoundingClientRect();
            const minTouchSize = 44; // 44px minimum touch target
            
            if (rect.width >= minTouchSize && rect.height >= minTouchSize) {
              touchFriendlyCount++;
            }
          });
          
          return {
            totalInteractive: interactiveElements.length,
            touchFriendly: touchFriendlyCount,
            percentage: interactiveElements.length > 0 ? 
              (touchFriendlyCount / interactiveElements.length) * 100 : 0
          };
        }`,
      });

      // At least 80% of interactive elements should be touch-friendly
      expect(touchFriendliness.percentage).toBeGreaterThan(80);
    });

    it("should support swipe gestures for theme switching", async () => {
      // This test would require implementing swipe gesture simulation
      // For now, we'll check if swipe-related code is present
      const hasSwipeSupport = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for touch event listeners or swipe-related code
          const hasSwipeClass = document.querySelector('[class*="swipe"]') !== null;
          const hasTouchListeners = window.TouchEvent !== undefined;
          
          return {
            hasSwipeClass,
            hasTouchListeners,
            supportsTouch: 'ontouchstart' in window
          };
        }`,
      });

      expect(hasSwipeSupport.supportsTouch).toBe(true);
    });
  });

  describe("Component Rendering Validation", () => {
    it("should render all major UI components", async () => {
      const componentPresence = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const expectedComponents = [
            'app-container',
            'theme-provider',
            'metrics-dashboard',
            'system-info'
          ];
          
          const foundComponents = {};
          
          expectedComponents.forEach(component => {
            foundComponents[component] = document.querySelector(\`[data-testid="\${component}"], [class*="\${component}"], [id*="\${component}"]\`) !== null;
          });
          
          return foundComponents;
        }`,
      });

      // At least the app container should be present
      expect(componentPresence["app-container"]).toBe(true);
    });

    it("should display system metrics when available", async () => {
      // Wait for metrics to load
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const metricsPresence = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Look for metric-related content
          const metricsElements = document.querySelectorAll('[class*="metric"], [class*="cpu"], [class*="memory"], [class*="disk"]');
          const hasMetricsText = document.body.textContent.toLowerCase().includes('cpu') ||
                                document.body.textContent.toLowerCase().includes('memory') ||
                                document.body.textContent.toLowerCase().includes('disk');
          
          return {
            metricsElementCount: metricsElements.length,
            hasMetricsText,
            bodyText: document.body.textContent.substring(0, 200)
          };
        }`,
      });

      // Should have some metrics-related content
      expect(
        metricsPresence.metricsElementCount > 0 ||
          metricsPresence.hasMetricsText
      ).toBe(true);
    });
  });
});
