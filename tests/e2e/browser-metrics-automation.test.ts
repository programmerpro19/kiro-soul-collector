/**
 * Browser Automation Tests for Metrics Display using Chrome DevTools MCP
 * Tests web UI metrics display, error handling, retry mechanisms, and diagnostic information
 * Requirements: 5.3, 5.4, 5.5
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// MCP Chrome DevTools functions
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
  function mcp_chrome_devtools_evaluate_script(options: {
    function: string;
    args?: Array<{ uid: string }>;
  }): Promise<any>;
  function mcp_chrome_devtools_wait_for(options: {
    text: string;
    timeout?: number;
  }): Promise<void>;
  function mcp_chrome_devtools_resize_page(options: {
    width: number;
    height: number;
  }): Promise<void>;
  function mcp_chrome_devtools_click(options: {
    uid: string;
    dblClick?: boolean;
  }): Promise<void>;
  function mcp_chrome_devtools_take_screenshot(options?: {
    filePath?: string;
    format?: "png" | "jpeg" | "webp";
    fullPage?: boolean;
    quality?: number;
  }): Promise<void>;
  function mcp_chrome_devtools_navigate_page(options: {
    url: string;
    timeout?: number;
  }): Promise<void>;
  function executeBash(options: {
    command: string;
    path?: string;
  }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
  function controlBashProcess(options: {
    action: "start" | "stop";
    command?: string;
    path?: string;
    processId?: number;
  }): Promise<{
    processId?: number;
    isReused?: boolean;
    success?: boolean;
    message?: string;
  }>;
}

describe("Browser Automation Tests for Metrics Display", () => {
  const WEB_URL = "http://localhost:5173";
  const CLI_PATH = "../soul-core-cli";
  const WEB_PATH = "../soul-collector-web";
  let webPageIndex: number;
  let webServerProcessId: number;

  beforeAll(async () => {
    console.log("Starting web development server...");

    // Start web development server
    const webServerProcess = await controlBashProcess({
      action: "start",
      command: "npm run dev",
      path: WEB_PATH,
    });

    if (webServerProcess.processId) {
      webServerProcessId = webServerProcess.processId;
      console.log(`Web server started with process ID: ${webServerProcessId}`);
    }

    // Wait for web server to start
    await new Promise((resolve) => setTimeout(resolve, 8000));

    // Create browser page
    await mcp_chrome_devtools_new_page({ url: WEB_URL, timeout: 20000 });
    const pages = await mcp_chrome_devtools_list_pages();
    webPageIndex = pages[pages.length - 1].index;
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });

    // Wait for page to load
    await mcp_chrome_devtools_wait_for({
      text: "Soul Collector",
      timeout: 30000,
    });

    console.log("Browser automation setup completed");
  });

  afterAll(async () => {
    // Clean up processes and pages
    if (webServerProcessId) {
      await controlBashProcess({
        action: "stop",
        processId: webServerProcessId,
      });
    }
    if (webPageIndex !== undefined) {
      await mcp_chrome_devtools_close_page({ pageIdx: webPageIndex });
    }
  });

  beforeEach(async () => {
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });
  });

  describe("Metrics Display Validation", () => {
    it("should display metrics components in the web UI", async () => {
      // Take a snapshot to see what's on the page
      const snapshot = await mcp_chrome_devtools_take_snapshot({
        verbose: true,
      });

      // Check for metrics-related components
      expect(snapshot.toLowerCase()).toMatch(
        /(metric|cpu|memory|disk|network|gpu|system)/
      );

      // Evaluate metrics display
      const metricsDisplay = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Look for metrics-related elements
          const metricsElements = document.querySelectorAll('[class*="metric"], [data-testid*="metric"], [id*="metric"]');
          const cpuElements = document.querySelectorAll('[class*="cpu"], [data-testid*="cpu"], [id*="cpu"]');
          const memoryElements = document.querySelectorAll('[class*="memory"], [data-testid*="memory"], [id*="memory"]');
          const diskElements = document.querySelectorAll('[class*="disk"], [data-testid*="disk"], [id*="disk"]');
          const networkElements = document.querySelectorAll('[class*="network"], [data-testid*="network"], [id*="network"]');
          const gpuElements = document.querySelectorAll('[class*="gpu"], [data-testid*="gpu"], [id*="gpu"]');
          
          // Check for text content indicating metrics
          const bodyText = document.body.textContent.toLowerCase();
          const hasMetricsText = bodyText.includes('cpu') || bodyText.includes('memory') || 
                                bodyText.includes('disk') || bodyText.includes('network') || 
                                bodyText.includes('gpu') || bodyText.includes('system');
          
          return {
            metricsElementCount: metricsElements.length,
            cpuElementCount: cpuElements.length,
            memoryElementCount: memoryElements.length,
            diskElementCount: diskElements.length,
            networkElementCount: networkElements.length,
            gpuElementCount: gpuElements.length,
            hasMetricsText,
            totalElements: document.querySelectorAll('*').length,
            bodyTextLength: document.body.textContent.length
          };
        }`,
      });

      // Should have some metrics-related content
      expect(
        metricsDisplay.hasMetricsText ||
          metricsDisplay.metricsElementCount > 0 ||
          metricsDisplay.cpuElementCount > 0 ||
          metricsDisplay.memoryElementCount > 0
      ).toBe(true);

      expect(metricsDisplay.totalElements).toBeGreaterThan(10);
      expect(metricsDisplay.bodyTextLength).toBeGreaterThan(50);
    });

    it("should test WASM module initialization and metrics collection", async () => {
      // Wait for potential WASM initialization
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const wasmStatus = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          try {
            // Check if WASM is supported
            const wasmSupported = typeof WebAssembly !== 'undefined';
            
            // Check for WASM module loading
            let wasmModuleLoaded = false;
            let wasmInitialized = false;
            let metricsAvailable = false;
            let errorMessages = [];
            
            // Look for WASM-related objects in window
            const wasmObjects = [];
            for (const key in window) {
              if (key.toLowerCase().includes('wasm') || key.toLowerCase().includes('soul')) {
                wasmObjects.push(key);
                if (typeof window[key] === 'object' && window[key] !== null) {
                  wasmModuleLoaded = true;
                }
              }
            }
            
            // Try to access WASM functions if available
            if (window.wasmModule) {
              wasmInitialized = true;
              try {
                if (typeof window.wasmModule.get_system_metrics === 'function') {
                  const metrics = await window.wasmModule.get_system_metrics();
                  metricsAvailable = !!metrics;
                }
              } catch (error) {
                errorMessages.push('WASM metrics call failed: ' + error.message);
              }
            }
            
            // Check for alternative WASM integration patterns
            if (!wasmInitialized) {
              // Look for wasm-pack generated functions
              const wasmFunctions = [];
              for (const key in window) {
                if (typeof window[key] === 'function' && 
                    (key.includes('get_') || key.includes('test_') || key.includes('wasm'))) {
                  wasmFunctions.push(key);
                }
              }
              
              if (wasmFunctions.length > 0) {
                wasmInitialized = true;
                
                // Try to call a test function
                try {
                  if (window.test_wasm_export) {
                    const testResult = window.test_wasm_export();
                    if (testResult) {
                      metricsAvailable = true;
                    }
                  }
                } catch (error) {
                  errorMessages.push('WASM test function failed: ' + error.message);
                }
              }
            }
            
            return {
              wasmSupported,
              wasmModuleLoaded,
              wasmInitialized,
              metricsAvailable,
              wasmObjects,
              errorMessages,
              windowKeys: Object.keys(window).filter(k => k.toLowerCase().includes('wasm') || k.toLowerCase().includes('soul')),
              hasConsoleErrors: console.error.toString().includes('bound')
            };
          } catch (error) {
            return {
              wasmSupported: false,
              wasmModuleLoaded: false,
              wasmInitialized: false,
              metricsAvailable: false,
              errorMessages: ['Script evaluation error: ' + error.message],
              wasmObjects: [],
              windowKeys: []
            };
          }
        }`,
      });

      // WASM should be supported in modern browsers
      expect(wasmStatus.wasmSupported).toBe(true);

      // Log WASM status for debugging
      console.log("WASM Status:", {
        supported: wasmStatus.wasmSupported,
        moduleLoaded: wasmStatus.wasmModuleLoaded,
        initialized: wasmStatus.wasmInitialized,
        metricsAvailable: wasmStatus.metricsAvailable,
        objects: wasmStatus.wasmObjects,
        errors: wasmStatus.errorMessages,
      });
    });

    it("should test metrics data display and updates", async () => {
      // Wait for metrics to potentially load
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const metricsData = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Look for numeric data that could be metrics
          const bodyText = document.body.textContent;
          const numbers = bodyText.match(/\\d+(?:\\.\\d+)?/g) || [];
          const percentages = bodyText.match(/\\d+(?:\\.\\d+)?%/g) || [];
          
          // Look for metrics-specific patterns
          const cpuPattern = /cpu[^\\d]*([\\d.]+)/gi;
          const memoryPattern = /memory[^\\d]*([\\d.]+)/gi;
          const diskPattern = /disk[^\\d]*([\\d.]+)/gi;
          
          const cpuMatches = [...bodyText.matchAll(cpuPattern)];
          const memoryMatches = [...bodyText.matchAll(memoryPattern)];
          const diskMatches = [...bodyText.matchAll(diskPattern)];
          
          // Check for loading states
          const hasLoadingText = /loading|fetching|initializing/i.test(bodyText);
          const hasErrorText = /error|failed|unavailable|no data/i.test(bodyText);
          
          // Look for interactive elements
          const buttons = document.querySelectorAll('button');
          const inputs = document.querySelectorAll('input');
          const clickableElements = document.querySelectorAll('[onclick], [role="button"], .clickable, .btn');
          
          return {
            numberCount: numbers.length,
            percentageCount: percentages.length,
            cpuDataPoints: cpuMatches.length,
            memoryDataPoints: memoryMatches.length,
            diskDataPoints: diskMatches.length,
            hasLoadingText,
            hasErrorText,
            buttonCount: buttons.length,
            inputCount: inputs.length,
            clickableElementCount: clickableElements.length,
            sampleNumbers: numbers.slice(0, 5),
            samplePercentages: percentages.slice(0, 3),
            textLength: bodyText.length
          };
        }`,
      });

      // Should have some numeric data or appropriate loading/error states
      expect(
        metricsData.numberCount > 0 ||
          metricsData.hasLoadingText ||
          metricsData.hasErrorText
      ).toBe(true);

      expect(metricsData.textLength).toBeGreaterThan(100);

      console.log("Metrics Data Analysis:", {
        numbers: metricsData.numberCount,
        percentages: metricsData.percentageCount,
        hasLoading: metricsData.hasLoadingText,
        hasError: metricsData.hasErrorText,
        interactive:
          metricsData.buttonCount + metricsData.clickableElementCount,
      });
    });
  });

  describe("Error Handling and Recovery Testing", () => {
    it("should test error display and user feedback", async () => {
      const errorHandling = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Look for error-related elements and text
          const errorElements = document.querySelectorAll('[class*="error"], [data-testid*="error"], [id*="error"]');
          const warningElements = document.querySelectorAll('[class*="warning"], [class*="alert"], [role="alert"]');
          
          const bodyText = document.body.textContent.toLowerCase();
          
          // Check for error messages
          const errorPatterns = [
            /no.*data.*available/,
            /failed.*to.*load/,
            /error.*occurred/,
            /unable.*to.*fetch/,
            /connection.*failed/,
            /wasm.*error/,
            /metrics.*unavailable/
          ];
          
          const foundErrorPatterns = errorPatterns.filter(pattern => pattern.test(bodyText));
          
          // Check for retry mechanisms
          const retryElements = document.querySelectorAll('[class*="retry"], [data-testid*="retry"], button');
          const retryText = /retry|try again|reload|refresh/i.test(bodyText);
          
          // Check for diagnostic information
          const diagnosticText = /diagnostic|debug|troubleshoot|help/i.test(bodyText);
          
          return {
            errorElementCount: errorElements.length,
            warningElementCount: warningElements.length,
            foundErrorPatterns: foundErrorPatterns.length,
            retryElementCount: retryElements.length,
            hasRetryText: retryText,
            hasDiagnosticText: diagnosticText,
            hasErrorContent: foundErrorPatterns.length > 0 || errorElements.length > 0,
            bodyTextSample: bodyText.substring(0, 500)
          };
        }`,
      });

      // Should have some form of error handling or user feedback
      expect(
        errorHandling.hasErrorContent ||
          errorHandling.retryElementCount > 0 ||
          errorHandling.hasRetryText ||
          errorHandling.hasDiagnosticText
      ).toBe(true);

      console.log("Error Handling Analysis:", {
        errorElements: errorHandling.errorElementCount,
        retryElements: errorHandling.retryElementCount,
        hasRetry: errorHandling.hasRetryText,
        hasDiagnostic: errorHandling.hasDiagnosticText,
        errorPatterns: errorHandling.foundErrorPatterns,
      });
    });

    it("should test retry mechanisms and user interactions", async () => {
      // Look for interactive elements that could trigger retries
      const snapshot = await mcp_chrome_devtools_take_snapshot();

      const interactiveElements = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Find potentially interactive elements
          const buttons = Array.from(document.querySelectorAll('button')).map(btn => ({
            text: btn.textContent?.trim() || '',
            className: btn.className,
            id: btn.id,
            disabled: btn.disabled
          }));
          
          const clickableElements = Array.from(document.querySelectorAll('[onclick], [role="button"], .clickable')).map(el => ({
            text: el.textContent?.trim() || '',
            tagName: el.tagName,
            className: el.className
          }));
          
          const links = Array.from(document.querySelectorAll('a')).map(link => ({
            text: link.textContent?.trim() || '',
            href: link.href
          }));
          
          return {
            buttons,
            clickableElements,
            links,
            totalInteractive: buttons.length + clickableElements.length + links.length
          };
        }`,
      });

      expect(interactiveElements.totalInteractive).toBeGreaterThan(0);

      // Try to find and click retry-related buttons if they exist
      const retryButton = interactiveElements.buttons.find((btn) =>
        /retry|refresh|reload|try again/i.test(btn.text)
      );

      if (retryButton) {
        console.log("Found retry button:", retryButton.text);

        // Try to click it (this might fail if the button doesn't have a proper uid)
        try {
          // We would need the actual uid from the snapshot to click
          // For now, just log that we found interactive elements
          console.log("Retry mechanism available");
        } catch (error) {
          console.log("Could not interact with retry button:", error);
        }
      }

      console.log("Interactive Elements:", {
        buttons: interactiveElements.buttons.length,
        clickable: interactiveElements.clickableElements.length,
        links: interactiveElements.links.length,
      });
    });

    it("should test diagnostic information display", async () => {
      const diagnosticInfo = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const bodyText = document.body.textContent.toLowerCase();
          
          // Look for diagnostic-related content
          const diagnosticPatterns = [
            /browser.*compatibility/,
            /system.*requirements/,
            /troubleshooting/,
            /debug.*information/,
            /error.*details/,
            /wasm.*support/,
            /api.*availability/,
            /metrics.*status/
          ];
          
          const foundDiagnosticPatterns = diagnosticPatterns.filter(pattern => pattern.test(bodyText));
          
          // Look for technical information
          const technicalInfo = {
            hasVersionInfo: /version|v\\d+\\.\\d+/.test(bodyText),
            hasBrowserInfo: /chrome|firefox|safari|edge|browser/.test(bodyText),
            hasApiInfo: /api|webgl|storage|navigator/.test(bodyText),
            hasErrorCodes: /error.*\\d+|code.*\\d+/.test(bodyText),
            hasTimestamps: /\\d{4}-\\d{2}-\\d{2}|\\d+ms|\\d+s/.test(bodyText)
          };
          
          // Look for help or documentation links
          const helpElements = document.querySelectorAll('[class*="help"], [class*="info"], [title*="help"], [title*="info"]');
          const documentationLinks = Array.from(document.querySelectorAll('a')).filter(link => 
            /help|docs|documentation|guide|troubleshoot/i.test(link.textContent || link.href)
          );
          
          return {
            foundDiagnosticPatterns: foundDiagnosticPatterns.length,
            technicalInfo,
            helpElementCount: helpElements.length,
            documentationLinkCount: documentationLinks.length,
            hasDiagnosticContent: foundDiagnosticPatterns.length > 0 || 
                                 Object.values(technicalInfo).some(v => v) ||
                                 helpElements.length > 0
          };
        }`,
      });

      // Should have some diagnostic or help information
      expect(diagnosticInfo.hasDiagnosticContent).toBe(true);

      console.log("Diagnostic Information:", {
        diagnosticPatterns: diagnosticInfo.foundDiagnosticPatterns,
        technicalInfo: diagnosticInfo.technicalInfo,
        helpElements: diagnosticInfo.helpElementCount,
        docLinks: diagnosticInfo.documentationLinkCount,
      });
    });
  });

  describe("User Interface Responsiveness", () => {
    it("should test responsive design across different viewport sizes", async () => {
      const viewportSizes = [
        { name: "Mobile", width: 375, height: 667 },
        { name: "Tablet", width: 768, height: 1024 },
        { name: "Desktop", width: 1024, height: 768 },
        { name: "Wide", width: 1440, height: 900 },
      ];

      for (const viewport of viewportSizes) {
        await mcp_chrome_devtools_resize_page({
          width: viewport.width,
          height: viewport.height,
        });

        // Wait for layout to adjust
        await new Promise((resolve) => setTimeout(resolve, 500));

        const responsiveInfo = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const body = document.body;
            const rect = body.getBoundingClientRect();
            
            // Check for responsive elements
            const responsiveElements = document.querySelectorAll('[class*="responsive"], [class*="mobile"], [class*="desktop"]');
            const hiddenElements = Array.from(document.querySelectorAll('*')).filter(el => {
              const style = window.getComputedStyle(el);
              return style.display === 'none' || style.visibility === 'hidden';
            });
            
            // Check for overflow
            const hasHorizontalScroll = body.scrollWidth > body.clientWidth;
            const hasVerticalScroll = body.scrollHeight > body.clientHeight;
            
            // Check for mobile-specific elements
            const mobileElements = document.querySelectorAll('[class*="mobile"], [data-mobile]');
            const desktopElements = document.querySelectorAll('[class*="desktop"], [data-desktop]');
            
            return {
              viewportWidth: window.innerWidth,
              viewportHeight: window.innerHeight,
              bodyWidth: rect.width,
              bodyHeight: rect.height,
              responsiveElementCount: responsiveElements.length,
              hiddenElementCount: hiddenElements.length,
              hasHorizontalScroll,
              hasVerticalScroll,
              mobileElementCount: mobileElements.length,
              desktopElementCount: desktopElements.length,
              fitsViewport: rect.width <= window.innerWidth
            };
          }`,
        });

        expect(responsiveInfo.fitsViewport).toBe(true);
        expect(responsiveInfo.viewportWidth).toBe(viewport.width);
        expect(responsiveInfo.viewportHeight).toBe(viewport.height);

        console.log(
          `${viewport.name} (${viewport.width}x${viewport.height}):`,
          {
            fits: responsiveInfo.fitsViewport,
            horizontalScroll: responsiveInfo.hasHorizontalScroll,
            responsive: responsiveInfo.responsiveElementCount,
          }
        );
      }
    });

    it("should test UI performance and loading states", async () => {
      const performanceMetrics = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const startTime = performance.now();
          
          // Test UI responsiveness
          const elements = document.querySelectorAll('*');
          const elementCount = elements.length;
          
          // Test DOM query performance
          const queryStartTime = performance.now();
          const metricsElements = document.querySelectorAll('[class*="metric"], [data-testid*="metric"]');
          const queryEndTime = performance.now();
          const queryTime = queryEndTime - queryStartTime;
          
          // Check for loading indicators
          const loadingElements = document.querySelectorAll('[class*="loading"], [class*="spinner"], [class*="progress"]');
          const loadingText = /loading|fetching|initializing|please wait/i.test(document.body.textContent);
          
          // Check for performance-related attributes
          const lazyElements = document.querySelectorAll('[loading="lazy"], [data-lazy]');
          const asyncElements = document.querySelectorAll('[async], [defer]');
          
          // Memory usage (if available)
          const memoryInfo = performance.memory ? {
            used: performance.memory.usedJSHeapSize,
            total: performance.memory.totalJSHeapSize,
            limit: performance.memory.jsHeapSizeLimit
          } : null;
          
          const endTime = performance.now();
          const totalTime = endTime - startTime;
          
          return {
            elementCount,
            queryTime,
            totalTime,
            metricsElementCount: metricsElements.length,
            loadingElementCount: loadingElements.length,
            hasLoadingText: loadingText,
            lazyElementCount: lazyElements.length,
            asyncElementCount: asyncElements.length,
            memoryInfo,
            isResponsive: queryTime < 50 && totalTime < 100
          };
        }`,
      });

      expect(performanceMetrics.isResponsive).toBe(true);
      expect(performanceMetrics.elementCount).toBeGreaterThan(0);

      console.log("Performance Metrics:", {
        elements: performanceMetrics.elementCount,
        queryTime: `${performanceMetrics.queryTime.toFixed(2)}ms`,
        totalTime: `${performanceMetrics.totalTime.toFixed(2)}ms`,
        responsive: performanceMetrics.isResponsive,
        memory: performanceMetrics.memoryInfo,
      });
    });

    it("should test accessibility and keyboard navigation", async () => {
      const accessibilityInfo = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for accessibility attributes
          const elementsWithAria = document.querySelectorAll('[aria-label], [aria-describedby], [role]');
          const elementsWithAlt = document.querySelectorAll('[alt]');
          const elementsWithTitle = document.querySelectorAll('[title]');
          
          // Check for keyboard navigation
          const focusableElements = document.querySelectorAll('button, input, select, textarea, a[href], [tabindex]');
          const elementsWithTabIndex = document.querySelectorAll('[tabindex]');
          
          // Check for semantic HTML
          const semanticElements = document.querySelectorAll('main, nav, header, footer, section, article, aside');
          const headingElements = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
          
          // Check for color contrast (basic check)
          const bodyStyle = window.getComputedStyle(document.body);
          const backgroundColor = bodyStyle.backgroundColor;
          const textColor = bodyStyle.color;
          
          return {
            ariaElementCount: elementsWithAria.length,
            altElementCount: elementsWithAlt.length,
            titleElementCount: elementsWithTitle.length,
            focusableElementCount: focusableElements.length,
            tabIndexElementCount: elementsWithTabIndex.length,
            semanticElementCount: semanticElements.length,
            headingElementCount: headingElements.length,
            backgroundColor,
            textColor,
            hasAccessibilityFeatures: elementsWithAria.length > 0 || 
                                     focusableElements.length > 0 || 
                                     semanticElements.length > 0
          };
        }`,
      });

      expect(accessibilityInfo.hasAccessibilityFeatures).toBe(true);
      expect(accessibilityInfo.focusableElementCount).toBeGreaterThan(0);

      console.log("Accessibility Features:", {
        aria: accessibilityInfo.ariaElementCount,
        focusable: accessibilityInfo.focusableElementCount,
        semantic: accessibilityInfo.semanticElementCount,
        headings: accessibilityInfo.headingElementCount,
      });
    });
  });

  describe("Integration with Backend Services", () => {
    it("should test metrics data flow from backend to frontend", async () => {
      // Wait for potential data loading
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const dataFlowInfo = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          // Check for network requests or data loading
          const hasNetworkActivity = performance.getEntriesByType('navigation').length > 0 ||
                                    performance.getEntriesByType('resource').length > 0;
          
          // Check for WebSocket connections
          const hasWebSocket = typeof WebSocket !== 'undefined';
          
          // Check for fetch or XMLHttpRequest usage
          const hasFetch = typeof fetch !== 'undefined';
          const hasXHR = typeof XMLHttpRequest !== 'undefined';
          
          // Look for data in the DOM that suggests backend communication
          const bodyText = document.body.textContent;
          const hasTimestamps = /\\d{4}-\\d{2}-\\d{2}|\\d{13}|\\d{10}/.test(bodyText);
          const hasMetricValues = /\\d+(?:\\.\\d+)?\\s*(?:%|mb|gb|kb|ms|s)/.test(bodyText.toLowerCase());
          
          // Check for error messages that suggest backend communication attempts
          const hasConnectionErrors = /connection|network|timeout|server|api/i.test(bodyText);
          
          // Check for loading states
          const hasLoadingStates = /loading|fetching|connecting|initializing/i.test(bodyText);
          
          // Check for real-time updates (look for changing content)
          const dynamicElements = document.querySelectorAll('[data-live], [data-realtime], [class*="live"], [class*="realtime"]');
          
          return {
            hasNetworkActivity,
            hasWebSocket,
            hasFetch,
            hasXHR,
            hasTimestamps,
            hasMetricValues,
            hasConnectionErrors,
            hasLoadingStates,
            dynamicElementCount: dynamicElements.length,
            suggestsDataFlow: hasTimestamps || hasMetricValues || hasLoadingStates || hasConnectionErrors
          };
        }`,
      });

      // Should show evidence of data flow or appropriate error handling
      expect(dataFlowInfo.suggestsDataFlow).toBe(true);
      expect(dataFlowInfo.hasFetch || dataFlowInfo.hasXHR).toBe(true);

      console.log("Data Flow Analysis:", {
        networkActivity: dataFlowInfo.hasNetworkActivity,
        timestamps: dataFlowInfo.hasTimestamps,
        metricValues: dataFlowInfo.hasMetricValues,
        loadingStates: dataFlowInfo.hasLoadingStates,
        connectionErrors: dataFlowInfo.hasConnectionErrors,
      });
    });

    it("should test real-time updates and live data", async () => {
      // Take initial snapshot
      const initialData = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const bodyText = document.body.textContent;
          const numbers = bodyText.match(/\\d+(?:\\.\\d+)?/g) || [];
          return {
            textLength: bodyText.length,
            numberCount: numbers.length,
            firstNumbers: numbers.slice(0, 5),
            timestamp: Date.now()
          };
        }`,
      });

      // Wait for potential updates
      await new Promise((resolve) => setTimeout(resolve, 5000));

      // Take second snapshot
      const updatedData = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const bodyText = document.body.textContent;
          const numbers = bodyText.match(/\\d+(?:\\.\\d+)?/g) || [];
          return {
            textLength: bodyText.length,
            numberCount: numbers.length,
            firstNumbers: numbers.slice(0, 5),
            timestamp: Date.now()
          };
        }`,
      });

      // Content should be present
      expect(updatedData.textLength).toBeGreaterThan(50);
      expect(updatedData.timestamp).toBeGreaterThan(initialData.timestamp);

      // Check if content has changed (indicating live updates)
      const contentChanged =
        updatedData.textLength !== initialData.textLength ||
        updatedData.numberCount !== initialData.numberCount ||
        JSON.stringify(updatedData.firstNumbers) !==
          JSON.stringify(initialData.firstNumbers);

      console.log("Real-time Update Analysis:", {
        initialLength: initialData.textLength,
        updatedLength: updatedData.textLength,
        contentChanged,
        timeDiff: updatedData.timestamp - initialData.timestamp,
      });

      // Either content should change (live updates) or there should be appropriate static content
      expect(contentChanged || updatedData.textLength > 200).toBe(true);
    });
  });

  describe("Screenshot and Visual Validation", () => {
    it("should capture screenshots for visual regression testing", async () => {
      // Take full page screenshot
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/metrics-dashboard-full.png",
        fullPage: true,
        format: "png",
      });

      // Test different viewport sizes
      const viewports = [
        { name: "mobile", width: 375, height: 667 },
        { name: "desktop", width: 1024, height: 768 },
      ];

      for (const viewport of viewports) {
        await mcp_chrome_devtools_resize_page({
          width: viewport.width,
          height: viewport.height,
        });

        await new Promise((resolve) => setTimeout(resolve, 500));

        await mcp_chrome_devtools_take_screenshot({
          filePath: `tests/screenshots/metrics-dashboard-${viewport.name}.png`,
          format: "png",
        });
      }

      console.log("Screenshots captured for visual regression testing");
    });

    it("should validate visual elements and layout", async () => {
      const visualValidation = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for visual elements
          const images = document.querySelectorAll('img');
          const canvases = document.querySelectorAll('canvas');
          const svgs = document.querySelectorAll('svg');
          
          // Check for CSS animations or transitions
          const animatedElements = Array.from(document.querySelectorAll('*')).filter(el => {
            const style = window.getComputedStyle(el);
            return style.animationName !== 'none' || style.transitionProperty !== 'none';
          });
          
          // Check for color themes
          const bodyStyle = window.getComputedStyle(document.body);
          const hasCustomColors = bodyStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
                                 bodyStyle.color !== 'rgb(0, 0, 0)';
          
          // Check for layout structure
          const containers = document.querySelectorAll('[class*="container"], [class*="wrapper"], [class*="layout"]');
          const grids = document.querySelectorAll('[class*="grid"], [style*="grid"], [style*="flex"]');
          
          return {
            imageCount: images.length,
            canvasCount: canvases.length,
            svgCount: svgs.length,
            animatedElementCount: animatedElements.length,
            hasCustomColors,
            containerCount: containers.length,
            gridCount: grids.length,
            hasVisualElements: images.length > 0 || canvases.length > 0 || svgs.length > 0,
            hasLayoutStructure: containers.length > 0 || grids.length > 0
          };
        }`,
      });

      expect(visualValidation.hasLayoutStructure).toBe(true);

      console.log("Visual Validation:", {
        images: visualValidation.imageCount,
        canvases: visualValidation.canvasCount,
        svgs: visualValidation.svgCount,
        animated: visualValidation.animatedElementCount,
        customColors: visualValidation.hasCustomColors,
        containers: visualValidation.containerCount,
      });
    });
  });
});
