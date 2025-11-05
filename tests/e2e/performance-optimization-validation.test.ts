/**
 * Performance Optimization and Final Validation Tests
 * Optimizes metrics collection and display performance
 * Validates system resource usage is acceptable
 * Tests long-running monitoring scenarios
 * Requirements: 4.4, 5.5
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// MCP functions for Chrome DevTools and bash execution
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
  function mcp_chrome_devtools_emulate_cpu(options: {
    throttlingRate: number;
  }): Promise<void>;
  function mcp_chrome_devtools_take_screenshot(options?: {
    filePath?: string;
    format?: "png" | "jpeg" | "webp";
    fullPage?: boolean;
    quality?: number;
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

describe("Performance Optimization and Final Validation Tests", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  const WEB_PATH = "../soul-collector-web";
  let webPageIndex: number;
  let webServerProcessId: number;

  beforeAll(async () => {
    console.log(
      "Setting up performance optimization validation test environment..."
    );

    // Build CLI and WASM modules with optimization
    console.log("Building optimized CLI and WASM modules...");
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
      "Performance optimization validation test environment setup completed"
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
  describe("Metrics Collection Performance Optimization", () => {
    it("should validate optimized CLI metrics collection performance", async () => {
      console.log("Testing optimized CLI metrics collection performance...");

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

        const metrics = JSON.parse(result.stdout);
        performanceResults.push({
          iteration: i + 1,
          executionTime,
          success: result.exitCode === 0,
          outputSize: result.stdout.length,
          metricsCount: metrics.metadata.metrics_count,
          collectionTime: metrics.metadata.collection_time_ms,
        });
      }

      // Calculate performance statistics
      const executionTimes = performanceResults.map((r) => r.executionTime);
      const collectionTimes = performanceResults.map((r) => r.collectionTime);

      const avgExecutionTime =
        executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length;
      const avgCollectionTime =
        collectionTimes.reduce((a, b) => a + b, 0) / collectionTimes.length;
      const minExecutionTime = Math.min(...executionTimes);
      const maxExecutionTime = Math.max(...executionTimes);
      const successRate =
        performanceResults.filter((r) => r.success).length /
        performanceResults.length;

      // Performance expectations for optimized build
      expect(avgExecutionTime).toBeLessThan(3000); // Average under 3 seconds
      expect(maxExecutionTime).toBeLessThan(5000); // Max under 5 seconds
      expect(avgCollectionTime).toBeLessThan(100); // Collection under 100ms
      expect(successRate).toBe(1.0); // 100% success rate

      console.log("Optimized CLI Performance Results:", {
        iterations,
        avgExecutionTime: `${avgExecutionTime.toFixed(0)}ms`,
        avgCollectionTime: `${avgCollectionTime.toFixed(0)}ms`,
        minTime: `${minExecutionTime}ms`,
        maxTime: `${maxExecutionTime}ms`,
        successRate: `${(successRate * 100).toFixed(1)}%`,
        avgMetricsCount: Math.round(
          performanceResults.reduce((sum, r) => sum + r.metricsCount, 0) /
            performanceResults.length
        ),
      });
    });

    it("should validate WASM module performance optimization", async () => {
      console.log("Testing WASM module performance optimization...");

      const wasmPerformance = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            initializationTime: 0,
            functionCallTimes: {},
            memoryUsage: null,
            bundleSize: 0,
            optimizationMetrics: {}
          };
          
          const startTime = performance.now();
          
          // Test WASM function performance
          const wasmFunctions = [
            'test_wasm_export',
            'get_system_metrics',
            'get_diagnostic_info',
            'check_system_capabilities'
          ];
          
          for (const funcName of wasmFunctions) {
            if (typeof window[funcName] === 'function') {
              const iterations = 5;
              const times = [];
              
              for (let i = 0; i < iterations; i++) {
                const funcStartTime = performance.now();
                
                try {
                  await window[funcName]();
                  const funcEndTime = performance.now();
                  times.push(funcEndTime - funcStartTime);
                } catch (error) {
                  // Function may not be available, skip
                  break;
                }
              }
              
              if (times.length > 0) {
                results.functionCallTimes[funcName] = {
                  avgDuration: times.reduce((a, b) => a + b, 0) / times.length,
                  minDuration: Math.min(...times),
                  maxDuration: Math.max(...times),
                  iterations: times.length
                };
              }
            }
          }
          
          // Test memory usage
          if (performance.memory) {
            results.memoryUsage = {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize,
              limit: performance.memory.jsHeapSizeLimit,
              usedMB: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
              efficiency: performance.memory.usedJSHeapSize / performance.memory.totalJSHeapSize
            };
          }
          
          // Estimate bundle size impact
          const scripts = Array.from(document.querySelectorAll('script[src]'));
          const wasmScripts = scripts.filter(script => 
            script.src.includes('wasm') || script.src.includes('soul_core')
          );
          
          results.bundleSize = wasmScripts.length;
          
          // Calculate optimization metrics
          results.optimizationMetrics = {
            totalTestTime: performance.now() - startTime,
            functionsAvailable: Object.keys(results.functionCallTimes).length,
            avgFunctionTime: Object.values(results.functionCallTimes).length > 0 ?
              Object.values(results.functionCallTimes).reduce((sum, func) => sum + func.avgDuration, 0) / 
              Object.values(results.functionCallTimes).length : 0,
            memoryEfficient: results.memoryUsage ? results.memoryUsage.efficiency < 0.8 : true
          };
          
          return results;
        }`,
      });

      // Performance expectations for optimized WASM
      expect(wasmPerformance.optimizationMetrics.totalTestTime).toBeLessThan(
        2000
      );
      if (wasmPerformance.optimizationMetrics.avgFunctionTime > 0) {
        expect(
          wasmPerformance.optimizationMetrics.avgFunctionTime
        ).toBeLessThan(100);
      }

      console.log("WASM Performance Optimization Results:", {
        initTime: `${wasmPerformance.optimizationMetrics.totalTestTime.toFixed(
          2
        )}ms`,
        functionsAvailable:
          wasmPerformance.optimizationMetrics.functionsAvailable,
        avgFunctionTime: `${wasmPerformance.optimizationMetrics.avgFunctionTime.toFixed(
          2
        )}ms`,
        memoryUsed: wasmPerformance.memoryUsage
          ? `${wasmPerformance.memoryUsage.usedMB}MB`
          : "N/A",
        memoryEfficient: wasmPerformance.optimizationMetrics.memoryEfficient,
        bundleSize: wasmPerformance.bundleSize,
      });
    });

    it("should validate web UI display performance optimization", async () => {
      console.log("Testing web UI display performance optimization...");

      const uiPerformance = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            renderingPerformance: {},
            interactionPerformance: {},
            memoryManagement: {},
            optimizationFeatures: {}
          };
          
          const startTime = performance.now();
          
          // Test rendering performance
          const renderStartTime = performance.now();
          const elements = document.querySelectorAll('*');
          const renderEndTime = performance.now();
          
          results.renderingPerformance = {
            domQueryTime: renderEndTime - renderStartTime,
            elementCount: elements.length,
            renderEfficiency: (renderEndTime - renderStartTime) / elements.length,
            layoutStable: (renderEndTime - renderStartTime) < 50
          };
          
          // Test interaction performance
          const interactionStartTime = performance.now();
          const interactiveElements = document.querySelectorAll('button, input, select, a');
          const interactionEndTime = performance.now();
          
          results.interactionPerformance = {
            interactiveElementCount: interactiveElements.length,
            interactionQueryTime: interactionEndTime - interactionStartTime,
            responsiveDesign: window.innerWidth > 0 && window.innerHeight > 0,
            touchOptimized: Array.from(interactiveElements).filter(el => {
              const rect = el.getBoundingClientRect();
              return rect.width >= 44 && rect.height >= 44;
            }).length
          };
          
          // Test memory management
          if (performance.memory) {
            results.memoryManagement = {
              currentUsage: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
              totalAllocated: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
              memoryLimit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024),
              utilizationRatio: performance.memory.usedJSHeapSize / performance.memory.totalJSHeapSize,
              efficient: performance.memory.usedJSHeapSize < 50 * 1024 * 1024 // Under 50MB
            };
          }
          
          // Check optimization features
          const bodyText = document.body.textContent.toLowerCase();
          results.optimizationFeatures = {
            lazyLoading: document.querySelectorAll('[loading="lazy"], [data-lazy]').length > 0,
            caching: /cache|cached|stored/i.test(bodyText),
            compression: document.querySelector('script[src*=".min."], link[href*=".min."]') !== null,
            bundling: document.querySelectorAll('script, link[rel="stylesheet"]').length < 10,
            asyncLoading: document.querySelectorAll('script[async], script[defer]').length > 0,
            serviceWorker: 'serviceWorker' in navigator,
            webWorkers: typeof Worker !== 'undefined'
          };
          
          const totalTime = performance.now() - startTime;
          
          return {
            ...results,
            totalOptimizationTestTime: totalTime,
            overallPerformanceScore: (
              (results.renderingPerformance.layoutStable ? 1 : 0) +
              (results.interactionPerformance.responsiveDesign ? 1 : 0) +
              (results.memoryManagement.efficient !== false ? 1 : 0) +
              (Object.values(results.optimizationFeatures).filter(Boolean).length / Object.keys(results.optimizationFeatures).length)
            ) / 4
          };
        }`,
      });

      // Performance expectations for optimized UI
      expect(uiPerformance.renderingPerformance.layoutStable).toBe(true);
      expect(uiPerformance.totalOptimizationTestTime).toBeLessThan(100);
      expect(uiPerformance.overallPerformanceScore).toBeGreaterThan(0.6);

      console.log("UI Performance Optimization Results:", {
        renderTime: `${uiPerformance.renderingPerformance.domQueryTime.toFixed(
          2
        )}ms`,
        elements: uiPerformance.renderingPerformance.elementCount,
        layoutStable: uiPerformance.renderingPerformance.layoutStable,
        interactiveElements:
          uiPerformance.interactionPerformance.interactiveElementCount,
        memoryUsage: uiPerformance.memoryManagement.currentUsage
          ? `${uiPerformance.memoryManagement.currentUsage}MB`
          : "N/A",
        memoryEfficient: uiPerformance.memoryManagement.efficient,
        optimizationFeatures: Object.values(
          uiPerformance.optimizationFeatures
        ).filter(Boolean).length,
        overallScore: `${(uiPerformance.overallPerformanceScore * 100).toFixed(
          1
        )}%`,
      });
    });
  });

  describe("System Resource Usage Validation", () => {
    it("should validate acceptable system resource consumption", async () => {
      console.log("Testing system resource consumption...");

      // Start CLI monitoring to test resource usage
      const cliProcess = await controlBashProcess({
        action: "start",
        command:
          "cargo run --release --bin soul-collector -- monitor --interval 2s --format json",
        path: CLI_PATH,
      });

      let cliProcessId: number | undefined;
      if (cliProcess.processId) {
        cliProcessId = cliProcess.processId;

        // Let it run for a bit to measure resource usage
        await new Promise((resolve) => setTimeout(resolve, 10000));

        // Check CLI resource usage
        const resourceUsage = await executeBash({
          command: `ps -o pid,rss,vsz,pcpu,pmem -p ${cliProcessId} || echo "PROCESS_NOT_FOUND"`,
        });

        let cliResourceMetrics = null;
        if (!resourceUsage.stdout.includes("PROCESS_NOT_FOUND")) {
          const lines = resourceUsage.stdout.split("\n");
          const dataLine = lines.find(
            (line) => line.trim() && !line.includes("RSS")
          );

          if (dataLine) {
            const parts = dataLine.trim().split(/\s+/);
            cliResourceMetrics = {
              rssKB: parseInt(parts[1]),
              vszKB: parseInt(parts[2]),
              cpuPercent: parseFloat(parts[3]),
              memPercent: parseFloat(parts[4]),
            };
          }
        }

        // Test web UI resource usage
        const webResourceUsage = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const results = {
              memoryUsage: null,
              performanceMetrics: {},
              resourceEfficiency: {},
              browserImpact: {}
            };
            
            // Memory usage
            if (performance.memory) {
              results.memoryUsage = {
                used: performance.memory.usedJSHeapSize,
                total: performance.memory.totalJSHeapSize,
                limit: performance.memory.jsHeapSizeLimit,
                usedMB: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                totalMB: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
                utilizationPercent: (performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100
              };
            }
            
            // Performance metrics
            const performanceEntries = performance.getEntriesByType('navigation');
            if (performanceEntries.length > 0) {
              const navEntry = performanceEntries[0];
              results.performanceMetrics = {
                domContentLoaded: navEntry.domContentLoadedEventEnd - navEntry.domContentLoadedEventStart,
                loadComplete: navEntry.loadEventEnd - navEntry.loadEventStart,
                totalLoadTime: navEntry.loadEventEnd - navEntry.fetchStart
              };
            }
            
            // Resource efficiency
            const elements = document.querySelectorAll('*');
            const scripts = document.querySelectorAll('script');
            const stylesheets = document.querySelectorAll('link[rel="stylesheet"]');
            const images = document.querySelectorAll('img');
            
            results.resourceEfficiency = {
              totalElements: elements.length,
              scriptCount: scripts.length,
              stylesheetCount: stylesheets.length,
              imageCount: images.length,
              elementsPerScript: elements.length / Math.max(scripts.length, 1),
              efficient: elements.length < 1000 && scripts.length < 20
            };
            
            // Browser impact assessment
            results.browserImpact = {
              cpuIntensive: false, // Can't directly measure, but estimate based on operations
              memoryLeaks: false, // Would need longer monitoring
              responsiveUI: true, // Assume true if we can execute this script
              backgroundActivity: typeof Worker !== 'undefined' && typeof setInterval !== 'undefined'
            };
            
            return results;
          }`,
        });

        // Validate resource usage is acceptable
        if (cliResourceMetrics) {
          expect(cliResourceMetrics.rssKB).toBeLessThan(100 * 1024); // Less than 100MB RSS
          expect(cliResourceMetrics.cpuPercent).toBeLessThan(25); // Less than 25% CPU
          expect(cliResourceMetrics.memPercent).toBeLessThan(5); // Less than 5% system memory
        }

        if (webResourceUsage.memoryUsage) {
          expect(webResourceUsage.memoryUsage.usedMB).toBeLessThan(100); // Less than 100MB
          expect(webResourceUsage.memoryUsage.utilizationPercent).toBeLessThan(
            10
          ); // Less than 10% of limit
        }

        expect(webResourceUsage.resourceEfficiency.efficient).toBe(true);

        console.log("System Resource Usage Results:", {
          cli: cliResourceMetrics
            ? {
                memory: `${Math.round(cliResourceMetrics.rssKB / 1024)}MB`,
                cpu: `${cliResourceMetrics.cpuPercent}%`,
                systemMemory: `${cliResourceMetrics.memPercent}%`,
              }
            : "Not available",
          web: {
            memory: webResourceUsage.memoryUsage
              ? `${webResourceUsage.memoryUsage.usedMB}MB`
              : "N/A",
            utilization: webResourceUsage.memoryUsage
              ? `${webResourceUsage.memoryUsage.utilizationPercent.toFixed(1)}%`
              : "N/A",
            elements: webResourceUsage.resourceEfficiency.totalElements,
            scripts: webResourceUsage.resourceEfficiency.scriptCount,
            efficient: webResourceUsage.resourceEfficiency.efficient,
          },
        });

        // Clean up CLI process
        await controlBashProcess({ action: "stop", processId: cliProcessId });
      }
    });
    it("should validate performance under CPU throttling", async () => {
      console.log("Testing performance under CPU throttling...");

      const throttlingLevels = [1, 4, 8]; // 1x (no throttling), 4x, 8x slowdown
      const throttlingResults = [];

      for (const throttling of throttlingLevels) {
        await mcp_chrome_devtools_emulate_cpu({ throttlingRate: throttling });

        // Wait for throttling to take effect
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const throttledPerformance = await mcp_chrome_devtools_evaluate_script({
          function: `async () => {
            const startTime = performance.now();
            
            // Test computational performance
            let result = 0;
            for (let i = 0; i < 50000; i++) {
              result += Math.sin(i) * Math.cos(i);
            }
            
            const computationTime = performance.now() - startTime;
            
            // Test DOM operations
            const domStartTime = performance.now();
            const elements = document.querySelectorAll('*');
            const domTime = performance.now() - domStartTime;
            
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
              domTime,
              wasmTime,
              elementCount: elements.length,
              result,
              responsive: computationTime < 5000 && domTime < 100
            };
          }`,
        });

        throttlingResults.push(throttledPerformance);

        // Performance should scale with throttling but still be responsive
        expect(throttledPerformance.responsive).toBe(true);

        console.log(`CPU Throttling ${throttling}x:`, {
          computation: `${throttledPerformance.computationTime.toFixed(2)}ms`,
          dom: `${throttledPerformance.domTime.toFixed(2)}ms`,
          wasm:
            throttledPerformance.wasmTime >= 0
              ? `${throttledPerformance.wasmTime.toFixed(2)}ms`
              : "Error",
          responsive: throttledPerformance.responsive,
        });
      }

      // Reset CPU throttling
      await mcp_chrome_devtools_emulate_cpu({ throttlingRate: 1 });

      // Validate performance scaling is reasonable
      const baselineTime = throttlingResults[0].computationTime;
      const throttledTime =
        throttlingResults[throttlingResults.length - 1].computationTime;
      const performanceRatio = throttledTime / baselineTime;

      // Should show some performance impact but not be completely unusable
      expect(performanceRatio).toBeGreaterThan(1);
      expect(performanceRatio).toBeLessThan(20); // Not more than 20x slower
    });
  });

  describe("Long-Running Monitoring Scenarios", () => {
    it("should validate system stability during extended monitoring", async () => {
      console.log("Testing long-running monitoring stability...");

      // Start CLI monitoring for extended period
      const longRunProcess = await controlBashProcess({
        action: "start",
        command:
          "cargo run --release --bin soul-collector -- monitor --interval 5s --format json",
        path: CLI_PATH,
      });

      let longRunProcessId: number | undefined;
      if (longRunProcess.processId) {
        longRunProcessId = longRunProcess.processId;

        const monitoringResults = [];
        const monitoringDuration = 30000; // 30 seconds
        const checkInterval = 5000; // 5 seconds
        const checks = Math.floor(monitoringDuration / checkInterval);

        for (let i = 0; i < checks; i++) {
          await new Promise((resolve) => setTimeout(resolve, checkInterval));

          // Check CLI process status
          const processCheck = await executeBash({
            command: `ps -p ${longRunProcessId} -o pid,rss,pcpu || echo "PROCESS_ENDED"`,
          });

          const processRunning = !processCheck.stdout.includes("PROCESS_ENDED");

          // Get CLI output
          let outputAvailable = false;
          let metricsCount = 0;
          if (processRunning) {
            try {
              const output = await getProcessOutput({
                processId: longRunProcessId,
                lines: 3,
              });

              if (output.output) {
                const lines = output.output
                  .split("\n")
                  .filter((line) => line.trim());
                for (const line of lines) {
                  try {
                    const parsed = JSON.parse(line);
                    if (parsed.timestamp && parsed.cpu_usage) {
                      outputAvailable = true;
                      metricsCount = parsed.metadata?.metrics_count || 0;
                      break;
                    }
                  } catch (e) {
                    // Skip non-JSON lines
                  }
                }
              }
            } catch (error) {
              // Output check failed
            }
          }

          // Check web UI stability
          const webStability = await mcp_chrome_devtools_evaluate_script({
            function: `() => {
              const results = {
                responsive: false,
                memoryStable: true,
                uiFunctional: false,
                errorCount: 0,
                timestamp: Date.now()
              };
              
              try {
                // Test responsiveness
                const startTime = performance.now();
                const elements = document.querySelectorAll('*');
                const queryTime = performance.now() - startTime;
                results.responsive = queryTime < 100 && elements.length > 0;
                
                // Check memory stability
                if (performance.memory) {
                  const memoryUsage = performance.memory.usedJSHeapSize / 1024 / 1024;
                  results.memoryStable = memoryUsage < 200; // Under 200MB
                }
                
                // Check UI functionality
                const bodyText = document.body.textContent;
                results.uiFunctional = bodyText && bodyText.length > 100;
                
                // Count error elements
                const errorElements = document.querySelectorAll('[class*="error"], [role="alert"]');
                results.errorCount = errorElements.length;
                
              } catch (error) {
                results.responsive = false;
                results.uiFunctional = false;
              }
              
              return results;
            }`,
          });

          monitoringResults.push({
            check: i + 1,
            timestamp: Date.now(),
            cliRunning: processRunning,
            cliOutputAvailable: outputAvailable,
            cliMetricsCount: metricsCount,
            webResponsive: webStability.responsive,
            webMemoryStable: webStability.memoryStable,
            webUIFunctional: webStability.uiFunctional,
            webErrorCount: webStability.errorCount,
          });

          // Validate stability at each check
          expect(webStability.responsive).toBe(true);
          expect(webStability.memoryStable).toBe(true);
          expect(webStability.uiFunctional).toBe(true);
        }

        // Analyze long-running results
        const cliStabilityRate =
          monitoringResults.filter((r) => r.cliRunning).length /
          monitoringResults.length;
        const webStabilityRate =
          monitoringResults.filter((r) => r.webResponsive && r.webUIFunctional)
            .length / monitoringResults.length;
        const avgErrorCount =
          monitoringResults.reduce((sum, r) => sum + r.webErrorCount, 0) /
          monitoringResults.length;

        expect(cliStabilityRate).toBeGreaterThan(0.8); // At least 80% uptime
        expect(webStabilityRate).toBeGreaterThan(0.9); // At least 90% stability
        expect(avgErrorCount).toBeLessThan(5); // Low error count

        console.log("Long-Running Monitoring Results:", {
          duration: `${monitoringDuration / 1000}s`,
          checks: monitoringResults.length,
          cliStability: `${(cliStabilityRate * 100).toFixed(1)}%`,
          webStability: `${(webStabilityRate * 100).toFixed(1)}%`,
          avgErrors: avgErrorCount.toFixed(1),
          dataOutputs: monitoringResults.filter((r) => r.cliOutputAvailable)
            .length,
        });

        // Clean up long-running process
        await controlBashProcess({
          action: "stop",
          processId: longRunProcessId,
        });
      }
    });

    it("should validate memory management during extended usage", async () => {
      console.log("Testing memory management during extended usage...");

      const memorySnapshots = [];
      const testDuration = 20000; // 20 seconds
      const snapshotInterval = 2000; // 2 seconds
      const snapshots = Math.floor(testDuration / snapshotInterval);

      for (let i = 0; i < snapshots; i++) {
        const memoryInfo = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const info = {
              timestamp: Date.now(),
              performance: null,
              elements: document.querySelectorAll('*').length,
              textLength: document.body.textContent.length,
              interactionTest: false
            };
            
            if (performance.memory) {
              info.performance = {
                used: performance.memory.usedJSHeapSize,
                total: performance.memory.totalJSHeapSize,
                limit: performance.memory.jsHeapSizeLimit,
                usedMB: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                totalMB: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
                efficiency: performance.memory.usedJSHeapSize / performance.memory.totalJSHeapSize
              };
            }
            
            // Perform some operations to test memory stability
            try {
              const testArray = new Array(1000).fill(Math.random());
              const testObject = { data: testArray, timestamp: Date.now() };
              const serialized = JSON.stringify(testObject);
              const deserialized = JSON.parse(serialized);
              info.interactionTest = deserialized.data.length === 1000;
            } catch (error) {
              info.interactionTest = false;
            }
            
            return info;
          }`,
        });

        memorySnapshots.push(memoryInfo);

        if (i < snapshots - 1) {
          await new Promise((resolve) => setTimeout(resolve, snapshotInterval));
        }
      }

      // Analyze memory usage over time
      if (memorySnapshots[0].performance) {
        const initialMemory = memorySnapshots[0].performance.usedMB;
        const finalMemory =
          memorySnapshots[memorySnapshots.length - 1].performance.usedMB;
        const maxMemory = Math.max(
          ...memorySnapshots.map((s) => s.performance.usedMB)
        );
        const memoryGrowth = finalMemory - initialMemory;
        const memoryStable = Math.abs(memoryGrowth) < 20; // Less than 20MB growth

        expect(memoryStable).toBe(true);
        expect(maxMemory).toBeLessThan(150); // Less than 150MB total

        console.log("Memory Management Results:", {
          duration: `${testDuration / 1000}s`,
          snapshots: memorySnapshots.length,
          initial: `${initialMemory}MB`,
          final: `${finalMemory}MB`,
          max: `${maxMemory}MB`,
          growth: `${memoryGrowth}MB`,
          stable: memoryStable,
          allTestsPassed: memorySnapshots.every((s) => s.interactionTest),
        });
      } else {
        console.log(
          "Performance.memory API not available for detailed analysis"
        );
      }
    });

    it("should capture final validation screenshots", async () => {
      console.log("Capturing final validation screenshots...");

      // Take comprehensive final screenshots
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/performance-optimization-final.png",
        fullPage: true,
        format: "png",
      });

      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/performance-optimization-viewport.png",
        format: "png",
      });

      console.log("Final validation screenshots captured");
    });
  });
});
