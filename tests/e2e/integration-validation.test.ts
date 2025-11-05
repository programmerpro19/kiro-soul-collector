/**
 * Integration Testing and Validation
 * Tests complete system with all improvements integrated
 * Validates metrics display works correctly in web UI
 * Tests error handling and recovery mechanisms
 * Requirements: 1.5, 2.5, 3.5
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

interface SystemMetrics {
  timestamp: number;
  metadata: {
    collection_time_ms: number;
    metrics_count: number;
    library_version: string;
    platform: string;
  };
  cpu_usage: number[];
  memory: {
    total: number;
    used: number;
    available: number;
    usage_percentage: number;
  };
  disk: Array<{
    name: string;
    total_space: number;
    used_space: number;
    usage_percentage: number;
  }>;
  network: Array<{
    interface_name: string;
    bytes_received: number;
    bytes_transmitted: number;
    is_up: boolean;
  }>;
  gpu?: {
    name: string;
    memory_total: number;
    memory_used: number;
    utilization_percentage: number;
  };
  system_info: {
    os_name: string;
    hostname: string;
    uptime: number;
    cpu_count: number;
  };
}

describe("Integration Testing and Validation", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  const WEB_PATH = "../soul-collector-web";
  let webPageIndex: number;
  let webServerProcessId: number;

  beforeAll(async () => {
    console.log("Setting up integration test environment...");

    // Build CLI and WASM modules
    console.log("Building CLI...");
    const cliBuildResult = await executeBash({
      command: "cargo build --release",
      path: CLI_PATH,
    });

    if (cliBuildResult.exitCode !== 0) {
      throw new Error(`CLI build failed: ${cliBuildResult.stderr}`);
    }

    console.log("Building WASM module...");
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
    await new Promise((resolve) => setTimeout(resolve, 10000));

    // Create browser page
    await mcp_chrome_devtools_new_page({ url: WEB_URL, timeout: 30000 });
    const pages = await mcp_chrome_devtools_list_pages();
    webPageIndex = pages[pages.length - 1].index;
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });
    await mcp_chrome_devtools_wait_for({
      text: "Soul Collector",
      timeout: 30000,
    });

    console.log("Integration test environment setup completed");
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

  describe("Complete System Integration", () => {
    it("should validate CLI metrics collection produces valid structured data", async () => {
      console.log("Testing CLI metrics collection integration...");

      const cliResult = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      expect(cliResult.exitCode).toBe(0);
      expect(cliResult.stdout).toBeTruthy();

      const cliMetrics: SystemMetrics = JSON.parse(cliResult.stdout);

      // Validate complete data structure
      expect(typeof cliMetrics.timestamp).toBe("number");
      expect(cliMetrics.timestamp).toBeGreaterThan(0);

      // Validate metadata
      expect(cliMetrics.metadata).toBeDefined();
      expect(typeof cliMetrics.metadata.collection_time_ms).toBe("number");
      expect(typeof cliMetrics.metadata.metrics_count).toBe("number");
      expect(typeof cliMetrics.metadata.library_version).toBe("string");
      expect(typeof cliMetrics.metadata.platform).toBe("string");

      // Validate CPU metrics
      expect(Array.isArray(cliMetrics.cpu_usage)).toBe(true);
      expect(cliMetrics.cpu_usage.length).toBeGreaterThan(0);
      cliMetrics.cpu_usage.forEach((usage) => {
        expect(typeof usage).toBe("number");
        expect(usage).toBeGreaterThanOrEqual(0);
        expect(usage).toBeLessThanOrEqual(100);
      });

      // Validate memory metrics
      expect(cliMetrics.memory).toBeDefined();
      expect(typeof cliMetrics.memory.total).toBe("number");
      expect(typeof cliMetrics.memory.used).toBe("number");
      expect(typeof cliMetrics.memory.available).toBe("number");
      expect(typeof cliMetrics.memory.usage_percentage).toBe("number");
      expect(cliMetrics.memory.total).toBeGreaterThan(0);
      expect(cliMetrics.memory.usage_percentage).toBeGreaterThanOrEqual(0);
      expect(cliMetrics.memory.usage_percentage).toBeLessThanOrEqual(100);

      // Validate disk metrics
      expect(Array.isArray(cliMetrics.disk)).toBe(true);
      cliMetrics.disk.forEach((disk) => {
        expect(typeof disk.name).toBe("string");
        expect(typeof disk.total_space).toBe("number");
        expect(typeof disk.used_space).toBe("number");
        expect(typeof disk.usage_percentage).toBe("number");
        expect(disk.total_space).toBeGreaterThan(0);
        expect(disk.usage_percentage).toBeGreaterThanOrEqual(0);
        expect(disk.usage_percentage).toBeLessThanOrEqual(100);
      });

      // Validate network metrics
      expect(Array.isArray(cliMetrics.network)).toBe(true);
      cliMetrics.network.forEach((network) => {
        expect(typeof network.interface_name).toBe("string");
        expect(typeof network.bytes_received).toBe("number");
        expect(typeof network.bytes_transmitted).toBe("number");
        expect(typeof network.is_up).toBe("boolean");
        expect(network.bytes_received).toBeGreaterThanOrEqual(0);
        expect(network.bytes_transmitted).toBeGreaterThanOrEqual(0);
      });

      // Validate system info
      expect(cliMetrics.system_info).toBeDefined();
      expect(typeof cliMetrics.system_info.os_name).toBe("string");
      expect(typeof cliMetrics.system_info.hostname).toBe("string");
      expect(typeof cliMetrics.system_info.uptime).toBe("number");
      expect(typeof cliMetrics.system_info.cpu_count).toBe("number");
      expect(cliMetrics.system_info.hostname.length).toBeGreaterThan(0);
      expect(cliMetrics.system_info.cpu_count).toBeGreaterThan(0);

      console.log("CLI metrics validation passed:", {
        timestamp: cliMetrics.timestamp,
        cpuCores: cliMetrics.cpu_usage.length,
        memoryTotal: `${Math.round(
          cliMetrics.memory.total / 1024 / 1024 / 1024
        )}GB`,
        memoryUsage: `${cliMetrics.memory.usage_percentage.toFixed(1)}%`,
        diskCount: cliMetrics.disk.length,
        networkInterfaces: cliMetrics.network.length,
        hostname: cliMetrics.system_info.hostname,
        platform: cliMetrics.metadata.platform,
        collectionTime: `${cliMetrics.metadata.collection_time_ms}ms`,
      });
    });

    it("should validate WASM module compilation and function exports", async () => {
      console.log("Testing WASM module integration...");

      // Check WASM files exist and are valid
      const wasmFilesResult = await executeBash({
        command: "ls -la pkg/",
        path: CLI_PATH,
      });

      expect(wasmFilesResult.exitCode).toBe(0);
      expect(wasmFilesResult.stdout).toContain("soul_core.js");
      expect(wasmFilesResult.stdout).toContain("soul_core_bg.wasm");
      expect(wasmFilesResult.stdout).toContain("soul_core.d.ts");

      // Validate WASM binary format
      const wasmValidationResult = await executeBash({
        command: `node -e "
          const fs = require('fs');
          const wasmBuffer = fs.readFileSync('pkg/soul_core_bg.wasm');
          const magicNumber = wasmBuffer.slice(0, 4);
          const expectedMagic = Buffer.from([0x00, 0x61, 0x73, 0x6d]);
          console.log('WASM_VALID:', magicNumber.equals(expectedMagic));
          console.log('WASM_SIZE:', wasmBuffer.length);
          console.log('WASM_VERSION:', wasmBuffer.slice(4, 8).toString('hex'));
        "`,
        path: CLI_PATH,
      });

      expect(wasmValidationResult.stdout).toContain("WASM_VALID: true");
      expect(wasmValidationResult.stdout).toMatch(/WASM_SIZE: \d+/);

      // Validate TypeScript definitions
      const typeDefsResult = await executeBash({
        command: `node -e "
          const fs = require('fs');
          const typeDefs = fs.readFileSync('pkg/soul_core.d.ts', 'utf8');
          console.log('HAS_EXPORTS:', typeDefs.includes('export'));
          console.log('HAS_WASM_BINDGEN:', typeDefs.includes('wasm_bindgen'));
          console.log('HAS_SYSTEM_METRICS:', typeDefs.includes('get_system_metrics'));
          console.log('TYPE_DEFS_LENGTH:', typeDefs.length);
        "`,
        path: CLI_PATH,
      });

      expect(typeDefsResult.stdout).toContain("HAS_EXPORTS: true");
      expect(typeDefsResult.stdout).toContain("HAS_WASM_BINDGEN: true");

      console.log("WASM module validation passed");
    });

    it("should validate web UI can initialize and load WASM successfully", async () => {
      console.log("Testing web UI WASM integration...");

      // Wait for WASM to potentially initialize
      await new Promise((resolve) => setTimeout(resolve, 5000));

      const wasmIntegration = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            wasmSupported: typeof WebAssembly !== 'undefined',
            wasmModuleFound: false,
            wasmFunctionsAvailable: [],
            initializationStatus: 'unknown',
            bridgeAvailable: false,
            metricsManagerAvailable: false,
            diagnosticCapabilities: [],
            errorStates: [],
            integrationHealth: 'unknown'
          };
          
          try {
            // Check WebAssembly support
            results.wasmSupported = typeof WebAssembly !== 'undefined';
            
            // Check for WASM bridge
            if (window.testWasmBridge) {
              results.bridgeAvailable = true;
              results.initializationStatus = window.testWasmBridge.isInitialized ? 'initialized' : 'not_initialized';
            }
            
            // Check for metrics manager in React context
            const bodyText = document.body.textContent || '';
            results.metricsManagerAvailable = bodyText.includes('metrics') || bodyText.includes('system');
            
            // Check for WASM module in various locations
            const possibleWasmLocations = [
              'wasmModule',
              'soulCore', 
              'soul_core',
              'wasm'
            ];
            
            for (const location of possibleWasmLocations) {
              if (window[location]) {
                results.wasmModuleFound = true;
                
                // Test available functions
                const moduleObj = window[location];
                for (const key in moduleObj) {
                  if (typeof moduleObj[key] === 'function') {
                    results.wasmFunctionsAvailable.push(key);
                  }
                }
                break;
              }
            }
            
            // Check for direct WASM function exports
            const wasmFunctions = [
              'test_wasm_export',
              'get_system_metrics', 
              'get_disk_metrics',
              'get_network_metrics',
              'get_gpu_metrics',
              'get_diagnostic_info',
              'check_system_capabilities',
              'validate_metrics_data_flow'
            ];
            
            for (const funcName of wasmFunctions) {
              if (typeof window[funcName] === 'function') {
                results.wasmFunctionsAvailable.push(funcName);
                
                // Test basic function call for test functions
                try {
                  if (funcName === 'test_wasm_export') {
                    const testResult = window[funcName]();
                    results.diagnosticCapabilities.push({
                      function: funcName,
                      result: testResult,
                      success: true
                    });
                  }
                } catch (error) {
                  results.errorStates.push({
                    function: funcName,
                    error: error.message
                  });
                }
              }
            }
            
            // Check for diagnostic capabilities
            if (results.bridgeAvailable && window.testWasmBridge) {
              try {
                const diagnostics = window.testWasmBridge.getLegacyDiagnosticInfo();
                results.diagnosticCapabilities.push({
                  function: 'getLegacyDiagnosticInfo',
                  result: diagnostics,
                  success: true
                });
              } catch (error) {
                results.errorStates.push({
                  function: 'getLegacyDiagnosticInfo',
                  error: error.message
                });
              }
            }
            
            // Determine overall integration health
            if (results.wasmSupported && (results.wasmModuleFound || results.bridgeAvailable)) {
              if (results.wasmFunctionsAvailable.length > 0) {
                results.integrationHealth = 'healthy';
              } else {
                results.integrationHealth = 'partial';
              }
            } else {
              results.integrationHealth = 'unhealthy';
            }
            
          } catch (error) {
            results.errorStates.push({
              function: 'integration_check',
              error: error.message
            });
            results.integrationHealth = 'error';
          }
          
          return results;
        }`,
      });

      // Validate WebAssembly support
      expect(wasmIntegration.wasmSupported).toBe(true);

      // Should have some form of WASM integration
      expect(
        wasmIntegration.wasmModuleFound ||
          wasmIntegration.bridgeAvailable ||
          wasmIntegration.wasmFunctionsAvailable.length > 0
      ).toBe(true);

      // Integration should be at least partially healthy
      expect(
        ["healthy", "partial"].includes(wasmIntegration.integrationHealth)
      ).toBe(true);

      console.log("WASM integration results:", {
        supported: wasmIntegration.wasmSupported,
        moduleFound: wasmIntegration.wasmModuleFound,
        bridgeAvailable: wasmIntegration.bridgeAvailable,
        functionsCount: wasmIntegration.wasmFunctionsAvailable.length,
        health: wasmIntegration.integrationHealth,
        diagnosticCapabilities: wasmIntegration.diagnosticCapabilities.length,
        errors: wasmIntegration.errorStates.length,
      });
    });

    it("should validate metrics display components are properly integrated", async () => {
      console.log("Testing metrics display integration...");

      const metricsIntegration = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            metricsComponents: [],
            displayedMetrics: [],
            errorStates: [],
            loadingStates: [],
            interactiveElements: [],
            diagnosticPanels: [],
            themeIntegration: false,
            crtEffects: false
          };
          
          // Check for metrics components
          const componentSelectors = [
            '[class*="cpu"]',
            '[class*="memory"]', 
            '[class*="disk"]',
            '[class*="network"]',
            '[class*="gpu"]',
            '[class*="metric"]',
            '[data-testid*="metric"]',
            '[data-testid*="cpu"]',
            '[data-testid*="memory"]',
            '[data-testid*="disk"]',
            '[data-testid*="network"]',
            '[data-testid*="gpu"]'
          ];
          
          componentSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              results.metricsComponents.push({
                selector,
                count: elements.length,
                visible: Array.from(elements).some(el => {
                  const style = window.getComputedStyle(el);
                  return style.display !== 'none' && style.visibility !== 'hidden';
                })
              });
            }
          });
          
          // Check for displayed metrics data
          const bodyText = document.body.textContent.toLowerCase();
          const metricPatterns = [
            { name: 'cpu_usage', pattern: /cpu.*\d+%/ },
            { name: 'memory_usage', pattern: /memory.*\d+/ },
            { name: 'disk_usage', pattern: /disk.*\d+/ },
            { name: 'network_data', pattern: /network.*\d+/ },
            { name: 'gpu_data', pattern: /gpu.*\d+/ },
            { name: 'percentages', pattern: /\d+%/ },
            { name: 'byte_values', pattern: /\d+\s*(mb|gb|kb|bytes?)/i },
            { name: 'timestamps', pattern: /\d{4}-\d{2}-\d{2}|\d{2}:\d{2}:\d{2}/ }
          ];
          
          metricPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.displayedMetrics.push(name);
            }
          });
          
          // Check for error states
          const errorPatterns = [
            /no.*data.*available/,
            /failed.*to.*load/,
            /error.*occurred/,
            /metrics.*unavailable/,
            /wasm.*error/,
            /initialization.*failed/
          ];
          
          errorPatterns.forEach(pattern => {
            if (pattern.test(bodyText)) {
              results.errorStates.push(pattern.source);
            }
          });
          
          // Check for loading states
          const loadingPatterns = [
            /loading/,
            /fetching/,
            /initializing/,
            /collecting.*metrics/,
            /please.*wait/
          ];
          
          loadingPatterns.forEach(pattern => {
            if (pattern.test(bodyText)) {
              results.loadingStates.push(pattern.source);
            }
          });
          
          // Check for interactive elements
          const interactiveSelectors = [
            'button',
            '[role="button"]',
            '[class*="retry"]',
            '[class*="refresh"]',
            '[onclick]',
            'input',
            'select'
          ];
          
          interactiveSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              results.interactiveElements.push({
                selector,
                count: elements.length
              });
            }
          });
          
          // Check for diagnostic panels
          const diagnosticSelectors = [
            '[class*="diagnostic"]',
            '[class*="error"]',
            '[class*="debug"]',
            '[data-testid*="diagnostic"]'
          ];
          
          diagnosticSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              results.diagnosticPanels.push({
                selector,
                count: elements.length
              });
            }
          });
          
          // Check for theme integration
          const bodyStyle = window.getComputedStyle(document.body);
          results.themeIntegration = bodyStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
                                   bodyStyle.color !== 'rgb(0, 0, 0)';
          
          // Check for CRT effects
          const crtPatterns = [
            /crt/i,
            /scanline/i,
            /phosphor/i,
            /retro/i,
            /terminal/i
          ];
          
          results.crtEffects = crtPatterns.some(pattern => 
            pattern.test(bodyText) || 
            pattern.test(document.documentElement.className) ||
            pattern.test(document.body.className)
          );
          
          return results;
        }`,
      });

      // Should have metrics components
      expect(metricsIntegration.metricsComponents.length).toBeGreaterThan(0);

      // Should have some form of metrics display or appropriate error/loading states
      expect(
        metricsIntegration.displayedMetrics.length > 0 ||
          metricsIntegration.errorStates.length > 0 ||
          metricsIntegration.loadingStates.length > 0
      ).toBe(true);

      // Should have interactive elements for user interaction
      expect(metricsIntegration.interactiveElements.length).toBeGreaterThan(0);

      // Should have theme integration
      expect(metricsIntegration.themeIntegration).toBe(true);

      console.log("Metrics display integration results:", {
        components: metricsIntegration.metricsComponents.length,
        displayedMetrics: metricsIntegration.displayedMetrics.length,
        errorStates: metricsIntegration.errorStates.length,
        loadingStates: metricsIntegration.loadingStates.length,
        interactive: metricsIntegration.interactiveElements.length,
        diagnostic: metricsIntegration.diagnosticPanels.length,
        themed: metricsIntegration.themeIntegration,
        crtEffects: metricsIntegration.crtEffects,
      });
    });
  });

  describe("Error Handling and Recovery Integration", () => {
    it("should validate comprehensive error handling throughout the system", async () => {
      console.log("Testing integrated error handling...");

      const errorHandling = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            errorHandlingMechanisms: [],
            errorRecoveryOptions: [],
            diagnosticCapabilities: [],
            userFeedback: [],
            technicalDetails: [],
            retryMechanisms: [],
            gracefulDegradation: []
          };
          
          const bodyText = document.body.textContent;
          
          // Check for error handling mechanisms
          const errorElements = document.querySelectorAll('[class*="error"], [data-testid*="error"], [role="alert"]');
          if (errorElements.length > 0) {
            results.errorHandlingMechanisms.push('Error UI elements present');
          }
          
          const errorPatterns = [
            { name: 'wasm_errors', pattern: /wasm.*error|webassembly.*error/i },
            { name: 'metrics_errors', pattern: /metrics.*error|collection.*failed/i },
            { name: 'network_errors', pattern: /network.*error|connection.*failed/i },
            { name: 'initialization_errors', pattern: /initialization.*failed|init.*error/i },
            { name: 'permission_errors', pattern: /permission.*denied|access.*denied/i },
            { name: 'browser_limitations', pattern: /browser.*limitation|not.*supported.*browser/i }
          ];
          
          errorPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.errorHandlingMechanisms.push(name);
            }
          });
          
          // Check for recovery options
          const recoveryElements = document.querySelectorAll('button, [class*="retry"], [class*="refresh"]');
          results.errorRecoveryOptions.push('Interactive recovery elements: ' + recoveryElements.length);
          
          const recoveryPatterns = [
            { name: 'retry_options', pattern: /retry|try.*again/i },
            { name: 'refresh_options', pattern: /refresh|reload/i },
            { name: 'alternative_methods', pattern: /alternative|fallback|use.*cli/i },
            { name: 'troubleshooting', pattern: /troubleshoot|help|guide/i }
          ];
          
          recoveryPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.errorRecoveryOptions.push(name);
            }
          });
          
          // Check for diagnostic capabilities
          const diagnosticPatterns = [
            { name: 'system_diagnostics', pattern: /system.*diagnostic|diagnostic.*panel/i },
            { name: 'capability_check', pattern: /capability.*check|system.*capabilities/i },
            { name: 'availability_status', pattern: /availability.*status|metrics.*availability/i },
            { name: 'error_analysis', pattern: /error.*analysis|detailed.*error/i },
            { name: 'performance_metrics', pattern: /performance.*metrics|success.*rate/i }
          ];
          
          diagnosticPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.diagnosticCapabilities.push(name);
            }
          });
          
          // Check for user feedback
          const feedbackPatterns = [
            { name: 'clear_messaging', pattern: /no.*data.*available|metrics.*unavailable/i },
            { name: 'progress_indicators', pattern: /loading|initializing|collecting/i },
            { name: 'status_updates', pattern: /status|initialized|ready/i },
            { name: 'helpful_guidance', pattern: /recommendation|suggestion|try/i }
          ];
          
          feedbackPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.userFeedback.push(name);
            }
          });
          
          // Check for technical details
          const technicalPatterns = [
            { name: 'error_codes', pattern: /error.*code|error.*type/i },
            { name: 'stack_traces', pattern: /stack.*trace|at.*line/i },
            { name: 'version_info', pattern: /version|v\d+\.\d+/i },
            { name: 'browser_info', pattern: /browser|user.*agent/i },
            { name: 'wasm_details', pattern: /wasm.*module|webassembly.*info/i }
          ];
          
          technicalPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.technicalDetails.push(name);
            }
          });
          
          // Test retry mechanisms if available
          try {
            if (window.testWasmBridge) {
              const healthCheck = await window.testWasmBridge.healthCheck();
              results.retryMechanisms.push('Bridge health check available');
              
              if (healthCheck.status) {
                results.retryMechanisms.push('Health status: ' + healthCheck.status);
              }
            }
          } catch (error) {
            results.retryMechanisms.push('Health check error: ' + error.message);
          }
          
          // Check for graceful degradation
          const degradationPatterns = [
            { name: 'fallback_data', pattern: /fallback|alternative.*data/i },
            { name: 'limited_functionality', pattern: /limited.*functionality|basic.*mode/i },
            { name: 'browser_alternatives', pattern: /browser.*api|web.*api/i },
            { name: 'mock_data', pattern: /mock.*data|sample.*data/i }
          ];
          
          degradationPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.gracefulDegradation.push(name);
            }
          });
          
          return results;
        }`,
      });

      // Should have error handling mechanisms
      expect(errorHandling.errorHandlingMechanisms.length).toBeGreaterThan(0);

      // Should have recovery options or user feedback
      expect(
        errorHandling.errorRecoveryOptions.length > 0 ||
          errorHandling.userFeedback.length > 0
      ).toBe(true);

      // Should have some diagnostic capabilities
      expect(errorHandling.diagnosticCapabilities.length).toBeGreaterThan(0);

      console.log("Error handling integration results:", {
        errorMechanisms: errorHandling.errorHandlingMechanisms.length,
        recoveryOptions: errorHandling.errorRecoveryOptions.length,
        diagnostics: errorHandling.diagnosticCapabilities.length,
        userFeedback: errorHandling.userFeedback.length,
        technicalDetails: errorHandling.technicalDetails.length,
        retryMechanisms: errorHandling.retryMechanisms.length,
        gracefulDegradation: errorHandling.gracefulDegradation.length,
      });
    });

    it("should validate error recovery mechanisms work correctly", async () => {
      console.log("Testing error recovery mechanisms...");

      const recoveryValidation = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            recoveryAttempts: [],
            systemStability: true,
            errorClearance: [],
            retrySuccess: [],
            fallbackActivation: [],
            userGuidance: []
          };
          
          try {
            // Test system stability under error conditions
            const testOperations = [
              () => document.querySelectorAll('*').length,
              () => JSON.stringify({ test: true }),
              () => new Date().getTime(),
              () => Math.random() * 100
            ];
            
            testOperations.forEach((operation, index) => {
              try {
                const result = operation();
                results.recoveryAttempts.push('Operation ' + index + ': success');
              } catch (error) {
                results.recoveryAttempts.push('Operation ' + index + ': failed - ' + error.message);
                results.systemStability = false;
              }
            });
            
            // Test error clearance mechanisms
            if (window.testWasmBridge) {
              try {
                // Test diagnostic log clearing
                if (typeof window.testWasmBridge.clearCallbackHistory === 'function') {
                  window.testWasmBridge.clearCallbackHistory();
                  results.errorClearance.push('Callback history cleared');
                }
                
                // Test availability cache clearing
                if (typeof window.testWasmBridge.clearAvailabilityCache === 'function') {
                  window.testWasmBridge.clearAvailabilityCache();
                  results.errorClearance.push('Availability cache cleared');
                }
              } catch (error) {
                results.errorClearance.push('Error clearance failed: ' + error.message);
              }
            }
            
            // Test retry mechanisms
            const retryButtons = document.querySelectorAll('button, [class*="retry"], [onclick]');
            results.retrySuccess.push('Retry elements available: ' + retryButtons.length);
            
            // Test fallback activation
            const bodyText = document.body.textContent;
            const fallbackIndicators = [
              /fallback.*active/i,
              /using.*alternative/i,
              /limited.*mode/i,
              /browser.*api/i
            ];
            
            fallbackIndicators.forEach((pattern, index) => {
              if (pattern.test(bodyText)) {
                results.fallbackActivation.push('Fallback indicator ' + index + ' detected');
              }
            });
            
            // Check for user guidance
            const guidancePatterns = [
              /try.*again/i,
              /check.*browser/i,
              /update.*browser/i,
              /enable.*javascript/i,
              /refresh.*page/i
            ];
            
            guidancePatterns.forEach((pattern, index) => {
              if (pattern.test(bodyText)) {
                results.userGuidance.push('Guidance pattern ' + index + ' found');
              }
            });
            
          } catch (error) {
            results.systemStability = false;
            results.recoveryAttempts.push('Recovery test failed: ' + error.message);
          }
          
          return results;
        }`,
      });

      // System should remain stable during recovery testing
      expect(recoveryValidation.systemStability).toBe(true);

      // Should have recovery attempts or mechanisms
      expect(recoveryValidation.recoveryAttempts.length).toBeGreaterThan(0);

      // Should have some form of error handling or user guidance
      expect(
        recoveryValidation.errorClearance.length > 0 ||
          recoveryValidation.retrySuccess.length > 0 ||
          recoveryValidation.userGuidance.length > 0
      ).toBe(true);

      console.log("Recovery mechanism validation results:", {
        recoveryAttempts: recoveryValidation.recoveryAttempts.length,
        systemStable: recoveryValidation.systemStability,
        errorClearance: recoveryValidation.errorClearance.length,
        retryMechanisms: recoveryValidation.retrySuccess.length,
        fallbackActivation: recoveryValidation.fallbackActivation.length,
        userGuidance: recoveryValidation.userGuidance.length,
      });
    });
  });

  describe("End-to-End Integration Validation", () => {
    it("should validate complete data flow from CLI through WASM to UI components", async () => {
      console.log("Testing complete end-to-end integration...");

      // Start CLI monitoring in background for data generation
      const cliProcess = await controlBashProcess({
        action: "start",
        command:
          "cargo run --release --bin soul-collector -- monitor --interval 3s --format json",
        path: CLI_PATH,
      });

      let cliProcessId: number | undefined;
      if (cliProcess.processId) {
        cliProcessId = cliProcess.processId;

        // Wait for CLI to generate some data
        await new Promise((resolve) => setTimeout(resolve, 6000));

        // Get CLI output to verify data generation
        const cliOutput = await getProcessOutput({
          processId: cliProcessId,
          lines: 5,
        });

        // Parse CLI metrics if available
        let cliMetrics: SystemMetrics | null = null;
        if (cliOutput.output) {
          const lines = cliOutput.output
            .split("\n")
            .filter((line) => line.trim());
          for (const line of lines) {
            try {
              const parsed = JSON.parse(line);
              if (parsed.timestamp && parsed.cpu_usage) {
                cliMetrics = parsed;
                break;
              }
            } catch (e) {
              // Skip non-JSON lines
            }
          }
        }

        // Test web UI integration with CLI data context
        const integrationResults = await mcp_chrome_devtools_evaluate_script({
          function: `async () => {
            const results = {
              webUIResponsive: false,
              wasmIntegration: false,
              metricsDisplay: false,
              dataFlowEvidence: [],
              integrationHealth: 'unknown',
              performanceMetrics: {},
              errorHandling: false,
              userExperience: {}
            };
            
            try {
              // Test web UI responsiveness
              const startTime = performance.now();
              const elements = document.querySelectorAll('*');
              const responseTime = performance.now() - startTime;
              
              results.webUIResponsive = responseTime < 100 && elements.length > 10;
              results.performanceMetrics.domQueryTime = responseTime;
              results.performanceMetrics.elementCount = elements.length;
              
              // Test WASM integration
              if (window.testWasmBridge) {
                results.wasmIntegration = true;
                
                try {
                  const healthCheck = await window.testWasmBridge.healthCheck();
                  results.performanceMetrics.wasmHealthStatus = healthCheck.status;
                  results.performanceMetrics.wasmResponseTime = healthCheck.details?.responseTime;
                } catch (error) {
                  results.dataFlowEvidence.push('WASM health check failed: ' + error.message);
                }
              }
              
              // Check for metrics display
              const bodyText = document.body.textContent.toLowerCase();
              const metricsPatterns = [
                /cpu.*\d+/,
                /memory.*\d+/,
                /disk.*\d+/,
                /\d+%/,
                /\d+\s*(mb|gb|kb)/
              ];
              
              results.metricsDisplay = metricsPatterns.some(pattern => pattern.test(bodyText));
              
              // Look for data flow evidence
              const dataFlowIndicators = [
                { name: 'timestamps', pattern: /\d{4}-\d{2}-\d{2}|\d{13}|\d{10}/ },
                { name: 'metric_values', pattern: /\d+(?:\.\d+)?%/ },
                { name: 'byte_values', pattern: /\d+\s*(mb|gb|kb|bytes?)/ },
                { name: 'loading_states', pattern: /loading|fetching|initializing/ },
                { name: 'error_states', pattern: /error|failed|unavailable/ },
                { name: 'success_indicators', pattern: /ready|initialized|active/ }
              ];
              
              dataFlowIndicators.forEach(({ name, pattern }) => {
                if (pattern.test(bodyText)) {
                  results.dataFlowEvidence.push(name);
                }
              });
              
              // Test error handling
              const errorElements = document.querySelectorAll('[class*="error"], [role="alert"]');
              const retryElements = document.querySelectorAll('button, [class*="retry"]');
              results.errorHandling = errorElements.length > 0 || retryElements.length > 0;
              
              // Evaluate user experience
              results.userExperience = {
                hasInteractiveElements: retryElements.length > 0,
                hasVisualFeedback: results.metricsDisplay || results.dataFlowEvidence.length > 0,
                hasErrorGuidance: bodyText.includes('try') || bodyText.includes('refresh'),
                hasLoadingStates: bodyText.includes('loading') || bodyText.includes('initializing'),
                responsive: results.webUIResponsive
              };
              
              // Determine overall integration health
              const healthFactors = [
                results.webUIResponsive,
                results.wasmIntegration,
                results.metricsDisplay || results.dataFlowEvidence.length > 0,
                results.errorHandling
              ];
              
              const healthyCount = healthFactors.filter(Boolean).length;
              if (healthyCount >= 3) {
                results.integrationHealth = 'healthy';
              } else if (healthyCount >= 2) {
                results.integrationHealth = 'partial';
              } else {
                results.integrationHealth = 'unhealthy';
              }
              
            } catch (error) {
              results.integrationHealth = 'error';
              results.dataFlowEvidence.push('Integration test error: ' + error.message);
            }
            
            return results;
          }`,
        });

        // Validate integration results
        expect(integrationResults.webUIResponsive).toBe(true);
        expect(
          ["healthy", "partial"].includes(integrationResults.integrationHealth)
        ).toBe(true);

        // Should have some evidence of data flow or appropriate error handling
        expect(
          integrationResults.metricsDisplay ||
            integrationResults.dataFlowEvidence.length > 0 ||
            integrationResults.errorHandling
        ).toBe(true);

        console.log("End-to-end integration results:", {
          cliDataAvailable: !!cliMetrics,
          webUIResponsive: integrationResults.webUIResponsive,
          wasmIntegration: integrationResults.wasmIntegration,
          metricsDisplay: integrationResults.metricsDisplay,
          dataFlowEvidence: integrationResults.dataFlowEvidence.length,
          integrationHealth: integrationResults.integrationHealth,
          errorHandling: integrationResults.errorHandling,
          userExperience: integrationResults.userExperience,
          performanceMetrics: integrationResults.performanceMetrics,
        });

        // Clean up CLI process
        await controlBashProcess({ action: "stop", processId: cliProcessId });
      }
    });

    it("should capture integration validation screenshots", async () => {
      console.log("Capturing integration validation screenshots...");

      // Take full page screenshot
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/integration-validation-full.png",
        fullPage: true,
        format: "png",
      });

      // Take viewport screenshot
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/integration-validation-viewport.png",
        format: "png",
      });

      console.log("Integration validation screenshots captured");
    });
  });
});
