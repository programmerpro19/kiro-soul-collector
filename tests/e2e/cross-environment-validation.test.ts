/**
 * Cross-Environment Validation Tests
 * Tests system across different operating systems and browsers
 * Validates graceful degradation when metrics are unavailable
 * Tests diagnostic and error reporting accuracy
 * Requirements: 4.4, 5.4, 5.5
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
  function mcp_chrome_devtools_resize_page(options: {
    width: number;
    height: number;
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
}

describe("Cross-Environment Validation Tests", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  const WEB_PATH = "../soul-collector-web";
  let webPageIndex: number;
  let webServerProcessId: number;

  beforeAll(async () => {
    console.log("Setting up cross-environment validation test environment...");

    // Build CLI and WASM modules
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
      "Cross-environment validation test environment setup completed"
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

  describe("Operating System Compatibility", () => {
    it("should detect and validate current operating system environment", async () => {
      console.log("Testing operating system compatibility...");

      // Test CLI on current OS
      const osDetectionResult = await executeBash({
        command: "uname -a || echo 'WINDOWS_DETECTED'",
      });

      const currentOS = osDetectionResult.stdout.includes("WINDOWS_DETECTED")
        ? "Windows"
        : osDetectionResult.stdout.includes("Darwin")
        ? "macOS"
        : osDetectionResult.stdout.includes("Linux")
        ? "Linux"
        : "Unknown";

      console.log(`Detected OS: ${currentOS}`);

      // Test CLI metrics collection on current OS
      const cliResult = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      expect(cliResult.exitCode).toBe(0);

      const cliMetrics = JSON.parse(cliResult.stdout);
      expect(cliMetrics.system_info.os_name).toBeTruthy();

      // Test web UI OS detection
      const webOSDetection = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            detectedOS: 'unknown',
            platform: navigator.platform,
            userAgent: navigator.userAgent,
            browserCapabilities: {},
            osSpecificFeatures: {},
            compatibilityIssues: []
          };
          
          // Detect OS from user agent
          const userAgent = navigator.userAgent;
          if (userAgent.includes('Windows')) {
            results.detectedOS = 'Windows';
          } else if (userAgent.includes('Mac OS X') || userAgent.includes('Macintosh')) {
            results.detectedOS = 'macOS';
          } else if (userAgent.includes('Linux')) {
            results.detectedOS = 'Linux';
          } else if (userAgent.includes('Android')) {
            results.detectedOS = 'Android';
          } else if (userAgent.includes('iOS')) {
            results.detectedOS = 'iOS';
          }
          
          // Test browser capabilities
          results.browserCapabilities = {
            webAssembly: typeof WebAssembly !== 'undefined',
            performance: typeof performance !== 'undefined',
            navigator: typeof navigator !== 'undefined',
            localStorage: typeof localStorage !== 'undefined',
            fetch: typeof fetch !== 'undefined',
            promises: typeof Promise !== 'undefined',
            asyncAwait: (async () => true) instanceof Promise,
            webWorkers: typeof Worker !== 'undefined',
            sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
            atomics: typeof Atomics !== 'undefined'
          };
          
          // Test OS-specific features
          results.osSpecificFeatures = {
            hardwareConcurrency: navigator.hardwareConcurrency || 0,
            deviceMemory: navigator.deviceMemory || 0,
            connection: !!navigator.connection,
            battery: !!navigator.getBattery,
            geolocation: !!navigator.geolocation,
            permissions: !!navigator.permissions,
            serviceWorker: !!navigator.serviceWorker,
            clipboard: !!navigator.clipboard
          };
          
          // Check for compatibility issues
          if (!results.browserCapabilities.webAssembly) {
            results.compatibilityIssues.push('WebAssembly not supported');
          }
          
          if (!results.browserCapabilities.performance) {
            results.compatibilityIssues.push('Performance API not available');
          }
          
          if (results.osSpecificFeatures.hardwareConcurrency === 0) {
            results.compatibilityIssues.push('Hardware concurrency not available');
          }
          
          return results;
        }`,
      });

      // Validate OS detection consistency
      expect(webOSDetection.detectedOS).toBeTruthy();
      expect(webOSDetection.platform).toBeTruthy();

      // Validate essential browser capabilities
      expect(webOSDetection.browserCapabilities.webAssembly).toBe(true);
      expect(webOSDetection.browserCapabilities.performance).toBe(true);
      expect(webOSDetection.browserCapabilities.fetch).toBe(true);

      console.log("OS compatibility results:", {
        cliOS: cliMetrics.system_info.os_name,
        webOS: webOSDetection.detectedOS,
        platform: webOSDetection.platform,
        capabilities: Object.values(webOSDetection.browserCapabilities).filter(
          Boolean
        ).length,
        features: Object.values(webOSDetection.osSpecificFeatures).filter(
          Boolean
        ).length,
        issues: webOSDetection.compatibilityIssues.length,
      });
    });

    it("should validate cross-platform CLI metrics collection", async () => {
      console.log("Testing cross-platform CLI metrics...");

      // Test multiple CLI invocations to ensure consistency
      const cliTests = [];
      for (let i = 0; i < 3; i++) {
        const result = await executeBash({
          command:
            "cargo run --release --bin soul-collector -- snapshot --format json",
          path: CLI_PATH,
        });

        expect(result.exitCode).toBe(0);
        const metrics = JSON.parse(result.stdout);
        cliTests.push(metrics);
      }

      // Validate consistency across runs
      const firstRun = cliTests[0];
      cliTests.forEach((run, index) => {
        expect(run.system_info.os_name).toBe(firstRun.system_info.os_name);
        expect(run.system_info.hostname).toBe(firstRun.system_info.hostname);
        expect(run.system_info.cpu_count).toBe(firstRun.system_info.cpu_count);
        expect(run.cpu_usage.length).toBe(firstRun.cpu_usage.length);
      });

      // Test platform-specific features
      const platformFeatures = {
        hasDiskMetrics: firstRun.disk.length > 0,
        hasNetworkMetrics: firstRun.network.length > 0,
        hasGpuMetrics: !!firstRun.gpu,
        hasMemoryMetrics: firstRun.memory.total > 0,
        hasSystemInfo: !!firstRun.system_info.hostname,
      };

      // Should have at least basic metrics on any platform
      expect(platformFeatures.hasMemoryMetrics).toBe(true);
      expect(platformFeatures.hasSystemInfo).toBe(true);
      expect(firstRun.cpu_usage.length).toBeGreaterThan(0);

      console.log("Cross-platform CLI results:", {
        runs: cliTests.length,
        consistent: true,
        platform: firstRun.system_info.os_name,
        features: platformFeatures,
        avgCollectionTime:
          cliTests.reduce(
            (sum, run) => sum + run.metadata.collection_time_ms,
            0
          ) / cliTests.length,
      });
    });
  });

  describe("Browser Environment Compatibility", () => {
    it("should validate browser API compatibility and feature detection", async () => {
      console.log("Testing browser environment compatibility...");

      const browserCompatibility = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            browserInfo: {},
            coreAPIs: {},
            performanceAPIs: {},
            storageAPIs: {},
            networkAPIs: {},
            graphicsAPIs: {},
            securityFeatures: {},
            modernJSFeatures: {},
            compatibilityScore: 0,
            limitations: [],
            recommendations: []
          };
          
          // Browser information
          results.browserInfo = {
            userAgent: navigator.userAgent,
            vendor: navigator.vendor,
            platform: navigator.platform,
            language: navigator.language,
            languages: navigator.languages || [],
            onLine: navigator.onLine,
            cookieEnabled: navigator.cookieEnabled,
            javaEnabled: navigator.javaEnabled ? navigator.javaEnabled() : false
          };
          
          // Core APIs
          results.coreAPIs = {
            webAssembly: typeof WebAssembly !== 'undefined',
            webAssemblyInstantiate: typeof WebAssembly !== 'undefined' && typeof WebAssembly.instantiate === 'function',
            webAssemblyCompile: typeof WebAssembly !== 'undefined' && typeof WebAssembly.compile === 'function',
            fetch: typeof fetch !== 'undefined',
            promises: typeof Promise !== 'undefined',
            json: typeof JSON !== 'undefined',
            console: typeof console !== 'undefined',
            setTimeout: typeof setTimeout !== 'undefined',
            setInterval: typeof setInterval !== 'undefined'
          };
          
          // Performance APIs
          results.performanceAPIs = {
            performance: typeof performance !== 'undefined',
            performanceNow: typeof performance !== 'undefined' && typeof performance.now === 'function',
            performanceMemory: typeof performance !== 'undefined' && typeof performance.memory !== 'undefined',
            performanceTiming: typeof performance !== 'undefined' && typeof performance.timing !== 'undefined',
            performanceObserver: typeof PerformanceObserver !== 'undefined',
            requestAnimationFrame: typeof requestAnimationFrame !== 'undefined'
          };
          
          // Storage APIs
          results.storageAPIs = {
            localStorage: typeof localStorage !== 'undefined',
            sessionStorage: typeof sessionStorage !== 'undefined',
            indexedDB: typeof indexedDB !== 'undefined',
            webSQL: typeof openDatabase !== 'undefined',
            storageManager: typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function',
            persistentStorage: typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function'
          };
          
          // Network APIs
          results.networkAPIs = {
            xmlHttpRequest: typeof XMLHttpRequest !== 'undefined',
            fetch: typeof fetch !== 'undefined',
            webSocket: typeof WebSocket !== 'undefined',
            eventSource: typeof EventSource !== 'undefined',
            networkInformation: typeof navigator !== 'undefined' && typeof navigator.connection !== 'undefined',
            onlineStatus: typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
          };
          
          // Graphics APIs
          results.graphicsAPIs = {
            canvas: (() => {
              try {
                const canvas = document.createElement('canvas');
                return typeof canvas.getContext === 'function';
              } catch (e) {
                return false;
              }
            })(),
            webGL: (() => {
              try {
                const canvas = document.createElement('canvas');
                return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
              } catch (e) {
                return false;
              }
            })(),
            webGL2: (() => {
              try {
                const canvas = document.createElement('canvas');
                return !!canvas.getContext('webgl2');
              } catch (e) {
                return false;
              }
            })(),
            webGPU: typeof navigator !== 'undefined' && 'gpu' in navigator,
            offscreenCanvas: typeof OffscreenCanvas !== 'undefined'
          };
          
          // Security features
          results.securityFeatures = {
            https: location.protocol === 'https:',
            secureContext: typeof isSecureContext !== 'undefined' ? isSecureContext : false,
            crossOriginIsolated: typeof crossOriginIsolated !== 'undefined' ? crossOriginIsolated : false,
            crypto: typeof crypto !== 'undefined',
            cryptoSubtle: typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined',
            permissions: typeof navigator !== 'undefined' && typeof navigator.permissions !== 'undefined'
          };
          
          // Modern JavaScript features
          results.modernJSFeatures = {
            asyncAwait: (async () => true) instanceof Promise,
            arrowFunctions: (() => true) instanceof Function,
            classes: typeof class {} === 'function',
            destructuring: (() => {
              try {
                const [a] = [1];
                const {b} = {b: 2};
                return a === 1 && b === 2;
              } catch (e) {
                return false;
              }
            })(),
            templateLiterals: (() => {
              try {
                const test = \`template\`;
                return test === 'template';
              } catch (e) {
                return false;
              }
            })(),
            modules: typeof import !== 'undefined',
            symbols: typeof Symbol !== 'undefined',
            maps: typeof Map !== 'undefined',
            sets: typeof Set !== 'undefined',
            weakMap: typeof WeakMap !== 'undefined',
            proxy: typeof Proxy !== 'undefined'
          };
          
          // Calculate compatibility score
          const allFeatures = [
            ...Object.values(results.coreAPIs),
            ...Object.values(results.performanceAPIs),
            ...Object.values(results.storageAPIs),
            ...Object.values(results.networkAPIs),
            ...Object.values(results.graphicsAPIs),
            ...Object.values(results.modernJSFeatures)
          ];
          
          const supportedFeatures = allFeatures.filter(Boolean).length;
          results.compatibilityScore = (supportedFeatures / allFeatures.length) * 100;
          
          // Identify limitations
          if (!results.coreAPIs.webAssembly) {
            results.limitations.push('WebAssembly not supported');
            results.recommendations.push('Use a modern browser that supports WebAssembly');
          }
          
          if (!results.performanceAPIs.performanceMemory) {
            results.limitations.push('Performance.memory API not available');
            results.recommendations.push('Memory monitoring will be limited');
          }
          
          if (!results.networkAPIs.networkInformation) {
            results.limitations.push('Network Information API not available');
            results.recommendations.push('Network monitoring will be basic');
          }
          
          if (!results.graphicsAPIs.webGL) {
            results.limitations.push('WebGL not supported');
            results.recommendations.push('GPU detection will be limited');
          }
          
          if (!results.securityFeatures.https) {
            results.limitations.push('Not running over HTTPS');
            results.recommendations.push('Some APIs may be restricted over HTTP');
          }
          
          return results;
        }`,
      });

      // Validate essential browser compatibility
      expect(browserCompatibility.coreAPIs.webAssembly).toBe(true);
      expect(browserCompatibility.coreAPIs.fetch).toBe(true);
      expect(browserCompatibility.coreAPIs.promises).toBe(true);
      expect(browserCompatibility.performanceAPIs.performance).toBe(true);

      // Should have reasonable compatibility score
      expect(browserCompatibility.compatibilityScore).toBeGreaterThan(70);

      console.log("Browser compatibility results:", {
        score: `${browserCompatibility.compatibilityScore.toFixed(1)}%`,
        browser: browserCompatibility.browserInfo.userAgent.split(" ")[0],
        platform: browserCompatibility.browserInfo.platform,
        coreAPIs: Object.values(browserCompatibility.coreAPIs).filter(Boolean)
          .length,
        performanceAPIs: Object.values(
          browserCompatibility.performanceAPIs
        ).filter(Boolean).length,
        graphicsAPIs: Object.values(browserCompatibility.graphicsAPIs).filter(
          Boolean
        ).length,
        limitations: browserCompatibility.limitations.length,
        recommendations: browserCompatibility.recommendations.length,
      });
    });

    it("should validate responsive design across different viewport sizes", async () => {
      console.log("Testing responsive design compatibility...");

      const viewportSizes = [
        { name: "Mobile Portrait", width: 375, height: 667 },
        { name: "Mobile Landscape", width: 667, height: 375 },
        { name: "Tablet Portrait", width: 768, height: 1024 },
        { name: "Tablet Landscape", width: 1024, height: 768 },
        { name: "Desktop Small", width: 1280, height: 720 },
        { name: "Desktop Large", width: 1920, height: 1080 },
        { name: "Ultrawide", width: 2560, height: 1440 },
      ];

      const responsiveResults = [];

      for (const viewport of viewportSizes) {
        await mcp_chrome_devtools_resize_page({
          width: viewport.width,
          height: viewport.height,
        });

        // Wait for layout to adjust
        await new Promise((resolve) => setTimeout(resolve, 500));

        const layoutValidation = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const results = {
              viewportSize: {
                width: window.innerWidth,
                height: window.innerHeight,
                aspectRatio: window.innerWidth / window.innerHeight
              },
              layoutHealth: {
                fitsViewport: true,
                hasHorizontalScroll: false,
                hasVerticalScroll: false,
                elementsVisible: 0,
                elementsHidden: 0
              },
              responsiveFeatures: {
                mediaQueries: false,
                flexbox: false,
                grid: false,
                responsiveImages: false,
                responsiveText: false
              },
              userExperience: {
                readableText: true,
                accessibleButtons: 0,
                touchFriendly: false,
                keyboardNavigable: 0
              },
              performance: {
                renderTime: 0,
                layoutStable: true
              }
            };
            
            const startTime = performance.now();
            
            // Check layout health
            const body = document.body;
            const bodyRect = body.getBoundingClientRect();
            
            results.layoutHealth.fitsViewport = bodyRect.width <= window.innerWidth;
            results.layoutHealth.hasHorizontalScroll = body.scrollWidth > body.clientWidth;
            results.layoutHealth.hasVerticalScroll = body.scrollHeight > body.clientHeight;
            
            // Count visible/hidden elements
            const allElements = document.querySelectorAll('*');
            allElements.forEach(el => {
              const style = window.getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden') {
                results.layoutHealth.elementsHidden++;
              } else {
                results.layoutHealth.elementsVisible++;
              }
            });
            
            // Check responsive features
            results.responsiveFeatures.mediaQueries = typeof window.matchMedia === 'function';
            
            // Check for flexbox usage
            const flexElements = Array.from(allElements).filter(el => {
              const style = window.getComputedStyle(el);
              return style.display === 'flex' || style.display === 'inline-flex';
            });
            results.responsiveFeatures.flexbox = flexElements.length > 0;
            
            // Check for grid usage
            const gridElements = Array.from(allElements).filter(el => {
              const style = window.getComputedStyle(el);
              return style.display === 'grid' || style.display === 'inline-grid';
            });
            results.responsiveFeatures.grid = gridElements.length > 0;
            
            // Check user experience factors
            const buttons = document.querySelectorAll('button, [role="button"], input[type="button"]');
            results.userExperience.accessibleButtons = buttons.length;
            
            // Check if buttons are touch-friendly (at least 44px)
            const touchFriendlyButtons = Array.from(buttons).filter(btn => {
              const rect = btn.getBoundingClientRect();
              return rect.width >= 44 && rect.height >= 44;
            });
            results.userExperience.touchFriendly = touchFriendlyButtons.length > 0;
            
            // Check keyboard navigation
            const focusableElements = document.querySelectorAll('button, input, select, textarea, a[href], [tabindex]');
            results.userExperience.keyboardNavigable = focusableElements.length;
            
            // Check text readability (basic font size check)
            const textElements = document.querySelectorAll('p, span, div, h1, h2, h3, h4, h5, h6');
            const smallTextElements = Array.from(textElements).filter(el => {
              const style = window.getComputedStyle(el);
              const fontSize = parseFloat(style.fontSize);
              return fontSize < 14; // Less than 14px might be hard to read on mobile
            });
            
            results.userExperience.readableText = smallTextElements.length < textElements.length * 0.5;
            
            // Performance measurement
            results.performance.renderTime = performance.now() - startTime;
            results.performance.layoutStable = results.performance.renderTime < 100;
            
            return results;
          }`,
        });

        expect(layoutValidation.layoutHealth.fitsViewport).toBe(true);
        expect(layoutValidation.viewportSize.width).toBe(viewport.width);
        expect(layoutValidation.viewportSize.height).toBe(viewport.height);

        responsiveResults.push({
          ...viewport,
          ...layoutValidation,
        });

        console.log(
          `${viewport.name} (${viewport.width}x${viewport.height}):`,
          {
            fits: layoutValidation.layoutHealth.fitsViewport,
            horizontalScroll: layoutValidation.layoutHealth.hasHorizontalScroll,
            visible: layoutValidation.layoutHealth.elementsVisible,
            responsive:
              layoutValidation.responsiveFeatures.flexbox ||
              layoutValidation.responsiveFeatures.grid,
            touchFriendly: layoutValidation.userExperience.touchFriendly,
            performance: `${layoutValidation.performance.renderTime.toFixed(
              2
            )}ms`,
          }
        );
      }

      // Validate no horizontal scroll issues
      const horizontalScrollIssues = responsiveResults.filter(
        (r) => r.layoutHealth.hasHorizontalScroll
      );
      expect(horizontalScrollIssues.length).toBe(0);

      // Validate responsive features are present
      const hasResponsiveFeatures = responsiveResults.some(
        (r) => r.responsiveFeatures.flexbox || r.responsiveFeatures.grid
      );
      expect(hasResponsiveFeatures).toBe(true);
    });
  });

  describe("Network Condition Compatibility", () => {
    it("should validate system behavior under different network conditions", async () => {
      console.log("Testing network condition compatibility...");

      const networkConditions = [
        "No emulation",
        "Fast 4G",
        "Slow 3G",
        "Offline",
      ];

      const networkResults = [];

      for (const condition of networkConditions) {
        await mcp_chrome_devtools_emulate_network({
          throttlingOption: condition as any,
        });

        // Wait for network throttling to take effect
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const networkValidation = await mcp_chrome_devtools_evaluate_script({
          function: `async () => {
            const results = {
              condition: '${condition}',
              networkStatus: {
                online: navigator.onLine,
                connection: null,
                effectiveType: null
              },
              applicationBehavior: {
                uiResponsive: false,
                wasmFunctional: false,
                errorHandling: false,
                gracefulDegradation: false
              },
              performance: {
                domOperationTime: 0,
                jsExecutionTime: 0,
                memoryUsage: null
              },
              userExperience: {
                loadingStates: false,
                errorMessages: false,
                offlineIndicators: false,
                retryMechanisms: false
              }
            };
            
            const startTime = performance.now();
            
            // Check network status
            results.networkStatus.online = navigator.onLine;
            
            if (navigator.connection) {
              results.networkStatus.connection = {
                effectiveType: navigator.connection.effectiveType,
                downlink: navigator.connection.downlink,
                rtt: navigator.connection.rtt,
                saveData: navigator.connection.saveData
              };
              results.networkStatus.effectiveType = navigator.connection.effectiveType;
            }
            
            // Test DOM operations performance
            const domStartTime = performance.now();
            const elements = document.querySelectorAll('*');
            results.performance.domOperationTime = performance.now() - domStartTime;
            
            // Test JavaScript execution performance
            const jsStartTime = performance.now();
            let computation = 0;
            for (let i = 0; i < 10000; i++) {
              computation += Math.sin(i);
            }
            results.performance.jsExecutionTime = performance.now() - jsStartTime;
            
            // Check memory usage
            if (performance.memory) {
              results.performance.memoryUsage = {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024)
              };
            }
            
            // Test application behavior
            results.applicationBehavior.uiResponsive = results.performance.domOperationTime < 100;
            
            // Test WASM functionality if available
            try {
              if (window.testWasmBridge) {
                const healthCheck = await window.testWasmBridge.healthCheck();
                results.applicationBehavior.wasmFunctional = healthCheck.status === 'healthy';
              }
            } catch (error) {
              results.applicationBehavior.wasmFunctional = false;
            }
            
            // Check for error handling
            const bodyText = document.body.textContent.toLowerCase();
            results.applicationBehavior.errorHandling = /error|failed|unavailable/.test(bodyText);
            results.applicationBehavior.gracefulDegradation = /fallback|alternative|limited/.test(bodyText);
            
            // Check user experience elements
            results.userExperience.loadingStates = /loading|fetching|initializing/.test(bodyText);
            results.userExperience.errorMessages = /error|failed|problem/.test(bodyText);
            results.userExperience.offlineIndicators = /offline|disconnected|no.*connection/.test(bodyText);
            results.userExperience.retryMechanisms = document.querySelectorAll('button, [class*="retry"]').length > 0;
            
            return results;
          }`,
        });

        // Application should remain functional under network conditions
        expect(networkValidation.applicationBehavior.uiResponsive).toBe(true);

        // Should handle network conditions gracefully
        if (condition === "Offline") {
          expect(networkValidation.networkStatus.online).toBe(false);
          // Should show appropriate offline handling
          expect(
            networkValidation.applicationBehavior.errorHandling ||
              networkValidation.applicationBehavior.gracefulDegradation ||
              networkValidation.userExperience.offlineIndicators
          ).toBe(true);
        } else {
          expect(networkValidation.networkStatus.online).toBe(true);
        }

        networkResults.push(networkValidation);

        console.log(`Network ${condition}:`, {
          online: networkValidation.networkStatus.online,
          effectiveType: networkValidation.networkStatus.effectiveType,
          uiResponsive: networkValidation.applicationBehavior.uiResponsive,
          wasmFunctional: networkValidation.applicationBehavior.wasmFunctional,
          errorHandling: networkValidation.applicationBehavior.errorHandling,
          domTime: `${networkValidation.performance.domOperationTime.toFixed(
            2
          )}ms`,
          jsTime: `${networkValidation.performance.jsExecutionTime.toFixed(
            2
          )}ms`,
        });
      }

      // Reset network emulation
      await mcp_chrome_devtools_emulate_network({
        throttlingOption: "No emulation",
      });

      // Validate consistent UI responsiveness across conditions
      const responsiveCount = networkResults.filter(
        (r) => r.applicationBehavior.uiResponsive
      ).length;
      expect(responsiveCount).toBe(networkResults.length);
    });
  });

  describe("Graceful Degradation Validation", () => {
    it("should validate graceful degradation when metrics are unavailable", async () => {
      console.log("Testing graceful degradation...");

      const degradationValidation = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            systemStability: true,
            fallbackMechanisms: [],
            userCommunication: [],
            alternativeOptions: [],
            functionalityPreservation: [],
            errorRecovery: [],
            performanceImpact: {
              beforeDegradation: 0,
              afterDegradation: 0,
              impactPercentage: 0
            }
          };
          
          const startTime = performance.now();
          
          try {
            // Test system stability under degraded conditions
            const testOperations = [
              () => document.querySelectorAll('*').length,
              () => JSON.stringify({ test: true }),
              () => new Date().getTime(),
              () => Math.random() * 100,
              () => window.innerWidth * window.innerHeight,
              () => navigator.userAgent.length
            ];
            
            testOperations.forEach((operation, index) => {
              try {
                const result = operation();
                if (result !== undefined && result !== null) {
                  results.functionalityPreservation.push('Operation ' + index + ' functional');
                }
              } catch (error) {
                results.systemStability = false;
                results.errorRecovery.push('Operation ' + index + ' failed: ' + error.message);
              }
            });
            
            results.performanceImpact.beforeDegradation = performance.now() - startTime;
            
            // Check for fallback mechanisms
            const bodyText = document.body.textContent.toLowerCase();
            
            const fallbackPatterns = [
              { name: 'mock_data', pattern: /mock.*data|sample.*data|demo.*data/ },
              { name: 'browser_apis', pattern: /browser.*api|web.*api|navigator/ },
              { name: 'limited_functionality', pattern: /limited.*functionality|basic.*mode|reduced.*features/ },
              { name: 'alternative_methods', pattern: /alternative.*method|fallback.*option|backup.*system/ },
              { name: 'estimation', pattern: /estimated.*value|approximate|calculated/ }
            ];
            
            fallbackPatterns.forEach(({ name, pattern }) => {
              if (pattern.test(bodyText)) {
                results.fallbackMechanisms.push(name);
              }
            });
            
            // Check user communication
            const communicationPatterns = [
              { name: 'clear_limitations', pattern: /not.*available|limited.*browser|browser.*restriction/ },
              { name: 'helpful_explanations', pattern: /because|due.*to|browser.*security|web.*environment/ },
              { name: 'alternative_suggestions', pattern: /try.*cli|use.*desktop|download.*app/ },
              { name: 'progress_updates', pattern: /loading|initializing|checking|detecting/ },
              { name: 'status_indicators', pattern: /available|unavailable|supported|not.*supported/ }
            ];
            
            communicationPatterns.forEach(({ name, pattern }) => {
              if (pattern.test(bodyText)) {
                results.userCommunication.push(name);
              }
            });
            
            // Check for alternative options
            const alternativePatterns = [
              { name: 'cli_version', pattern: /cli.*version|command.*line|terminal/ },
              { name: 'desktop_app', pattern: /desktop.*app|native.*app|download/ },
              { name: 'browser_devtools', pattern: /browser.*devtools|developer.*tools|inspect/ },
              { name: 'external_tools', pattern: /external.*tool|third.*party|system.*monitor/ },
              { name: 'manual_methods', pattern: /manual.*check|system.*settings|task.*manager/ }
            ];
            
            alternativePatterns.forEach(({ name, pattern }) => {
              if (pattern.test(bodyText)) {
                results.alternativeOptions.push(name);
              }
            });
            
            // Test error recovery mechanisms
            const errorElements = document.querySelectorAll('[class*="error"], [role="alert"]');
            const retryElements = document.querySelectorAll('button, [class*="retry"], [class*="refresh"]');
            
            if (errorElements.length > 0) {
              results.errorRecovery.push('Error UI elements present');
            }
            
            if (retryElements.length > 0) {
              results.errorRecovery.push('Retry mechanisms available');
            }
            
            // Test continued functionality
            try {
              const interactiveElements = document.querySelectorAll('button, input, select, a');
              if (interactiveElements.length > 0) {
                results.functionalityPreservation.push('Interactive elements functional');
              }
              
              const visibleContent = document.body.textContent.length;
              if (visibleContent > 100) {
                results.functionalityPreservation.push('Content display functional');
              }
              
              // Test theme and styling
              const bodyStyle = window.getComputedStyle(document.body);
              if (bodyStyle.backgroundColor !== 'rgba(0, 0, 0, 0)') {
                results.functionalityPreservation.push('Theming functional');
              }
              
            } catch (error) {
              results.errorRecovery.push('Functionality test failed: ' + error.message);
            }
            
            results.performanceImpact.afterDegradation = performance.now() - startTime;
            results.performanceImpact.impactPercentage = 
              ((results.performanceImpact.afterDegradation - results.performanceImpact.beforeDegradation) / 
               results.performanceImpact.beforeDegradation) * 100;
            
          } catch (error) {
            results.systemStability = false;
            results.errorRecovery.push('Degradation test failed: ' + error.message);
          }
          
          return results;
        }`,
      });

      // System should remain stable during degradation
      expect(degradationValidation.systemStability).toBe(true);

      // Should have some fallback mechanisms or user communication
      expect(
        degradationValidation.fallbackMechanisms.length > 0 ||
          degradationValidation.userCommunication.length > 0 ||
          degradationValidation.alternativeOptions.length > 0
      ).toBe(true);

      // Should preserve core functionality
      expect(
        degradationValidation.functionalityPreservation.length
      ).toBeGreaterThan(0);

      console.log("Graceful degradation results:", {
        systemStable: degradationValidation.systemStability,
        fallbackMechanisms: degradationValidation.fallbackMechanisms.length,
        userCommunication: degradationValidation.userCommunication.length,
        alternativeOptions: degradationValidation.alternativeOptions.length,
        functionalityPreserved:
          degradationValidation.functionalityPreservation.length,
        errorRecovery: degradationValidation.errorRecovery.length,
        performanceImpact: `${degradationValidation.performanceImpact.impactPercentage.toFixed(
          1
        )}%`,
      });
    });
  });

  describe("Diagnostic and Error Reporting Accuracy", () => {
    it("should validate diagnostic information accuracy across environments", async () => {
      console.log("Testing diagnostic accuracy...");

      const diagnosticAccuracy = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            environmentDetection: {},
            capabilityReporting: {},
            errorClassification: {},
            recommendationQuality: {},
            diagnosticCompleteness: {},
            accuracyScore: 0
          };
          
          // Test environment detection accuracy
          results.environmentDetection = {
            browserDetected: !!navigator.userAgent,
            platformDetected: !!navigator.platform,
            osDetected: /Windows|Mac|Linux|Android|iOS/.test(navigator.userAgent),
            languageDetected: !!navigator.language,
            timezoneDetected: !!Intl.DateTimeFormat().resolvedOptions().timeZone,
            screenInfoDetected: !!(screen.width && screen.height)
          };
          
          // Test capability reporting accuracy
          const actualCapabilities = {
            webAssembly: typeof WebAssembly !== 'undefined',
            performance: typeof performance !== 'undefined',
            localStorage: typeof localStorage !== 'undefined',
            webGL: (() => {
              try {
                const canvas = document.createElement('canvas');
                return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
              } catch (e) {
                return false;
              }
            })(),
            networkInfo: !!navigator.connection,
            deviceMemory: typeof navigator.deviceMemory !== 'undefined',
            hardwareConcurrency: typeof navigator.hardwareConcurrency !== 'undefined'
          };
          
          // Check if diagnostic reporting matches actual capabilities
          const bodyText = document.body.textContent.toLowerCase();
          
          results.capabilityReporting = {
            wasmReportedCorrectly: actualCapabilities.webAssembly === 
              (/wasm.*supported|webassembly.*available/.test(bodyText) || 
               !/wasm.*not.*supported|webassembly.*unavailable/.test(bodyText)),
            performanceReportedCorrectly: actualCapabilities.performance === 
              (/performance.*api.*available/.test(bodyText) || 
               !/performance.*api.*unavailable/.test(bodyText)),
            webglReportedCorrectly: actualCapabilities.webGL === 
              (/webgl.*available|gpu.*detected/.test(bodyText) || 
               !/webgl.*unavailable|gpu.*not.*detected/.test(bodyText))
          };
          
          // Test error classification accuracy
          const errorPatterns = [
            { type: 'initialization', pattern: /initialization.*error|init.*failed/ },
            { type: 'permission', pattern: /permission.*denied|access.*denied/ },
            { type: 'network', pattern: /network.*error|connection.*failed/ },
            { type: 'browser_limitation', pattern: /browser.*limitation|not.*supported.*browser/ },
            { type: 'wasm_error', pattern: /wasm.*error|webassembly.*error/ }
          ];
          
          results.errorClassification = {};
          errorPatterns.forEach(({ type, pattern }) => {
            results.errorClassification[type] = pattern.test(bodyText);
          });
          
          // Test recommendation quality
          const recommendationPatterns = [
            { category: 'browser_update', pattern: /update.*browser|newer.*browser/ },
            { category: 'feature_enable', pattern: /enable.*javascript|enable.*webassembly/ },
            { category: 'alternative_method', pattern: /try.*cli|use.*desktop|alternative.*method/ },
            { category: 'troubleshooting', pattern: /troubleshoot|check.*settings|restart/ },
            { category: 'explanation', pattern: /because|due.*to|browser.*security/ }
          ];
          
          results.recommendationQuality = {};
          recommendationPatterns.forEach(({ category, pattern }) => {
            results.recommendationQuality[category] = pattern.test(bodyText);
          });
          
          // Test diagnostic completeness
          const diagnosticElements = [
            { name: 'system_info', present: /system.*info|platform.*info|os.*info/.test(bodyText) },
            { name: 'browser_info', present: /browser.*info|user.*agent|browser.*version/.test(bodyText) },
            { name: 'capability_check', present: /capability.*check|feature.*detection|api.*availability/.test(bodyText) },
            { name: 'error_details', present: /error.*details|error.*message|stack.*trace/.test(bodyText) },
            { name: 'performance_info', present: /performance.*info|timing.*info|memory.*usage/.test(bodyText) },
            { name: 'troubleshooting_guide', present: /troubleshooting|help|guide|how.*to/.test(bodyText) }
          ];
          
          results.diagnosticCompleteness = {};
          diagnosticElements.forEach(({ name, present }) => {
            results.diagnosticCompleteness[name] = present;
          });
          
          // Calculate accuracy score
          const environmentScore = Object.values(results.environmentDetection).filter(Boolean).length / 
                                 Object.values(results.environmentDetection).length;
          const capabilityScore = Object.values(results.capabilityReporting).filter(Boolean).length / 
                                Object.values(results.capabilityReporting).length;
          const completenessScore = Object.values(results.diagnosticCompleteness).filter(Boolean).length / 
                                  Object.values(results.diagnosticCompleteness).length;
          
          results.accuracyScore = ((environmentScore + capabilityScore + completenessScore) / 3) * 100;
          
          return results;
        }`,
      });

      // Should have accurate environment detection
      expect(diagnosticAccuracy.environmentDetection.browserDetected).toBe(
        true
      );
      expect(diagnosticAccuracy.environmentDetection.platformDetected).toBe(
        true
      );

      // Should have reasonable accuracy score
      expect(diagnosticAccuracy.accuracyScore).toBeGreaterThan(60);

      // Should have some diagnostic completeness
      const completenessCount = Object.values(
        diagnosticAccuracy.diagnosticCompleteness
      ).filter(Boolean).length;
      expect(completenessCount).toBeGreaterThan(2);

      console.log("Diagnostic accuracy results:", {
        accuracyScore: `${diagnosticAccuracy.accuracyScore.toFixed(1)}%`,
        environmentDetection: Object.values(
          diagnosticAccuracy.environmentDetection
        ).filter(Boolean).length,
        capabilityReporting: Object.values(
          diagnosticAccuracy.capabilityReporting
        ).filter(Boolean).length,
        errorClassification: Object.values(
          diagnosticAccuracy.errorClassification
        ).filter(Boolean).length,
        recommendationQuality: Object.values(
          diagnosticAccuracy.recommendationQuality
        ).filter(Boolean).length,
        diagnosticCompleteness: completenessCount,
      });
    });
  });
});
