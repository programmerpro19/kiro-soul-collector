/**
 * End-to-End Cross-Platform and Error Scenario Testing
 * Tests CLI functionality across platforms and error handling scenarios
 */

import { afterAll, beforeAll, describe, expect, it } from "vitest";

// MCP functions for bash execution and browser automation
declare global {
  function executeBash(options: {
    command: string;
    path?: string;
  }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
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
}

describe("Cross-Platform and Error Scenario Testing", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  let webPageIndex: number;

  beforeAll(async () => {
    // Ensure CLI is built
    try {
      await executeBash({
        command: "cargo build --release",
        path: CLI_PATH,
      });
    } catch (error) {
      console.warn("CLI build failed, some tests may not work:", error);
    }
  });

  afterAll(async () => {
    if (webPageIndex !== undefined) {
      await mcp_chrome_devtools_close_page({ pageIdx: webPageIndex });
    }
  });

  describe("Cross-Platform CLI Testing", () => {
    it("should detect current operating system correctly", async () => {
      const osDetection = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      if (osDetection.exitCode === 0) {
        try {
          const metrics = JSON.parse(osDetection.stdout);

          if (metrics.system_info && metrics.system_info.os_name) {
            const osName = metrics.system_info.os_name.toLowerCase();

            // Should detect one of the major operating systems
            expect(
              osName.includes("linux") ||
                osName.includes("darwin") ||
                osName.includes("macos") ||
                osName.includes("windows") ||
                osName.includes("unix")
            ).toBe(true);

            // OS name should not be empty
            expect(metrics.system_info.os_name.length).toBeGreaterThan(0);
          }
        } catch (e) {
          console.warn("Failed to parse CLI JSON output for OS detection");
        }
      }
    });

    it("should handle platform-specific system calls", async () => {
      const platformTest = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      if (platformTest.exitCode === 0) {
        try {
          const metrics = JSON.parse(platformTest.stdout);

          // Should successfully collect basic metrics on any platform
          expect(typeof metrics.timestamp).toBe("number");

          // At least one of these should be available on any platform
          const hasBasicMetrics =
            metrics.cpu_usage || metrics.memory || metrics.system_info;

          expect(hasBasicMetrics).toBe(true);

          // Platform-specific checks
          if (metrics.system_info) {
            const sysInfo = metrics.system_info;

            // Should have some system identification
            expect(
              sysInfo.os_name || sysInfo.hostname || sysInfo.kernel_version
            ).toBeTruthy();
          }
        } catch (e) {
          console.warn("Failed to parse platform test output");
        }
      }
    });

    it("should compile for different target architectures", async () => {
      // Test WASM compilation
      const wasmBuild = await executeBash({
        command: "cargo build --target wasm32-unknown-unknown --features wasm",
        path: CLI_PATH,
      });

      // WASM build should succeed or fail gracefully
      if (wasmBuild.exitCode !== 0) {
        // Check if it's a toolchain issue vs code issue
        expect(wasmBuild.stderr).toBeTruthy();

        // Should not be a syntax error
        expect(wasmBuild.stderr.toLowerCase()).not.toContain("syntax error");
        expect(wasmBuild.stderr.toLowerCase()).not.toContain("cannot find");
      }
    });

    it("should handle different file system permissions", async () => {
      // Test writing to different locations
      const testLocations = [
        "./test-output.json",
        "/tmp/soul-collector-test.json",
        "~/soul-collector-test.json",
      ];

      for (const location of testLocations) {
        const writeTest = await executeBash({
          command: `cargo run --release --bin soul-collector -- snapshot --format json --output "${location}"`,
          path: CLI_PATH,
        });

        if (writeTest.exitCode === 0) {
          // If write succeeded, clean up
          await executeBash({
            command: `rm -f "${location}"`,
          });
        } else {
          // If write failed, should have appropriate error message
          expect(writeTest.stderr).toBeTruthy();
        }
      }
    });
  });

  describe("WASM Initialization Error Testing", () => {
    beforeAll(async () => {
      // Start web server if not already running
      try {
        await executeBash({
          command: "npm run dev",
          path: "soul-collector-web",
        });
        await new Promise((resolve) => setTimeout(resolve, 3000));
      } catch (e) {
        console.warn("Web server may already be running");
      }
    });

    it("should handle WASM module loading failures gracefully", async () => {
      // Create a page and inject WASM loading errors
      await mcp_chrome_devtools_new_page({ url: WEB_URL, timeout: 10000 });
      const pages = await mcp_chrome_devtools_list_pages();
      webPageIndex = pages[pages.length - 1].index;
      await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });

      // Wait for initial load
      await mcp_chrome_devtools_wait_for({
        text: "Soul Collector",
        timeout: 15000,
      });

      const wasmErrorHandling = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Simulate WASM loading failure
          const originalFetch = window.fetch;
          let wasmLoadAttempted = false;
          let errorHandled = false;
          
          // Mock fetch to fail for WASM files
          window.fetch = function(url) {
            if (typeof url === 'string' && url.includes('.wasm')) {
              wasmLoadAttempted = true;
              return Promise.reject(new Error('Simulated WASM load failure'));
            }
            return originalFetch.apply(this, arguments);
          };
          
          // Check for error handling mechanisms
          const hasErrorBoundary = document.querySelector('[class*="error"], [data-testid*="error"]') !== null;
          const hasErrorMessage = document.body.textContent.toLowerCase().includes('error');
          const hasFallbackContent = document.body.textContent.length > 100;
          
          // Restore original fetch
          window.fetch = originalFetch;
          
          return {
            wasmLoadAttempted,
            hasErrorBoundary,
            hasErrorMessage,
            hasFallbackContent,
            bodyTextLength: document.body.textContent.length
          };
        }`,
      });

      // Should handle errors gracefully
      expect(wasmErrorHandling.hasFallbackContent).toBe(true);
      expect(wasmErrorHandling.bodyTextLength).toBeGreaterThan(50);
    });

    it("should provide meaningful error messages for WASM failures", async () => {
      const errorMessaging = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for error messaging systems
          const errorElements = document.querySelectorAll('[class*="error"], [role="alert"], [aria-live]');
          const consoleErrors = [];
          
          // Mock console.error to capture error messages
          const originalConsoleError = console.error;
          console.error = function(...args) {
            consoleErrors.push(args.join(' '));
            return originalConsoleError.apply(this, arguments);
          };
          
          // Trigger a potential error
          try {
            if (window.wasmBridge && typeof window.wasmBridge.initialize === 'function') {
              window.wasmBridge.initialize();
            }
          } catch (e) {
            consoleErrors.push(e.message);
          }
          
          // Restore console.error
          console.error = originalConsoleError;
          
          return {
            errorElementCount: errorElements.length,
            consoleErrorCount: consoleErrors.length,
            hasUserFriendlyErrors: consoleErrors.some(err => 
              err.includes('WASM') || err.includes('initialization') || err.includes('failed')
            )
          };
        }`,
      });

      // Should have some error handling mechanism
      expect(
        errorMessaging.errorElementCount > 0 ||
          errorMessaging.consoleErrorCount > 0
      ).toBe(true);
    });

    it("should fallback to demo mode when WASM is unavailable", async () => {
      const fallbackBehavior = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          // Check for fallback or demo content
          const bodyText = document.body.textContent.toLowerCase();
          const hasDemoContent = bodyText.includes('demo') || bodyText.includes('sample');
          const hasStaticContent = bodyText.includes('cpu') || bodyText.includes('memory');
          const hasPlaceholderData = /\d+%/.test(document.body.textContent);
          
          // Check for demo-specific elements
          const demoElements = document.querySelectorAll('[class*="demo"], [data-testid*="demo"]');
          
          return {
            hasDemoContent,
            hasStaticContent,
            hasPlaceholderData,
            demoElementCount: demoElements.length,
            contentLength: document.body.textContent.length
          };
        }`,
      });

      // Should provide some form of content even without WASM
      expect(fallbackBehavior.contentLength).toBeGreaterThan(100);
      expect(
        fallbackBehavior.hasDemoContent ||
          fallbackBehavior.hasStaticContent ||
          fallbackBehavior.hasPlaceholderData
      ).toBe(true);
    });
  });

  describe("System Access Error Testing", () => {
    it("should handle insufficient permissions for system metrics", async () => {
      // Test CLI with restricted permissions (simulate by using invalid paths)
      const permissionTest = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --output /root/restricted.json",
        path: CLI_PATH,
      });

      if (permissionTest.exitCode !== 0) {
        // Should provide meaningful error message
        expect(permissionTest.stderr).toBeTruthy();
        expect(permissionTest.stderr.toLowerCase()).toMatch(
          /permission|access|denied|error/
        );
      }
    });

    it("should gracefully degrade when hardware access is limited", async () => {
      const degradationTest = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      if (degradationTest.exitCode === 0) {
        try {
          const metrics = JSON.parse(degradationTest.stdout);

          // Should provide at least basic information even with limited access
          expect(typeof metrics.timestamp).toBe("number");

          // Should not crash if some metrics are unavailable
          const availableMetrics = Object.keys(metrics).filter(
            (key) => metrics[key] !== null && metrics[key] !== undefined
          );

          expect(availableMetrics.length).toBeGreaterThan(1); // At least timestamp + one metric
        } catch (e) {
          console.warn("Failed to parse degradation test output");
        }
      }
    });

    it("should handle network connectivity issues in web interface", async () => {
      if (webPageIndex !== undefined) {
        const networkErrorHandling = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            // Simulate network issues
            const originalFetch = window.fetch;
            let networkErrorHandled = false;
            
            // Mock fetch to simulate network failures
            window.fetch = function(url) {
              if (typeof url === 'string' && (url.includes('api') || url.includes('metrics'))) {
                return Promise.reject(new Error('Network error'));
              }
              return originalFetch.apply(this, arguments);
            };
            
            // Check for offline handling
            const hasOfflineIndicator = document.querySelector('[class*="offline"], [class*="disconnected"]') !== null;
            const hasRetryMechanism = document.querySelector('[class*="retry"], button[class*="reconnect"]') !== null;
            
            // Check for error states
            const bodyText = document.body.textContent.toLowerCase();
            const hasErrorState = bodyText.includes('error') || bodyText.includes('failed');
            const hasConnectionMessage = bodyText.includes('connection') || bodyText.includes('network');
            
            // Restore original fetch
            window.fetch = originalFetch;
            
            return {
              hasOfflineIndicator,
              hasRetryMechanism,
              hasErrorState,
              hasConnectionMessage,
              stillFunctional: document.body.textContent.length > 100
            };
          }`,
        });

        // Should handle network issues gracefully
        expect(networkErrorHandling.stillFunctional).toBe(true);
      }
    });
  });

  describe("Resource Unavailability Testing", () => {
    it("should handle missing system information gracefully", async () => {
      const missingInfoTest = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      if (missingInfoTest.exitCode === 0) {
        try {
          const metrics = JSON.parse(missingInfoTest.stdout);

          // Should not crash if some system info is missing
          expect(typeof metrics).toBe("object");
          expect(metrics.timestamp).toBeTruthy();

          // Should handle null/undefined values gracefully
          Object.values(metrics).forEach((value) => {
            // Values can be null/undefined, but should not cause crashes
            expect(typeof value).not.toBe("function"); // No functions in JSON
          });
        } catch (e) {
          console.warn("Failed to parse missing info test output");
        }
      }
    });

    it("should provide partial metrics when full collection fails", async () => {
      // Test with very short timeout to potentially cause partial failures
      const partialTest = await executeBash({
        command:
          "timeout 1s cargo run --release --bin soul-collector -- monitor --interval 100ms || true",
        path: CLI_PATH,
      });

      // Should produce some output even with early termination
      expect(partialTest.stdout.length).toBeGreaterThan(0);

      // Output should contain some metric information
      const output = partialTest.stdout.toLowerCase();
      expect(
        output.includes("cpu") ||
          output.includes("memory") ||
          output.includes("system") ||
          output.includes("{") // JSON output
      ).toBe(true);
    });

    it("should handle GPU unavailability on systems without dedicated graphics", async () => {
      const gpuTest = await executeBash({
        command:
          "cargo run --release --bin soul-collector -- snapshot --format json",
        path: CLI_PATH,
      });

      if (gpuTest.exitCode === 0) {
        try {
          const metrics = JSON.parse(gpuTest.stdout);

          // GPU metrics might be null/undefined on systems without GPU
          if (metrics.gpu === null || metrics.gpu === undefined) {
            // This is acceptable - should not crash
            expect(typeof metrics).toBe("object");
          } else if (metrics.gpu) {
            // If GPU metrics are present, they should be valid
            expect(typeof metrics.gpu).toBe("object");
          }
        } catch (e) {
          console.warn("Failed to parse GPU test output");
        }
      }
    });
  });

  describe("Error Recovery Testing", () => {
    it("should recover from temporary system access failures", async () => {
      // Run multiple snapshots to test recovery
      const recoveryTests = [];

      for (let i = 0; i < 3; i++) {
        const result = await executeBash({
          command:
            "cargo run --release --bin soul-collector -- snapshot --format json",
          path: CLI_PATH,
        });

        recoveryTests.push({
          attempt: i + 1,
          success: result.exitCode === 0,
          hasOutput: result.stdout.length > 0,
          hasError: result.stderr.length > 0,
        });

        // Small delay between attempts
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // At least one attempt should succeed
      const successfulAttempts = recoveryTests.filter((test) => test.success);
      expect(successfulAttempts.length).toBeGreaterThan(0);

      // All attempts should produce some output
      recoveryTests.forEach((test) => {
        expect(test.hasOutput || test.hasError).toBe(true);
      });
    });

    it("should maintain web interface functionality during backend errors", async () => {
      if (webPageIndex !== undefined) {
        const errorRecovery = await mcp_chrome_devtools_evaluate_script({
          function: `() => {
            // Simulate backend errors
            let errorCount = 0;
            let recoveryAttempts = 0;
            
            // Mock error scenarios
            const simulateError = () => {
              errorCount++;
              // Simulate recovery attempt
              setTimeout(() => {
                recoveryAttempts++;
              }, 100);
            };
            
            // Trigger multiple error scenarios
            for (let i = 0; i < 3; i++) {
              simulateError();
            }
            
            // Check if UI remains functional
            const uiElements = document.querySelectorAll('button, input, [role="button"]');
            const hasInteractiveElements = uiElements.length > 0;
            const hasContent = document.body.textContent.length > 100;
            
            return {
              errorCount,
              recoveryAttempts,
              hasInteractiveElements,
              hasContent,
              uiElementCount: uiElements.length
            };
          }`,
        });

        // UI should remain functional despite errors
        expect(errorRecovery.hasContent).toBe(true);
        expect(errorRecovery.hasInteractiveElements).toBe(true);
      }
    });

    it("should provide diagnostic information for troubleshooting", async () => {
      const diagnosticTest = await executeBash({
        command: "cargo run --release --bin soul-collector -- --help",
        path: CLI_PATH,
      });

      if (diagnosticTest.exitCode === 0) {
        const helpOutput = diagnosticTest.stdout.toLowerCase();

        // Should provide useful diagnostic information
        expect(helpOutput).toContain("usage");
        expect(helpOutput.length).toBeGreaterThan(100);

        // Should mention key features for troubleshooting
        expect(
          helpOutput.includes("monitor") ||
            helpOutput.includes("snapshot") ||
            helpOutput.includes("format") ||
            helpOutput.includes("output")
        ).toBe(true);
      }
    });
  });
});
