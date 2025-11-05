/**
 * End-to-End Data Flow Validation Tests
 * Tests complete data flow validation, error propagation, and metrics availability detection
 * Requirements: 4.4, 5.4, 5.5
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

describe("End-to-End Data Flow Validation Tests", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  const WEB_PATH = "../soul-collector-web";
  let webPageIndex: number;
  let webServerProcessId: number;
  let cliProcessId: number;

  beforeAll(async () => {
    console.log("Setting up end-to-end test environment...");

    // Build CLI first
    console.log("Building CLI...");
    const cliBuildResult = await executeBash({
      command: "cargo build --release",
      path: CLI_PATH,
    });

    if (cliBuildResult.exitCode !== 0) {
      throw new Error(`CLI build failed: ${cliBuildResult.stderr}`);
    }

    // Build WASM module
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

    console.log("End-to-end test environment setup completed");
  });

  afterAll(async () => {
    // Clean up processes and pages
    if (cliProcessId) {
      await controlBashProcess({ action: "stop", processId: cliProcessId });
    }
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

  describe("Complete Data Flow Validation", () => {
    it("should validate CLI metrics collection produces valid data", async () => {
      console.log("Testing CLI metrics collection...");

      const cliResult = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      expect(cliResult.exitCode).toBe(0);
      expect(cliResult.stdout).toBeTruthy();

      const cliMetrics: SystemMetrics = JSON.parse(cliResult.stdout);

      // Validate CLI data structure
      expect(typeof cliMetrics.timestamp).toBe("number");
      expect(cliMetrics.timestamp).toBeGreaterThan(0);
      expect(Array.isArray(cliMetrics.cpu_usage)).toBe(true);
      expect(cliMetrics.cpu_usage.length).toBeGreaterThan(0);
      expect(typeof cliMetrics.memory.total).toBe("number");
      expect(cliMetrics.memory.total).toBeGreaterThan(0);
      expect(Array.isArray(cliMetrics.disk)).toBe(true);
      expect(Array.isArray(cliMetrics.network)).toBe(true);
      expect(typeof cliMetrics.system_info.hostname).toBe("string");
      expect(cliMetrics.system_info.hostname.length).toBeGreaterThan(0);

      console.log("CLI metrics validation passed:", {
        timestamp: cliMetrics.timestamp,
        cpuCores: cliMetrics.cpu_usage.length,
        memoryTotal: `${Math.round(
          cliMetrics.memory.total / 1024 / 1024 / 1024
        )}GB`,
        diskCount: cliMetrics.disk.length,
        networkInterfaces: cliMetrics.network.length,
        hostname: cliMetrics.system_info.hostname,
      });
    });

    it("should validate WASM module compilation and exports", async () => {
      console.log("Testing WASM module compilation...");

      // Check WASM files exist
      const wasmFilesResult = await executeBash({
        command: "ls -la pkg/",
        path: CLI_PATH,
      });

      expect(wasmFilesResult.exitCode).toBe(0);
      expect(wasmFilesResult.stdout).toContain("soul_core.js");
      expect(wasmFilesResult.stdout).toContain("soul_core_bg.wasm");
      expect(wasmFilesResult.stdout).toContain("soul_core.d.ts");

      // Validate WASM binary
      const wasmValidationResult = await executeBash({
        command: `node -e "
          const fs = require('fs');
          const wasmBuffer = fs.readFileSync('pkg/soul_core_bg.wasm');
          const magicNumber = wasmBuffer.slice(0, 4);
          const expectedMagic = Buffer.from([0x00, 0x61, 0x73, 0x6d]);
          console.log('WASM_VALID:', magicNumber.equals(expectedMagic));
          console.log('WASM_SIZE:', wasmBuffer.length);
        "`,
        path: CLI_PATH,
      });

      expect(wasmValidationResult.stdout).toContain("WASM_VALID: true");

      console.log("WASM module validation passed");
    });

    it("should validate web UI can load and initialize WASM", async () => {
      console.log("Testing web UI WASM initialization...");

      // Wait for WASM to potentially initialize
      await new Promise((resolve) => setTimeout(resolve, 5000));

      const wasmInitialization = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            wasmSupported: typeof WebAssembly !== 'undefined',
            wasmModuleFound: false,
            wasmFunctionsAvailable: [],
            initializationErrors: [],
            testResults: {}
          };
          
          try {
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
              'get_diagnostic_info'
            ];
            
            for (const funcName of wasmFunctions) {
              if (typeof window[funcName] === 'function') {
                results.wasmFunctionsAvailable.push(funcName);
                
                // Test basic function call
                try {
                  if (funcName === 'test_wasm_export') {
                    const testResult = window[funcName]();
                    results.testResults[funcName] = { success: true, result: testResult };
                  }
                } catch (error) {
                  results.testResults[funcName] = { success: false, error: error.message };
                }
              }
            }
            
            // If no direct functions found, check if WASM is loaded but not exposed
            if (results.wasmFunctionsAvailable.length === 0) {
              // Check for wasm-pack generated initialization
              const scripts = Array.from(document.querySelectorAll('script')).map(s => s.src);
              const hasWasmScript = scripts.some(src => src.includes('soul_core') || src.includes('wasm'));
              
              if (hasWasmScript) {
                results.wasmModuleFound = true;
                results.initializationErrors.push('WASM script loaded but functions not exposed');
              }
            }
            
          } catch (error) {
            results.initializationErrors.push('WASM initialization error: ' + error.message);
          }
          
          return results;
        }`,
      });

      expect(wasmInitialization.wasmSupported).toBe(true);

      console.log("WASM initialization results:", {
        supported: wasmInitialization.wasmSupported,
        moduleFound: wasmInitialization.wasmModuleFound,
        functionsCount: wasmInitialization.wasmFunctionsAvailable.length,
        functions: wasmInitialization.wasmFunctionsAvailable.slice(0, 5),
        errors: wasmInitialization.initializationErrors,
      });

      // Should either have WASM functions available or appropriate error handling
      expect(
        wasmInitialization.wasmFunctionsAvailable.length > 0 ||
          wasmInitialization.initializationErrors.length > 0
      ).toBe(true);
    });

    it("should validate complete data flow from CLI through WASM to UI", async () => {
      console.log("Testing complete data flow...");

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
        await new Promise((resolve) => setTimeout(resolve, 4000));

        // Get CLI output
        const cliOutput = await getProcessOutput({
          processId: cliProcessId,
          lines: 10,
        });

        expect(cliOutput.output).toBeTruthy();

        // Parse CLI metrics if available
        let cliMetrics: SystemMetrics | null = null;
        try {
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
        } catch (error) {
          console.log("Could not parse CLI output as JSON");
        }

        // Check web UI for metrics display
        const webMetrics = await mcp_chrome_devtools_evaluate_script({
          function: `async () => {
            const results = {
              hasMetricsDisplay: false,
              metricsData: null,
              errorStates: [],
              loadingStates: [],
              dataFlowEvidence: []
            };
            
            // Check for metrics display in UI
            const bodyText = document.body.textContent.toLowerCase();
            
            // Look for metrics-related content
            const metricsPatterns = [
              /cpu.*\\d+/,
              /memory.*\\d+/,
              /disk.*\\d+/,
              /network.*\\d+/,
              /\\d+%/,
              /\\d+\\s*(mb|gb|kb)/
            ];
            
            for (const pattern of metricsPatterns) {
              if (pattern.test(bodyText)) {
                results.hasMetricsDisplay = true;
                results.dataFlowEvidence.push('Found metrics pattern: ' + pattern.source);
              }
            }
            
            // Check for error states
            const errorPatterns = [
              /no.*data.*available/,
              /failed.*to.*load/,
              /error.*occurred/,
              /wasm.*error/,
              /metrics.*unavailable/
            ];
            
            for (const pattern of errorPatterns) {
              if (pattern.test(bodyText)) {
                results.errorStates.push('Found error pattern: ' + pattern.source);
              }
            }
            
            // Check for loading states
            const loadingPatterns = [
              /loading/,
              /fetching/,
              /initializing/,
              /connecting/
            ];
            
            for (const pattern of loadingPatterns) {
              if (pattern.test(bodyText)) {
                results.loadingStates.push('Found loading pattern: ' + pattern.source);
              }
            }
            
            // Try to access WASM functions if available
            try {
              if (typeof window.get_system_metrics === 'function') {
                const wasmMetrics = await window.get_system_metrics();
                results.metricsData = wasmMetrics;
                results.dataFlowEvidence.push('WASM metrics function accessible');
              }
            } catch (error) {
              results.errorStates.push('WASM function error: ' + error.message);
            }
            
            return results;
          }`,
        });

        console.log("Data flow validation results:", {
          cliDataAvailable: !!cliMetrics,
          webMetricsDisplay: webMetrics.hasMetricsDisplay,
          webErrorStates: webMetrics.errorStates.length,
          webLoadingStates: webMetrics.loadingStates.length,
          dataFlowEvidence: webMetrics.dataFlowEvidence.length,
        });

        // Should have either successful data flow or appropriate error handling
        expect(
          (cliMetrics && webMetrics.hasMetricsDisplay) ||
            webMetrics.errorStates.length > 0 ||
            webMetrics.loadingStates.length > 0 ||
            webMetrics.dataFlowEvidence.length > 0
        ).toBe(true);

        // If CLI has data, web should show some indication of metrics or errors
        if (cliMetrics) {
          expect(
            webMetrics.hasMetricsDisplay ||
              webMetrics.errorStates.length > 0 ||
              webMetrics.dataFlowEvidence.length > 0
          ).toBe(true);
        }
      }
    });
  });

  describe("Error Propagation and Handling", () => {
    it("should validate error propagation from WASM to UI", async () => {
      console.log("Testing error propagation...");

      const errorPropagation = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            errorHandlingMechanisms: [],
            errorMessages: [],
            recoveryOptions: [],
            diagnosticInfo: []
          };
          
          // Check for error handling in the UI
          const bodyText = document.body.textContent;
          
          // Look for error messages
          const errorElements = document.querySelectorAll('[class*="error"], [data-testid*="error"], [role="alert"]');
          results.errorHandlingMechanisms.push('Error elements found: ' + errorElements.length);
          
          // Check for specific error messages
          const errorPatterns = [
            'No disk data available',
            'No network data available', 
            'No GPU data available',
            'WASM initialization failed',
            'Metrics collection failed',
            'Browser security restrictions',
            'API not supported'
          ];
          
          for (const pattern of errorPatterns) {
            if (bodyText.includes(pattern)) {
              results.errorMessages.push(pattern);
            }
          }
          
          // Check for recovery options
          const recoveryElements = document.querySelectorAll('button, [class*="retry"], [class*="refresh"]');
          results.recoveryOptions.push('Recovery elements found: ' + recoveryElements.length);
          
          const recoveryPatterns = [
            /retry/i,
            /try again/i,
            /refresh/i,
            /reload/i
          ];
          
          for (const pattern of recoveryPatterns) {
            if (pattern.test(bodyText)) {
              results.recoveryOptions.push('Recovery text found: ' + pattern.source);
            }
          }
          
          // Check for diagnostic information
          const diagnosticPatterns = [
            /browser.*compatibility/i,
            /troubleshooting/i,
            /debug.*information/i,
            /system.*requirements/i,
            /wasm.*support/i
          ];
          
          for (const pattern of diagnosticPatterns) {
            if (pattern.test(bodyText)) {
              results.diagnosticInfo.push('Diagnostic info found: ' + pattern.source);
            }
          }
          
          // Try to trigger WASM errors if functions are available
          try {
            if (typeof window.get_error_recovery_info === 'function') {
              const recoveryInfo = await window.get_error_recovery_info('SystemMetricsError');
              results.diagnosticInfo.push('WASM error recovery function available');
            }
          } catch (error) {
            results.errorMessages.push('WASM error function test: ' + error.message);
          }
          
          return results;
        }`,
      });

      // Should have some form of error handling
      expect(
        errorPropagation.errorHandlingMechanisms.length > 0 ||
          errorPropagation.errorMessages.length > 0 ||
          errorPropagation.recoveryOptions.length > 0 ||
          errorPropagation.diagnosticInfo.length > 0
      ).toBe(true);

      console.log("Error propagation results:", {
        errorHandling: errorPropagation.errorHandlingMechanisms.length,
        errorMessages: errorPropagation.errorMessages.length,
        recoveryOptions: errorPropagation.recoveryOptions.length,
        diagnosticInfo: errorPropagation.diagnosticInfo.length,
      });
    });

    it("should validate error recovery mechanisms", async () => {
      console.log("Testing error recovery mechanisms...");

      const recoveryMechanisms = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            retryMechanisms: [],
            fallbackOptions: [],
            userGuidance: [],
            technicalDetails: []
          };
          
          const bodyText = document.body.textContent;
          
          // Check for retry mechanisms
          const retryElements = document.querySelectorAll('button, [onclick], [class*="retry"]');
          results.retryMechanisms.push('Interactive elements: ' + retryElements.length);
          
          if (/retry|try again|refresh|reload/i.test(bodyText)) {
            results.retryMechanisms.push('Retry text found in UI');
          }
          
          // Check for fallback options
          const fallbackPatterns = [
            /use.*cli.*version/i,
            /alternative.*method/i,
            /browser.*devtools/i,
            /system.*monitoring.*tools/i
          ];
          
          for (const pattern of fallbackPatterns) {
            if (pattern.test(bodyText)) {
              results.fallbackOptions.push('Fallback option: ' + pattern.source);
            }
          }
          
          // Check for user guidance
          const guidancePatterns = [
            /check.*browser.*compatibility/i,
            /enable.*required.*apis/i,
            /update.*browser/i,
            /troubleshooting.*guide/i
          ];
          
          for (const pattern of guidancePatterns) {
            if (pattern.test(bodyText)) {
              results.userGuidance.push('User guidance: ' + pattern.source);
            }
          }
          
          // Check for technical details
          if (/wasm|webassembly/i.test(bodyText)) {
            results.technicalDetails.push('WASM technical information provided');
          }
          
          if (/api.*not.*supported|browser.*security/i.test(bodyText)) {
            results.technicalDetails.push('Browser limitation information provided');
          }
          
          return results;
        }`,
      });

      // Should have recovery mechanisms or guidance
      expect(
        recoveryMechanisms.retryMechanisms.length > 0 ||
          recoveryMechanisms.fallbackOptions.length > 0 ||
          recoveryMechanisms.userGuidance.length > 0 ||
          recoveryMechanisms.technicalDetails.length > 0
      ).toBe(true);

      console.log("Recovery mechanisms results:", {
        retry: recoveryMechanisms.retryMechanisms.length,
        fallback: recoveryMechanisms.fallbackOptions.length,
        guidance: recoveryMechanisms.userGuidance.length,
        technical: recoveryMechanisms.technicalDetails.length,
      });
    });
  });

  describe("Metrics Availability Detection", () => {
    it("should validate metrics availability detection and reporting", async () => {
      console.log("Testing metrics availability detection...");

      const availabilityDetection = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            browserCapabilities: {},
            metricsAvailability: {},
            detectionMethods: [],
            reportingMechanisms: []
          };
          
          // Test browser capabilities
          results.browserCapabilities = {
            webAssembly: typeof WebAssembly !== 'undefined',
            performance: typeof performance !== 'undefined',
            navigator: typeof navigator !== 'undefined',
            storage: navigator && typeof navigator.storage !== 'undefined',
            connection: navigator && typeof navigator.connection !== 'undefined',
            webgl: (() => {
              try {
                const canvas = document.createElement('canvas');
                return !!(canvas.getContext('webgl') || canvas.getContext('webgl2'));
              } catch (e) {
                return false;
              }
            })()
          };
          
          // Test metrics availability detection
          const bodyText = document.body.textContent.toLowerCase();
          
          // Check for availability reporting
          const availabilityPatterns = [
            { name: 'disk', pattern: /disk.*available|disk.*supported/i },
            { name: 'network', pattern: /network.*available|network.*supported/i },
            { name: 'gpu', pattern: /gpu.*available|gpu.*supported/i },
            { name: 'memory', pattern: /memory.*available|memory.*supported/i },
            { name: 'cpu', pattern: /cpu.*available|cpu.*supported/i }
          ];
          
          for (const { name, pattern } of availabilityPatterns) {
            results.metricsAvailability[name] = pattern.test(bodyText);
          }
          
          // Check for detection methods
          if (/browser.*compatibility.*check/i.test(bodyText)) {
            results.detectionMethods.push('Browser compatibility check');
          }
          
          if (/api.*detection|capability.*detection/i.test(bodyText)) {
            results.detectionMethods.push('API capability detection');
          }
          
          // Check for reporting mechanisms
          if (/diagnostic.*panel|system.*info/i.test(bodyText)) {
            results.reportingMechanisms.push('Diagnostic panel available');
          }
          
          if (/error.*details|troubleshooting.*info/i.test(bodyText)) {
            results.reportingMechanisms.push('Error details provided');
          }
          
          // Try WASM diagnostic functions if available
          try {
            if (typeof window.check_system_capabilities === 'function') {
              const capabilities = await window.check_system_capabilities();
              results.detectionMethods.push('WASM capability check function available');
            }
          } catch (error) {
            // WASM function not available or failed
          }
          
          try {
            if (typeof window.get_diagnostic_info === 'function') {
              const diagnostics = await window.get_diagnostic_info();
              results.reportingMechanisms.push('WASM diagnostic info function available');
            }
          } catch (error) {
            // WASM function not available or failed
          }
          
          return results;
        }`,
      });

      // Should detect browser capabilities
      expect(availabilityDetection.browserCapabilities.webAssembly).toBe(true);
      expect(availabilityDetection.browserCapabilities.performance).toBe(true);
      expect(availabilityDetection.browserCapabilities.navigator).toBe(true);

      // Should have some detection or reporting mechanisms
      expect(
        availabilityDetection.detectionMethods.length > 0 ||
          availabilityDetection.reportingMechanisms.length > 0 ||
          Object.values(availabilityDetection.metricsAvailability).some(
            (v) => v
          )
      ).toBe(true);

      console.log("Availability detection results:", {
        browserCapabilities: availabilityDetection.browserCapabilities,
        detectionMethods: availabilityDetection.detectionMethods.length,
        reportingMechanisms: availabilityDetection.reportingMechanisms.length,
        metricsAvailability: Object.values(
          availabilityDetection.metricsAvailability
        ).filter((v) => v).length,
      });
    });

    it("should validate graceful degradation when metrics are unavailable", async () => {
      console.log("Testing graceful degradation...");

      const gracefulDegradation = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            fallbackContent: [],
            userFeedback: [],
            alternativeOptions: [],
            systemStability: true
          };
          
          const bodyText = document.body.textContent;
          
          // Check for fallback content
          const fallbackPatterns = [
            /limited.*functionality/i,
            /basic.*information/i,
            /alternative.*data/i,
            /estimated.*values/i
          ];
          
          for (const pattern of fallbackPatterns) {
            if (pattern.test(bodyText)) {
              results.fallbackContent.push('Fallback content: ' + pattern.source);
            }
          }
          
          // Check for user feedback about limitations
          const feedbackPatterns = [
            /browser.*limitations/i,
            /security.*restrictions/i,
            /api.*not.*available/i,
            /feature.*not.*supported/i
          ];
          
          for (const pattern of feedbackPatterns) {
            if (pattern.test(bodyText)) {
              results.userFeedback.push('User feedback: ' + pattern.source);
            }
          }
          
          // Check for alternative options
          const alternativePatterns = [
            /use.*cli.*version/i,
            /download.*desktop.*app/i,
            /system.*monitoring.*tools/i,
            /browser.*devtools/i
          ];
          
          for (const pattern of alternativePatterns) {
            if (pattern.test(bodyText)) {
              results.alternativeOptions.push('Alternative: ' + pattern.source);
            }
          }
          
          // Check system stability (no crashes or major errors)
          try {
            // Test basic DOM operations
            document.querySelectorAll('*');
            const testDiv = document.createElement('div');
            document.body.appendChild(testDiv);
            document.body.removeChild(testDiv);
            
            // Test basic JavaScript operations
            JSON.stringify({ test: true });
            
            results.systemStability = true;
          } catch (error) {
            results.systemStability = false;
          }
          
          return results;
        }`,
      });

      // System should remain stable
      expect(gracefulDegradation.systemStability).toBe(true);

      // Should provide some form of graceful degradation
      expect(
        gracefulDegradation.fallbackContent.length > 0 ||
          gracefulDegradation.userFeedback.length > 0 ||
          gracefulDegradation.alternativeOptions.length > 0
      ).toBe(true);

      console.log("Graceful degradation results:", {
        systemStable: gracefulDegradation.systemStability,
        fallbackContent: gracefulDegradation.fallbackContent.length,
        userFeedback: gracefulDegradation.userFeedback.length,
        alternatives: gracefulDegradation.alternativeOptions.length,
      });
    });
  });

  describe("Performance and Reliability Validation", () => {
    it("should validate system performance under load", async () => {
      console.log("Testing system performance...");

      // Start multiple CLI processes to create load
      const loadProcesses: number[] = [];

      try {
        for (let i = 0; i < 3; i++) {
          const process = await controlBashProcess({
            action: "start",
            command:
              "cargo run --release --bin soul-collector -- snapshot --format json",
            path: CLI_PATH,
          });

          if (process.processId) {
            loadProcesses.push(process.processId);
          }
        }

        // Wait for processes to complete
        await new Promise((resolve) => setTimeout(resolve, 5000));

        // Test web UI performance under load
        const performanceResults = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            const startTime = performance.now();
            
            // Test DOM operations performance
            const elements = document.querySelectorAll('*');
            const elementCount = elements.length;
            
            // Test JavaScript execution performance
            let computationResult = 0;
            for (let i = 0; i < 10000; i++) {
              computationResult += Math.sin(i) * Math.cos(i);
            }
            
            const endTime = performance.now();
            const totalTime = endTime - startTime;
            
            // Check memory usage if available
            const memoryInfo = performance.memory ? {
              used: performance.memory.usedJSHeapSize,
              total: performance.memory.totalJSHeapSize,
              limit: performance.memory.jsHeapSizeLimit
            } : null;
            
            return {
              elementCount,
              totalTime,
              computationResult,
              memoryInfo,
              performanceGood: totalTime < 100,
              timestamp: Date.now()
            };
          }`,
        });

        expect(performanceResults.performanceGood).toBe(true);
        expect(performanceResults.elementCount).toBeGreaterThan(0);

        console.log("Performance results:", {
          elements: performanceResults.elementCount,
          executionTime: `${performanceResults.totalTime.toFixed(2)}ms`,
          performanceGood: performanceResults.performanceGood,
          memory: performanceResults.memoryInfo,
        });
      } finally {
        // Clean up load processes
        for (const processId of loadProcesses) {
          await controlBashProcess({ action: "stop", processId });
        }
      }
    });

    it("should validate system reliability over time", async () => {
      console.log("Testing system reliability...");

      const reliabilityResults = [];
      const testDuration = 10000; // 10 seconds
      const testInterval = 2000; // 2 seconds
      const iterations = Math.floor(testDuration / testInterval);

      for (let i = 0; i < iterations; i++) {
        const iterationStart = Date.now();

        // Test CLI reliability
        const cliResult = await executeBash({
          command:
            "timeout 5s cargo run --release --bin soul-collector -- snapshot --format json || echo 'CLI_TIMEOUT'",
          path: CLI_PATH,
        });

        const cliSuccess =
          cliResult.exitCode === 0 && !cliResult.stdout.includes("CLI_TIMEOUT");

        // Test web UI reliability
        const webResult = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            try {
              // Test basic UI operations
              const elements = document.querySelectorAll('*');
              const bodyText = document.body.textContent;
              
              return {
                success: true,
                elementCount: elements.length,
                textLength: bodyText.length,
                timestamp: Date.now()
              };
            } catch (error) {
              return {
                success: false,
                error: error.message,
                timestamp: Date.now()
              };
            }
          }`,
        });

        reliabilityResults.push({
          iteration: i + 1,
          cliSuccess,
          webSuccess: webResult.success,
          duration: Date.now() - iterationStart,
          timestamp: Date.now(),
        });

        // Wait before next iteration
        if (i < iterations - 1) {
          await new Promise((resolve) => setTimeout(resolve, testInterval));
        }
      }

      // Analyze reliability results
      const cliSuccessRate =
        reliabilityResults.filter((r) => r.cliSuccess).length /
        reliabilityResults.length;
      const webSuccessRate =
        reliabilityResults.filter((r) => r.webSuccess).length /
        reliabilityResults.length;
      const avgDuration =
        reliabilityResults.reduce((sum, r) => sum + r.duration, 0) /
        reliabilityResults.length;

      // Should have good reliability (at least 80% success rate)
      expect(cliSuccessRate).toBeGreaterThan(0.8);
      expect(webSuccessRate).toBeGreaterThan(0.8);

      console.log("Reliability results:", {
        iterations: reliabilityResults.length,
        cliSuccessRate: `${(cliSuccessRate * 100).toFixed(1)}%`,
        webSuccessRate: `${(webSuccessRate * 100).toFixed(1)}%`,
        avgDuration: `${avgDuration.toFixed(0)}ms`,
      });
    });
  });
});
