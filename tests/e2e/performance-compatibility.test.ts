/**
 * Performance and Compatibility Tests
 * Tests metrics collection performance impact, browser compatibility, and resource consumption
 * Requirements: 4.4, 5.5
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
  function mcp_chrome_devtools_emulate_cpu(options: {
    throttlingRate: number;
  }): Promise<void>;
  function mcp_chrome_devtools_emulate_network(options: {
    throttlingOption:
      | "No emulation"
      | "Offline"
      | "Slow 3G"
      | "Fast 3G"
      | "Slow 4G"
      | "Fast 4G";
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

describe("Performance and Compatibility Tests", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  const WEB_PATH = "../soul-collector-web";
  let webPageIndex: number;
  let webServerProcessId: number;

  beforeAll(async () => {
    console.log("Setting up performance and compatibility test environment...");

    // Build CLI and WASM
    console.log("Building CLI and WASM modules...");
    const cliBuildResult = await executeBash({
      command: "cargo build --release",
      path: CLI_PATH,
    });

    if (cliBuildResult.exitCode !== 0) {
      throw new Error(`CLI build failed: ${cliBuildResult.stderr}`);
    }

    const wasmBuildResult = await executeBash({
      command: "wasm-pack build --target web --out-dir pkg --release",
      path: CLI_PATH,
    });

    if (wasmBuildResult.exitCode !== 0) {
      throw new Error(`WASM build failed: ${wasmBuildResult.stderr}`);
    }

    // Start web development server
    console.log("Starting web server...");
    const webServerProcess = await controlBashProcess({
      action: "start",
      command: "npm run dev",
      path: WEB_PATH,
    });

    if (webServerProcess.processId) {
      webServerProcessId = webServerProcess.processId;
    }

    // Wait for web server to start
    await new Promise((resolve) => setTimeout(resolve, 8000));

    // Create browser page
    await mcp_chrome_devtools_new_page({ url: WEB_URL, timeout: 30000 });
    const pages = await mcp_chrome_devtools_list_pages();
    webPageIndex = pages[pages.length - 1].index;
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });
    await mcp_chrome_devtools_wait_for({
      text: "Soul Collector",
      timeout: 30000,
    });

    console.log(
      "Performance and compatibility test environment setup completed"
    );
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

  describe("CLI Performance Testing", () => {
    it("should measure CLI metrics collection performance", async () => {
      console.log("Testing CLI metrics collection performance...");

      const performanceResults = [];
      const iterations = 10;

      for (let i = 0; i < iterations; i++) {
        const startTime = Date.now();

        const result = await executeBash({
          command:
            "cargo run --release --bin soul-collector -- snapshot --format json",
          path: CLI_PATH,
        });

        const endTime = Date.now();
        const executionTime = endTime - startTime;

        expect(result.exitCode).toBe(0);

        performanceResults.push({
          iteration: i + 1,
          executionTime,
          success: result.exitCode === 0,
          outputSize: result.stdout.length,
        });
      }

      // Calculate performance statistics
      const executionTimes = performanceResults.map((r) => r.executionTime);
      const avgTime =
        executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length;
      const minTime = Math.min(...executionTimes);
      const maxTime = Math.max(...executionTimes);
      const successRate =
        performanceResults.filter((r) => r.success).length /
        performanceResults.length;

      // Performance expectations
      expect(avgTime).toBeLessThan(5000); // Average under 5 seconds
      expect(maxTime).toBeLessThan(10000); // Max under 10 seconds
      expect(successRate).toBe(1.0); // 100% success rate

      console.log("CLI Performance Results:", {
        iterations,
        avgTime: `${avgTime.toFixed(0)}ms`,
        minTime: `${minTime}ms`,
        maxTime: `${maxTime}ms`,
        successRate: `${(successRate * 100).toFixed(1)}%`,
      });
    });

    it("should test CLI memory usage and resource consumption", async () => {
      console.log("Testing CLI resource consumption...");

      // Start CLI monitoring process
      const monitoringProcess = await controlBashProcess({
        action: "start",
        command:
          "cargo run --release --bin soul-collector -- monitor --interval 1s --format json",
        path: CLI_PATH,
      });

      if (monitoringProcess.processId) {
        // Let it run for a few seconds
        await new Promise((resolve) => setTimeout(resolve, 5000));

        // Check resource usage
        const resourceUsage = await executeBash({
          command: `ps -o pid,rss,vsz,pcpu,pmem -p ${monitoringProcess.processId} || echo "PROCESS_NOT_FOUND"`,
        });

        if (!resourceUsage.stdout.includes("PROCESS_NOT_FOUND")) {
          const lines = resourceUsage.stdout.split("\n");
          const dataLine = lines.find(
            (line) => line.trim() && !line.includes("RSS")
          );

          if (dataLine) {
            const parts = dataLine.trim().split(/\s+/);
            const rssKB = parseInt(parts[1]); // RSS in KB
            const vszKB = parseInt(parts[2]); // VSZ in KB
            const cpuPercent = parseFloat(parts[3]);
            const memPercent = parseFloat(parts[4]);

            // Resource usage expectations
            expect(rssKB).toBeLessThan(200 * 1024); // Less than 200MB RSS
            expect(cpuPercent).toBeLessThan(50); // Less than 50% CPU
            expect(memPercent).toBeLessThan(10); // Less than 10% system memory

            console.log("CLI Resource Usage:", {
              rss: `${Math.round(rssKB / 1024)}MB`,
              vsz: `${Math.round(vszKB / 1024)}MB`,
              cpu: `${cpuPercent}%`,
              memory: `${memPercent}%`,
            });
          }
        }

        // Stop the monitoring process
        await controlBashProcess({
          action: "stop",
          processId: monitoringProcess.processId,
        });
      }
    });

    it("should test CLI performance under different system loads", async () => {
      console.log("Testing CLI performance under load...");

      // Create system load by running multiple processes
      const loadProcesses: number[] = [];

      try {
        // Start multiple CPU-intensive processes
        for (let i = 0; i < 3; i++) {
          const loadProcess = await controlBashProcess({
            action: "start",
            command: "yes > /dev/null",
          });

          if (loadProcess.processId) {
            loadProcesses.push(loadProcess.processId);
          }
        }

        // Wait for load to build up
        await new Promise((resolve) => setTimeout(resolve, 2000));

        // Test CLI performance under load
        const loadTestResults = [];

        for (let i = 0; i < 5; i++) {
          const startTime = Date.now();

          const result = await executeBash({
            command:
              "timeout 10s cargo run --release --bin soul-collector -- snapshot --format json",
            path: CLI_PATH,
          });

          const endTime = Date.now();
          const executionTime = endTime - startTime;

          loadTestResults.push({
            iteration: i + 1,
            executionTime,
            success:
              result.exitCode === 0 && !result.stdout.includes("timeout"),
            underLoad: true,
          });
        }

        // Performance should still be reasonable under load
        const avgTimeUnderLoad =
          loadTestResults.reduce((sum, r) => sum + r.executionTime, 0) /
          loadTestResults.length;
        const successRateUnderLoad =
          loadTestResults.filter((r) => r.success).length /
          loadTestResults.length;

        expect(avgTimeUnderLoad).toBeLessThan(15000); // Allow more time under load
        expect(successRateUnderLoad).toBeGreaterThan(0.8); // At least 80% success rate

        console.log("CLI Performance Under Load:", {
          avgTime: `${avgTimeUnderLoad.toFixed(0)}ms`,
          successRate: `${(successRateUnderLoad * 100).toFixed(1)}%`,
        });
      } finally {
        // Clean up load processes
        for (const processId of loadProcesses) {
          await controlBashProcess({ action: "stop", processId });
        }
      }
    });
  });

  describe("WASM Performance Testing", () => {
    it("should measure WASM compilation and loading performance", async () => {
      console.log("Testing WASM compilation performance...");

      // Test WASM compilation time
      const compilationResults = [];

      for (let i = 0; i < 3; i++) {
        const startTime = Date.now();

        const result = await executeBash({
          command: "wasm-pack build --target web --out-dir pkg --release",
          path: CLI_PATH,
        });

        const endTime = Date.now();
        const compilationTime = endTime - startTime;

        expect(result.exitCode).toBe(0);

        compilationResults.push({
          iteration: i + 1,
          compilationTime,
          success: result.exitCode === 0,
        });

        // Small delay between compilations
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      const avgCompilationTime =
        compilationResults.reduce((sum, r) => sum + r.compilationTime, 0) /
        compilationResults.length;

      // WASM compilation should complete in reasonable time
      expect(avgCompilationTime).toBeLessThan(60000); // Under 1 minute

      console.log("WASM Compilation Performance:", {
        avgTime: `${(avgCompilationTime / 1000).toFixed(1)}s`,
        iterations: compilationResults.length,
      });
    });

    it("should test WASM runtime performance in browser", async () => {
      console.log("Testing WASM runtime performance...");

      // Wait for WASM to load
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const wasmPerformance = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            initializationTime: 0,
            functionCallTimes: {},
            memoryUsage: null,
            performanceMetrics: {}
          };
          
          const startTime = performance.now();
          
          // Test WASM function performance if available
          const wasmFunctions = [
            'test_wasm_export',
            'get_system_metrics',
            'get_diagnostic_info',
            'check_system_capabilities'
          ];
          
          for (const funcName of wasmFunctions) {
            if (typeof window[funcName] === 'function') {
              const funcStartTime = performance.now();
              
              try {
                const result = await window[funcName]();
                const funcEndTime = performance.now();
                
                results.functionCallTimes[funcName] = {
                  duration: funcEndTime - funcStartTime,
                  success: true,
                  resultSize: JSON.stringify(result).length
                };
              } catch (error) {
                const funcEndTime = performance.now();
                
                results.functionCallTimes[funcName] = {
                  duration: funcEndTime - funcStartTime,
                  success: false,
                  error: error.message
                };
              }
            }
          }
          
          // Test memory usage
          if (performance.memory) {
            results.memoryUsage = {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize,
              limit: performance.memory.jsHeapSizeLimit
            };
          }
          
          // Test performance metrics
          const endTime = performance.now();
          results.initializationTime = endTime - startTime;
          
          // Test DOM performance
          const domStartTime = performance.now();
          const elements = document.querySelectorAll('*');
          const domEndTime = performance.now();
          
          results.performanceMetrics = {
            domQueryTime: domEndTime - domStartTime,
            elementCount: elements.length,
            totalTestTime: results.initializationTime
          };
          
          return results;
        }`,
      });

      // Performance expectations
      expect(wasmPerformance.initializationTime).toBeLessThan(5000); // Under 5 seconds
      expect(wasmPerformance.performanceMetrics.domQueryTime).toBeLessThan(100); // Under 100ms

      console.log("WASM Runtime Performance:", {
        initTime: `${wasmPerformance.initializationTime.toFixed(2)}ms`,
        domQueryTime: `${wasmPerformance.performanceMetrics.domQueryTime.toFixed(
          2
        )}ms`,
        functionCalls: Object.keys(wasmPerformance.functionCallTimes).length,
        memoryUsed: wasmPerformance.memoryUsage
          ? `${Math.round(wasmPerformance.memoryUsage.used / 1024 / 1024)}MB`
          : "N/A",
      });
    });

    it("should test WASM performance under CPU throttling", async () => {
      console.log("Testing WASM performance under CPU throttling...");

      // Test with different CPU throttling levels
      const throttlingLevels = [1, 4, 8]; // 1x (no throttling), 4x, 8x slowdown

      for (const throttling of throttlingLevels) {
        await mcp_chrome_devtools_emulate_cpu({ throttlingRate: throttling });

        // Wait for throttling to take effect
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const throttledPerformance = await mcp_chrome_devtools_evaluate_script({
          function: `async () => {
            const startTime = performance.now();
            
            // Test computational performance
            let result = 0;
            for (let i = 0; i < 100000; i++) {
              result += Math.sin(i) * Math.cos(i);
            }
            
            const computationTime = performance.now() - startTime;
            
            // Test WASM function if available
            let wasmTime = 0;
            if (typeof window.test_wasm_export === 'function') {
              const wasmStartTime = performance.now();
              try {
                window.test_wasm_export();
                wasmTime = performance.now() - wasmStartTime;
              } catch (error) {
                wasmTime = -1; // Error indicator
              }
            }
            
            return {
              throttling: ${throttling},
              computationTime,
              wasmTime,
              result
            };
          }`,
        });

        console.log(`CPU Throttling ${throttling}x:`, {
          computation: `${throttledPerformance.computationTime.toFixed(2)}ms`,
          wasm:
            throttledPerformance.wasmTime >= 0
              ? `${throttledPerformance.wasmTime.toFixed(2)}ms`
              : "Error",
        });

        // Performance should scale with throttling but still complete
        expect(throttledPerformance.computationTime).toBeLessThan(10000); // Under 10 seconds even with 8x throttling
      }

      // Reset CPU throttling
      await mcp_chrome_devtools_emulate_cpu({ throttlingRate: 1 });
    });
  });

  describe("Browser Compatibility Testing", () => {
    it("should test browser API compatibility", async () => {
      console.log("Testing browser API compatibility...");

      const compatibilityResults = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const apis = {
            // Core APIs
            webAssembly: typeof WebAssembly !== 'undefined',
            promises: typeof Promise !== 'undefined',
            fetch: typeof fetch !== 'undefined',
            json: typeof JSON !== 'undefined',
            
            // Performance APIs
            performance: typeof performance !== 'undefined',
            performanceNow: typeof performance !== 'undefined' && typeof performance.now === 'function',
            performanceMemory: typeof performance !== 'undefined' && typeof performance.memory !== 'undefined',
            
            // Navigator APIs
            navigator: typeof navigator !== 'undefined',
            userAgent: typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string',
            hardwareConcurrency: typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number',
            
            // Storage APIs
            localStorage: typeof localStorage !== 'undefined',
            sessionStorage: typeof sessionStorage !== 'undefined',
            storageEstimate: typeof navigator !== 'undefined' && 
                           navigator.storage && 
                           typeof navigator.storage.estimate === 'function',
            
            // Network APIs
            networkInformation: typeof navigator !== 'undefined' && 
                              typeof navigator.connection !== 'undefined',
            onLine: typeof navigator !== 'undefined' && 
                   typeof navigator.onLine === 'boolean',
            
            // Graphics APIs
            canvas: typeof document !== 'undefined' && 
                   typeof document.createElement === 'function' &&
                   document.createElement('canvas').getContext !== undefined,
            webgl: (() => {
              try {
                const canvas = document.createElement('canvas');
                return !!(canvas.getContext('webgl') || canvas.getContext('webgl2'));
              } catch (e) {
                return false;
              }
            })(),
            
            // Modern JavaScript features
            asyncAwait: (async () => true) instanceof Promise,
            arrowFunctions: (() => true) instanceof Function,
            destructuring: (() => {
              try {
                const [a] = [1];
                const {b} = {b: 2};
                return a === 1 && b === 2;
              } catch (e) {
                return false;
              }
            })(),
            
            // ES6+ features
            classes: typeof class {} === 'function',
            modules: typeof import !== 'undefined',
            symbols: typeof Symbol !== 'undefined',
            maps: typeof Map !== 'undefined',
            sets: typeof Set !== 'undefined'
          };
          
          // Calculate compatibility score
          const totalApis = Object.keys(apis).length;
          const supportedApis = Object.values(apis).filter(supported => supported).length;
          const compatibilityScore = (supportedApis / totalApis) * 100;
          
          return {
            apis,
            totalApis,
            supportedApis,
            compatibilityScore,
            browserInfo: {
              userAgent: navigator.userAgent,
              platform: navigator.platform,
              language: navigator.language,
              cookieEnabled: navigator.cookieEnabled,
              onLine: navigator.onLine
            }
          };
        }`,
      });

      // Should have high compatibility score
      expect(compatibilityResults.compatibilityScore).toBeGreaterThan(80);

      // Essential APIs should be supported
      expect(compatibilityResults.apis.webAssembly).toBe(true);
      expect(compatibilityResults.apis.promises).toBe(true);
      expect(compatibilityResults.apis.fetch).toBe(true);
      expect(compatibilityResults.apis.performance).toBe(true);

      console.log("Browser Compatibility Results:", {
        score: `${compatibilityResults.compatibilityScore.toFixed(1)}%`,
        supported: `${compatibilityResults.supportedApis}/${compatibilityResults.totalApis}`,
        webAssembly: compatibilityResults.apis.webAssembly,
        performance: compatibilityResults.apis.performance,
        webgl: compatibilityResults.apis.webgl,
        userAgent:
          compatibilityResults.browserInfo.userAgent.substring(0, 50) + "...",
      });
    });

    it("should test responsive design compatibility", async () => {
      console.log("Testing responsive design compatibility...");

      const viewportSizes = [
        { name: "Mobile Portrait", width: 375, height: 667 },
        { name: "Mobile Landscape", width: 667, height: 375 },
        { name: "Tablet Portrait", width: 768, height: 1024 },
        { name: "Tablet Landscape", width: 1024, height: 768 },
        { name: "Desktop", width: 1280, height: 720 },
        { name: "Wide Desktop", width: 1920, height: 1080 },
      ];

      const responsiveResults = [];

      for (const viewport of viewportSizes) {
        await mcp_chrome_devtools_resize_page({
          width: viewport.width,
          height: viewport.height,
        });

        // Wait for layout to adjust
        await new Promise((resolve) => setTimeout(resolve, 500));

        const layoutInfo = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const body = document.body;
            const rect = body.getBoundingClientRect();
            
            // Check for responsive elements
            const responsiveElements = document.querySelectorAll('[class*="responsive"], [class*="mobile"], [class*="tablet"], [class*="desktop"]');
            
            // Check for overflow
            const hasHorizontalScroll = body.scrollWidth > body.clientWidth;
            const hasVerticalScroll = body.scrollHeight > body.clientHeight;
            
            // Check for media query support
            const supportsMediaQueries = typeof window.matchMedia === 'function';
            
            // Test specific media queries
            let mediaQueryResults = {};
            if (supportsMediaQueries) {
              const queries = [
                '(max-width: 768px)',
                '(min-width: 769px)',
                '(orientation: portrait)',
                '(orientation: landscape)'
              ];
              
              for (const query of queries) {
                mediaQueryResults[query] = window.matchMedia(query).matches;
              }
            }
            
            return {
              viewportWidth: window.innerWidth,
              viewportHeight: window.innerHeight,
              bodyWidth: rect.width,
              bodyHeight: rect.height,
              responsiveElementCount: responsiveElements.length,
              hasHorizontalScroll,
              hasVerticalScroll,
              fitsViewport: rect.width <= window.innerWidth,
              supportsMediaQueries,
              mediaQueryResults,
              aspectRatio: window.innerWidth / window.innerHeight
            };
          }`,
        });

        expect(layoutInfo.fitsViewport).toBe(true);
        expect(layoutInfo.viewportWidth).toBe(viewport.width);
        expect(layoutInfo.viewportHeight).toBe(viewport.height);

        responsiveResults.push({
          ...viewport,
          ...layoutInfo,
        });

        console.log(
          `${viewport.name} (${viewport.width}x${viewport.height}):`,
          {
            fits: layoutInfo.fitsViewport,
            horizontalScroll: layoutInfo.hasHorizontalScroll,
            responsive: layoutInfo.responsiveElementCount,
            mediaQueries: layoutInfo.supportsMediaQueries,
          }
        );
      }

      // All viewports should work without horizontal scroll
      const horizontalScrollIssues = responsiveResults.filter(
        (r) => r.hasHorizontalScroll
      );
      expect(horizontalScrollIssues.length).toBe(0);
    });

    it("should test network condition compatibility", async () => {
      console.log("Testing network condition compatibility...");

      const networkConditions = ["No emulation", "Fast 3G", "Slow 3G"];

      for (const condition of networkConditions) {
        await mcp_chrome_devtools_emulate_network({
          throttlingOption: condition as any,
        });

        // Wait for network throttling to take effect
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const networkPerformance = await mcp_chrome_devtools_evaluate_script({
          function: `async () => {
            const startTime = performance.now();
            
            // Test basic operations that might involve network
            try {
              // Test DOM operations (should not be affected by network)
              const elements = document.querySelectorAll('*');
              
              // Test JavaScript execution (should not be affected by network)
              let computation = 0;
              for (let i = 0; i < 10000; i++) {
                computation += Math.sin(i);
              }
              
              const endTime = performance.now();
              
              return {
                condition: '${condition}',
                duration: endTime - startTime,
                elementCount: elements.length,
                computation,
                success: true,
                networkInfo: navigator.connection ? {
                  effectiveType: navigator.connection.effectiveType,
                  downlink: navigator.connection.downlink,
                  rtt: navigator.connection.rtt
                } : null
              };
            } catch (error) {
              return {
                condition: '${condition}',
                duration: performance.now() - startTime,
                success: false,
                error: error.message
              };
            }
          }`,
        });

        expect(networkPerformance.success).toBe(true);
        expect(networkPerformance.duration).toBeLessThan(5000); // Should complete within 5 seconds

        console.log(`Network ${condition}:`, {
          duration: `${networkPerformance.duration.toFixed(2)}ms`,
          success: networkPerformance.success,
          networkInfo: networkPerformance.networkInfo,
        });
      }

      // Reset network emulation
      await mcp_chrome_devtools_emulate_network({
        throttlingOption: "No emulation",
      });
    });
  });

  describe("Memory Usage and Resource Consumption", () => {
    it("should monitor memory usage over time", async () => {
      console.log("Testing memory usage over time...");

      const memorySnapshots = [];
      const testDuration = 30000; // 30 seconds
      const snapshotInterval = 5000; // 5 seconds
      const snapshots = Math.floor(testDuration / snapshotInterval);

      for (let i = 0; i < snapshots; i++) {
        const memoryInfo = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const info = {
              timestamp: Date.now(),
              performance: null,
              elements: document.querySelectorAll('*').length,
              textLength: document.body.textContent.length
            };
            
            if (performance.memory) {
              info.performance = {
                used: performance.memory.usedJSHeapSize,
                total: performance.memory.totalJSHeapSize,
                limit: performance.memory.jsHeapSizeLimit,
                usedMB: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                totalMB: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024)
              };
            }
            
            return info;
          }`,
        });

        memorySnapshots.push(memoryInfo);

        if (i < snapshots - 1) {
          await new Promise((resolve) => setTimeout(resolve, snapshotInterval));
        }
      }

      // Analyze memory usage
      if (memorySnapshots[0].performance) {
        const initialMemory = memorySnapshots[0].performance.usedMB;
        const finalMemory =
          memorySnapshots[memorySnapshots.length - 1].performance.usedMB;
        const maxMemory = Math.max(
          ...memorySnapshots.map((s) => s.performance.usedMB)
        );
        const memoryGrowth = finalMemory - initialMemory;

        // Memory should not grow excessively
        expect(memoryGrowth).toBeLessThan(50); // Less than 50MB growth
        expect(maxMemory).toBeLessThan(200); // Less than 200MB total

        console.log("Memory Usage Analysis:", {
          initial: `${initialMemory}MB`,
          final: `${finalMemory}MB`,
          max: `${maxMemory}MB`,
          growth: `${memoryGrowth}MB`,
          snapshots: memorySnapshots.length,
        });
      } else {
        console.log(
          "Performance.memory API not available for detailed analysis"
        );
      }
    });

    it("should test resource consumption under stress", async () => {
      console.log("Testing resource consumption under stress...");

      // Create stress conditions
      const stressTest = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            initialMemory: null,
            finalMemory: null,
            operations: 0,
            duration: 0,
            errors: []
          };
          
          if (performance.memory) {
            results.initialMemory = {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize
            };
          }
          
          const startTime = performance.now();
          
          try {
            // Create memory stress
            const arrays = [];
            for (let i = 0; i < 1000; i++) {
              arrays.push(new Array(1000).fill(Math.random()));
              results.operations++;
              
              // Yield control occasionally
              if (i % 100 === 0) {
                await new Promise(resolve => setTimeout(resolve, 1));
              }
            }
            
            // Test DOM operations under stress
            for (let i = 0; i < 100; i++) {
              const elements = document.querySelectorAll('*');
              results.operations++;
            }
            
            // Clean up arrays
            arrays.length = 0;
            
          } catch (error) {
            results.errors.push(error.message);
          }
          
          const endTime = performance.now();
          results.duration = endTime - startTime;
          
          if (performance.memory) {
            results.finalMemory = {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize
            };
          }
          
          return results;
        }`,
      });

      expect(stressTest.errors.length).toBe(0);
      expect(stressTest.operations).toBeGreaterThan(1000);
      expect(stressTest.duration).toBeLessThan(30000); // Should complete within 30 seconds

      console.log("Stress Test Results:", {
        operations: stressTest.operations,
        duration: `${stressTest.duration.toFixed(2)}ms`,
        errors: stressTest.errors.length,
        memoryChange:
          stressTest.initialMemory && stressTest.finalMemory
            ? `${Math.round(
                (stressTest.finalMemory.used - stressTest.initialMemory.used) /
                  1024 /
                  1024
              )}MB`
            : "N/A",
      });
    });

    it("should validate resource cleanup and garbage collection", async () => {
      console.log("Testing resource cleanup and garbage collection...");

      const cleanupTest = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            beforeCleanup: null,
            afterCleanup: null,
            gcTriggered: false,
            cleanupEffective: false
          };
          
          // Create temporary objects
          let tempObjects = [];
          for (let i = 0; i < 10000; i++) {
            tempObjects.push({
              id: i,
              data: new Array(100).fill(Math.random()),
              timestamp: Date.now()
            });
          }
          
          if (performance.memory) {
            results.beforeCleanup = {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize
            };
          }
          
          // Clear references
          tempObjects = null;
          
          // Try to trigger garbage collection
          if (window.gc) {
            window.gc();
            results.gcTriggered = true;
          } else {
            // Alternative GC trigger attempts
            for (let i = 0; i < 10; i++) {
              const temp = new Array(1000000).fill(0);
              temp.length = 0;
            }
          }
          
          // Wait for potential GC
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          if (performance.memory) {
            results.afterCleanup = {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize
            };
            
            // Check if memory was freed
            const memoryFreed = results.beforeCleanup.used - results.afterCleanup.used;
            results.cleanupEffective = memoryFreed > 0;
          }
          
          return results;
        }`,
      });

      if (cleanupTest.beforeCleanup && cleanupTest.afterCleanup) {
        const memoryBefore = Math.round(
          cleanupTest.beforeCleanup.used / 1024 / 1024
        );
        const memoryAfter = Math.round(
          cleanupTest.afterCleanup.used / 1024 / 1024
        );

        console.log("Cleanup Test Results:", {
          memoryBefore: `${memoryBefore}MB`,
          memoryAfter: `${memoryAfter}MB`,
          gcTriggered: cleanupTest.gcTriggered,
          cleanupEffective: cleanupTest.cleanupEffective,
        });

        // Memory should not grow indefinitely
        expect(memoryAfter).toBeLessThan(memoryBefore + 50); // Allow some growth but not excessive
      } else {
        console.log(
          "Performance.memory API not available for cleanup validation"
        );
      }
    });
  });

  describe("Cross-Platform Performance Validation", () => {
    it("should validate performance across different environments", async () => {
      console.log("Testing cross-platform performance...");

      const environmentInfo = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const info = {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            language: navigator.language,
            hardwareConcurrency: navigator.hardwareConcurrency,
            deviceMemory: navigator.deviceMemory,
            connection: navigator.connection ? {
              effectiveType: navigator.connection.effectiveType,
              downlink: navigator.connection.downlink
            } : null,
            screen: {
              width: screen.width,
              height: screen.height,
              colorDepth: screen.colorDepth,
              pixelDepth: screen.pixelDepth
            },
            performance: {
              timing: performance.timing ? {
                navigationStart: performance.timing.navigationStart,
                loadEventEnd: performance.timing.loadEventEnd,
                domContentLoadedEventEnd: performance.timing.domContentLoadedEventEnd
              } : null,
              memory: performance.memory ? {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                limit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024)
              } : null
            }
          };
          
          return info;
        }`,
      });

      // Should have basic environment information
      expect(environmentInfo.userAgent).toBeTruthy();
      expect(environmentInfo.platform).toBeTruthy();

      console.log("Environment Information:", {
        platform: environmentInfo.platform,
        cores: environmentInfo.hardwareConcurrency,
        deviceMemory: environmentInfo.deviceMemory
          ? `${environmentInfo.deviceMemory}GB`
          : "N/A",
        screen: `${environmentInfo.screen.width}x${environmentInfo.screen.height}`,
        connection: environmentInfo.connection?.effectiveType || "N/A",
        memoryUsed: environmentInfo.performance.memory
          ? `${environmentInfo.performance.memory.used}MB`
          : "N/A",
      });
    });

    it("should test performance consistency across multiple runs", async () => {
      console.log("Testing performance consistency...");

      const consistencyResults = [];
      const runs = 5;

      for (let run = 0; run < runs; run++) {
        const runResult = await mcp_chrome_devtools_evaluate_script({
          function: `async () => {
            const startTime = performance.now();
            
            // Standard performance test
            const elements = document.querySelectorAll('*');
            
            let computation = 0;
            for (let i = 0; i < 50000; i++) {
              computation += Math.sin(i) * Math.cos(i);
            }
            
            // Test WASM function if available
            let wasmTime = 0;
            if (typeof window.test_wasm_export === 'function') {
              const wasmStart = performance.now();
              try {
                window.test_wasm_export();
                wasmTime = performance.now() - wasmStart;
              } catch (error) {
                wasmTime = -1;
              }
            }
            
            const endTime = performance.now();
            
            return {
              run: ${run + 1},
              totalTime: endTime - startTime,
              elementCount: elements.length,
              computation,
              wasmTime,
              timestamp: Date.now()
            };
          }`,
        });

        consistencyResults.push(runResult);

        // Small delay between runs
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // Analyze consistency
      const times = consistencyResults.map((r) => r.totalTime);
      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      const minTime = Math.min(...times);
      const maxTime = Math.max(...times);
      const variance =
        times.reduce((sum, time) => sum + Math.pow(time - avgTime, 2), 0) /
        times.length;
      const stdDev = Math.sqrt(variance);
      const coefficientOfVariation = (stdDev / avgTime) * 100;

      // Performance should be consistent (low coefficient of variation)
      expect(coefficientOfVariation).toBeLessThan(50); // Less than 50% variation
      expect(maxTime / minTime).toBeLessThan(3); // Max should not be more than 3x min

      console.log("Performance Consistency:", {
        runs,
        avgTime: `${avgTime.toFixed(2)}ms`,
        minTime: `${minTime.toFixed(2)}ms`,
        maxTime: `${maxTime.toFixed(2)}ms`,
        stdDev: `${stdDev.toFixed(2)}ms`,
        variation: `${coefficientOfVariation.toFixed(1)}%`,
      });
    });
  });
});
