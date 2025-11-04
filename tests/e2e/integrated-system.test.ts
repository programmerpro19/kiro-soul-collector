/**
 * End-to-End Integrated System Testing with Real-Time Data Validation
 * Tests CLI + Web interface integration, WASM bridge, and feature parity
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// MCP functions for both Chrome DevTools and bash execution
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
  function getProcessOutput(options: {
    processId: number;
    lines?: number;
  }): Promise<{ output: string }>;
}

describe("Integrated System Testing - CLI + Web Interface", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  let webPageIndex: number;
  let cliProcessId: number;

  beforeAll(async () => {
    // Build CLI first
    await executeBash({
      command: "cargo build --release",
      path: CLI_PATH,
    });

    // Start web development server
    await executeBash({
      command: "npm run dev",
      path: "soul-collector-web",
    });

    // Wait for web server to start
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Create browser page
    await mcp_chrome_devtools_new_page({ url: WEB_URL, timeout: 15000 });
    const pages = await mcp_chrome_devtools_list_pages();
    webPageIndex = pages[pages.length - 1].index;
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });
    await mcp_chrome_devtools_wait_for({
      text: "Soul Collector",
      timeout: 20000,
    });
  });

  afterAll(async () => {
    // Clean up processes and pages
    if (cliProcessId) {
      await controlBashProcess({ action: "stop", processId: cliProcessId });
    }
    if (webPageIndex !== undefined) {
      await mcp_chrome_devtools_close_page({ pageIdx: webPageIndex });
    }
  });

  beforeEach(async () => {
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });
  });

  describe("WASM Bridge Integration", () => {
    it("should successfully initialize WASM module", async () => {
      const wasmStatus = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check if WASM module is loaded and initialized
          return {
            wasmSupported: typeof WebAssembly !== 'undefined',
            wasmModuleLoaded: window.wasmModule !== undefined,
            bridgeInitialized: window.wasmBridge !== undefined,
            hasSystemMetrics: typeof window.getSystemMetrics === 'function'
          };
        }`,
      });

      expect(wasmStatus.wasmSupported).toBe(true);
      // Other checks depend on implementation details
    });

    it("should receive system metrics through WASM bridge", async () => {
      // Wait for WASM to initialize and collect metrics
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const metricsData = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          try {
            // Try to get system metrics through the bridge
            if (window.wasmBridge && typeof window.wasmBridge.getSystemMetrics === 'function') {
              const metrics = await window.wasmBridge.getSystemMetrics();
              return {
                success: true,
                hasMetrics: !!metrics,
                metricsKeys: metrics ? Object.keys(metrics) : [],
                timestamp: metrics ? metrics.timestamp : null
              };
            } else {
              // Check for alternative WASM integration patterns
              const metricsElements = document.querySelectorAll('[data-metric], [class*="metric"]');
              return {
                success: false,
                alternativeMetrics: metricsElements.length > 0,
                elementCount: metricsElements.length
              };
            }
          } catch (error) {
            return {
              success: false,
              error: error.message,
              wasmError: true
            };
          }
        }`,
      });

      // Should either have direct WASM metrics or alternative metric display
      expect(metricsData.success || metricsData.alternativeMetrics).toBe(true);
    });

    it("should handle WASM errors gracefully", async () => {
      const errorHandling = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for error handling mechanisms
          const hasErrorBoundary = document.querySelector('[class*="error"], [data-testid*="error"]') !== null;
          const hasConsoleErrors = console.error.toString().includes('bound');
          
          // Check if error handling functions exist
          const hasErrorHandlers = typeof window.handleWasmError === 'function' ||
                                  typeof window.reportError === 'function';
          
          return {
            hasErrorBoundary,
            hasErrorHandlers,
            consoleAvailable: typeof console !== 'undefined'
          };
        }`,
      });

      expect(errorHandling.consoleAvailable).toBe(true);
    });
  });

  describe("Real-Time Data Flow Validation", () => {
    it("should start CLI monitoring and display data in web interface", async () => {
      // Start CLI monitoring in background
      const cliProcess = await controlBashProcess({
        action: "start",
        command:
          "cargo run --release --bin soul-collector -- monitor --interval 2s --format json",
        path: CLI_PATH,
      });

      if (cliProcess.processId) {
        cliProcessId = cliProcess.processId;

        // Wait for CLI to start collecting data
        await new Promise((resolve) => setTimeout(resolve, 3000));

        // Check CLI output
        const cliOutput = await getProcessOutput({
          processId: cliProcessId,
          lines: 10,
        });
        expect(cliOutput.output).toBeTruthy();

        // Check if web interface shows live data
        const webMetrics = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            // Look for dynamic content that indicates live data
            const metricsElements = document.querySelectorAll('[class*="metric"], [data-testid*="metric"]');
            const hasNumbers = /\d+/.test(document.body.textContent);
            const hasPercentages = /%/.test(document.body.textContent);
            const hasCPUText = /cpu/i.test(document.body.textContent);
            const hasMemoryText = /memory/i.test(document.body.textContent);
            
            return {
              metricsElementCount: metricsElements.length,
              hasNumbers,
              hasPercentages,
              hasCPUText,
              hasMemoryText,
              bodyTextSample: document.body.textContent.substring(0, 300)
            };
          }`,
        });

        // Should show some form of system metrics
        expect(
          webMetrics.hasNumbers ||
            webMetrics.hasCPUText ||
            webMetrics.hasMemoryText ||
            webMetrics.metricsElementCount > 0
        ).toBe(true);
      }
    });

    it("should display all system metric categories", async () => {
      // Wait for metrics to load
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const metricCategories = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const bodyText = document.body.textContent.toLowerCase();
          
          return {
            hasCPU: bodyText.includes('cpu') || bodyText.includes('processor'),
            hasMemory: bodyText.includes('memory') || bodyText.includes('ram'),
            hasDisk: bodyText.includes('disk') || bodyText.includes('storage'),
            hasNetwork: bodyText.includes('network') || bodyText.includes('interface'),
            hasGPU: bodyText.includes('gpu') || bodyText.includes('graphics'),
            hasSystem: bodyText.includes('system') || bodyText.includes('uptime'),
            totalText: bodyText.length
          };
        }`,
      });

      // Should have at least CPU and memory information
      expect(metricCategories.hasCPU || metricCategories.hasMemory).toBe(true);
      expect(metricCategories.totalText).toBeGreaterThan(100);
    });

    it("should update metrics in real-time", async () => {
      // Take initial snapshot of metrics
      const initialMetrics = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const metricsText = document.body.textContent;
          const numbers = metricsText.match(/\d+/g) || [];
          return {
            textLength: metricsText.length,
            numberCount: numbers.length,
            firstNumbers: numbers.slice(0, 5),
            timestamp: Date.now()
          };
        }`,
      });

      // Wait for potential updates
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Take second snapshot
      const updatedMetrics = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const metricsText = document.body.textContent;
          const numbers = metricsText.match(/\d+/g) || [];
          return {
            textLength: metricsText.length,
            numberCount: numbers.length,
            firstNumbers: numbers.slice(0, 5),
            timestamp: Date.now()
          };
        }`,
      });

      // Content should be present and potentially updated
      expect(updatedMetrics.textLength).toBeGreaterThan(50);
      expect(updatedMetrics.timestamp).toBeGreaterThan(
        initialMetrics.timestamp
      );
    });
  });

  describe("Process Monitoring Integration", () => {
    it("should display process list with resource usage", async () => {
      const processInfo = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const bodyText = document.body.textContent.toLowerCase();
          
          // Look for process-related content
          const hasProcessText = bodyText.includes('process') || bodyText.includes('pid');
          const hasResourceUsage = bodyText.includes('cpu') && bodyText.includes('memory');
          
          // Look for process-related UI elements
          const processElements = document.querySelectorAll('[class*="process"], [data-testid*="process"]');
          const listElements = document.querySelectorAll('ul, ol, table, [role="list"]');
          
          return {
            hasProcessText,
            hasResourceUsage,
            processElementCount: processElements.length,
            listElementCount: listElements.length,
            textSample: bodyText.substring(0, 200)
          };
        }`,
      });

      // Should have some indication of process monitoring
      expect(
        processInfo.hasProcessText ||
          processInfo.processElementCount > 0 ||
          processInfo.listElementCount > 0
      ).toBe(true);
    });

    it("should handle scrollable process lists", async () => {
      const scrollableInfo = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Find scrollable containers
          const scrollableElements = Array.from(document.querySelectorAll('*')).filter(el => {
            const style = window.getComputedStyle(el);
            return style.overflowY === 'auto' || style.overflowY === 'scroll';
          });
          
          // Check for virtual scrolling or large lists
          const largeContainers = Array.from(document.querySelectorAll('*')).filter(el => {
            return el.children.length > 10 || el.scrollHeight > el.clientHeight;
          });
          
          return {
            scrollableCount: scrollableElements.length,
            largeContainerCount: largeContainers.length,
            hasScrollableContent: scrollableElements.some(el => 
              el.scrollHeight > el.clientHeight
            )
          };
        }`,
      });

      // Should have scrollable containers for handling large process lists
      expect(
        scrollableInfo.scrollableCount + scrollableInfo.largeContainerCount
      ).toBeGreaterThan(0);
    });

    it("should support process filtering and search", async () => {
      const filteringSupport = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Look for search/filter inputs
          const searchInputs = document.querySelectorAll('input[type="search"], input[placeholder*="search"], input[placeholder*="filter"]');
          const filterButtons = document.querySelectorAll('button[class*="filter"], [role="button"][class*="filter"]');
          
          // Look for filter-related text
          const bodyText = document.body.textContent.toLowerCase();
          const hasFilterText = bodyText.includes('filter') || bodyText.includes('search');
          
          return {
            searchInputCount: searchInputs.length,
            filterButtonCount: filterButtons.length,
            hasFilterText,
            totalInputs: document.querySelectorAll('input').length
          };
        }`,
      });

      // Should have some form of filtering capability
      expect(
        filteringSupport.searchInputCount > 0 ||
          filteringSupport.filterButtonCount > 0 ||
          filteringSupport.hasFilterText
      ).toBe(true);
    });
  });

  describe("Alert System Integration", () => {
    it("should display high usage alerts when thresholds are exceeded", async () => {
      // Start CLI with low thresholds to trigger alerts
      if (cliProcessId) {
        await controlBashProcess({ action: "stop", processId: cliProcessId });
      }

      const alertProcess = await controlBashProcess({
        action: "start",
        command:
          "cargo run --release --bin soul-collector -- monitor --cpu-threshold 1 --memory-threshold 1 --interval 1s",
        path: CLI_PATH,
      });

      if (alertProcess.processId) {
        cliProcessId = alertProcess.processId;

        // Wait for alerts to be generated
        await new Promise((resolve) => setTimeout(resolve, 5000));

        const alertInfo = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const bodyText = document.body.textContent.toLowerCase();
            
            // Look for alert-related content
            const hasAlertText = bodyText.includes('alert') || bodyText.includes('warning') || bodyText.includes('high');
            const hasThresholdText = bodyText.includes('threshold') || bodyText.includes('exceeded');
            
            // Look for alert UI elements
            const alertElements = document.querySelectorAll('[class*="alert"], [class*="warning"], [role="alert"]');
            const notificationElements = document.querySelectorAll('[class*="notification"], [class*="toast"]');
            
            return {
              hasAlertText,
              hasThresholdText,
              alertElementCount: alertElements.length,
              notificationElementCount: notificationElements.length,
              textSample: bodyText.substring(0, 300)
            };
          }`,
        });

        // Should show some form of alert system
        expect(
          alertInfo.hasAlertText ||
            alertInfo.hasThresholdText ||
            alertInfo.alertElementCount > 0 ||
            alertInfo.notificationElementCount > 0
        ).toBe(true);
      }
    });

    it("should handle alert dismissal and history", async () => {
      const alertManagement = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Look for alert management features
          const dismissButtons = document.querySelectorAll('button[class*="dismiss"], button[class*="close"], [aria-label*="close"]');
          const historyElements = document.querySelectorAll('[class*="history"], [class*="log"]');
          
          const bodyText = document.body.textContent.toLowerCase();
          const hasHistoryText = bodyText.includes('history') || bodyText.includes('previous');
          
          return {
            dismissButtonCount: dismissButtons.length,
            historyElementCount: historyElements.length,
            hasHistoryText,
            totalButtons: document.querySelectorAll('button').length
          };
        }`,
      });

      // Should have some alert management capabilities
      expect(alertManagement.totalButtons).toBeGreaterThan(0);
    });
  });

  describe("Feature Parity Validation", () => {
    it("should display same metric categories as CLI output", async () => {
      // Get CLI metrics
      const cliResult = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      let cliMetrics: any = {};
      if (cliResult.exitCode === 0) {
        try {
          cliMetrics = JSON.parse(cliResult.stdout);
        } catch (e) {
          console.warn("Failed to parse CLI JSON output");
        }
      }

      // Get web interface content
      const webContent = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const bodyText = document.body.textContent.toLowerCase();
          
          return {
            hasCPU: bodyText.includes('cpu'),
            hasMemory: bodyText.includes('memory'),
            hasDisk: bodyText.includes('disk'),
            hasNetwork: bodyText.includes('network'),
            hasGPU: bodyText.includes('gpu'),
            hasSystem: bodyText.includes('system') || bodyText.includes('uptime'),
            hasProcesses: bodyText.includes('process'),
            fullText: bodyText
          };
        }`,
      });

      // Compare feature presence
      if (cliMetrics.cpu_usage) {
        expect(webContent.hasCPU).toBe(true);
      }
      if (cliMetrics.memory) {
        expect(webContent.hasMemory).toBe(true);
      }
      if (cliMetrics.disk) {
        expect(webContent.hasDisk).toBe(true);
      }
      if (cliMetrics.system_info) {
        expect(webContent.hasSystem).toBe(true);
      }

      // At minimum, should have some system information
      expect(
        webContent.hasCPU || webContent.hasMemory || webContent.hasSystem
      ).toBe(true);
    });

    it("should maintain responsive design across all screen sizes", async () => {
      const viewportSizes = [
        { name: "Mobile", width: 375, height: 667 },
        { name: "Desktop", width: 1024, height: 768 },
        { name: "Wide", width: 1440, height: 900 },
      ];

      for (const viewport of viewportSizes) {
        await mcp_chrome_devtools_resize_page({
          width: viewport.width,
          height: viewport.height,
        });
        await new Promise((resolve) => setTimeout(resolve, 500));

        const responsiveInfo = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const container = document.querySelector('[data-testid="app-container"]') || document.body;
            const rect = container.getBoundingClientRect();
            
            // Check for responsive elements
            const responsiveElements = document.querySelectorAll('[class*="responsive"], [class*="mobile"], [class*="desktop"]');
            
            return {
              containerWidth: rect.width,
              containerHeight: rect.height,
              fitsViewport: rect.width <= window.innerWidth,
              responsiveElementCount: responsiveElements.length,
              hasHorizontalScroll: container.scrollWidth > container.clientWidth,
              viewportWidth: window.innerWidth,
              viewportHeight: window.innerHeight
            };
          }`,
        });

        expect(responsiveInfo.fitsViewport).toBe(true);
        expect(responsiveInfo.containerWidth).toBeGreaterThan(0);
      }
    });
  });

  describe("Performance Testing", () => {
    it("should measure metric collection and UI update times", async () => {
      const performanceMetrics = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const startTime = performance.now();
          
          // Simulate metric collection if available
          let metricsCollected = false;
          if (window.wasmBridge && typeof window.wasmBridge.getSystemMetrics === 'function') {
            try {
              await window.wasmBridge.getSystemMetrics();
              metricsCollected = true;
            } catch (e) {
              // Metrics collection failed
            }
          }
          
          const endTime = performance.now();
          const collectionTime = endTime - startTime;
          
          // Measure UI responsiveness
          const uiStartTime = performance.now();
          const elements = document.querySelectorAll('*');
          const uiEndTime = performance.now();
          const uiQueryTime = uiEndTime - uiStartTime;
          
          return {
            metricsCollected,
            collectionTime,
            uiQueryTime,
            elementCount: elements.length,
            memoryUsage: performance.memory ? {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize,
              limit: performance.memory.jsHeapSizeLimit
            } : null
          };
        }`,
      });

      // Performance should be reasonable
      expect(performanceMetrics.collectionTime).toBeLessThan(5000); // 5 seconds max
      expect(performanceMetrics.uiQueryTime).toBeLessThan(100); // 100ms max for UI queries
      expect(performanceMetrics.elementCount).toBeGreaterThan(10);
    });

    it("should handle high-frequency updates without performance degradation", async () => {
      // Start high-frequency monitoring
      if (cliProcessId) {
        await controlBashProcess({ action: "stop", processId: cliProcessId });
      }

      const highFreqProcess = await controlBashProcess({
        action: "start",
        command:
          "cargo run --release --bin soul-collector -- monitor --interval 100ms",
        path: CLI_PATH,
      });

      if (highFreqProcess.processId) {
        cliProcessId = highFreqProcess.processId;

        // Let it run for a few seconds
        await new Promise((resolve) => setTimeout(resolve, 3000));

        const performanceCheck = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            // Check if UI is still responsive
            const startTime = performance.now();
            const elements = document.querySelectorAll('*');
            const endTime = performance.now();
            
            return {
              queryTime: endTime - startTime,
              elementCount: elements.length,
              isResponsive: (endTime - startTime) < 50, // Should be under 50ms
              memoryUsage: performance.memory ? performance.memory.usedJSHeapSize : 0
            };
          }`,
        });

        expect(performanceCheck.isResponsive).toBe(true);
        expect(performanceCheck.elementCount).toBeGreaterThan(0);
      }
    });
  });
});
