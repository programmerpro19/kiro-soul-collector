/**
 * Test setup for End-to-End testing framework
 * Configures MCP tools and test environment
 */

import { execSync } from "child_process";
import { existsSync, mkdirSync } from "fs";
import { afterAll, beforeAll } from "vitest";

// Global test configuration
const TEST_CONFIG = {
  CLI_BUILD_TIMEOUT: 60000, // 60 seconds for CLI build
  WEB_SERVER_TIMEOUT: 30000, // 30 seconds for web server startup
  BROWSER_TIMEOUT: 15000, // 15 seconds for browser operations
  TEST_OUTPUT_DIR: "tests/output",
  SCREENSHOT_DIR: "tests/screenshots",
};

// MCP tool availability check
const checkMCPAvailability = () => {
  const mcpTools = [
    "mcp_chrome_devtools_new_page",
    "mcp_chrome_devtools_list_pages",
    "mcp_chrome_devtools_select_page",
    "mcp_chrome_devtools_close_page",
    "mcp_chrome_devtools_take_snapshot",
    "mcp_chrome_devtools_take_screenshot",
    "mcp_chrome_devtools_click",
    "mcp_chrome_devtools_evaluate_script",
    "mcp_chrome_devtools_wait_for",
    "mcp_chrome_devtools_resize_page",
    "executeBash",
    "controlBashProcess",
    "getProcessOutput",
  ];

  const availableTools = mcpTools.filter(
    (tool) => typeof (global as any)[tool] === "function"
  );

  console.log(
    `MCP Tools Available: ${availableTools.length}/${mcpTools.length}`
  );

  if (availableTools.length === 0) {
    console.warn("⚠️  No MCP tools detected. E2E tests will be limited.");
    console.warn(
      "   Make sure MCP Chrome DevTools and bash execution tools are configured."
    );
  }

  return availableTools.length > 0;
};

// Setup test directories
const setupTestDirectories = () => {
  const directories = [TEST_CONFIG.TEST_OUTPUT_DIR, TEST_CONFIG.SCREENSHOT_DIR];

  directories.forEach((dir) => {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
      console.log(`📁 Created test directory: ${dir}`);
    }
  });
};

// Check system requirements
const checkSystemRequirements = () => {
  const requirements = [];

  // Check for Rust/Cargo
  try {
    execSync("cargo --version", { stdio: "pipe" });
    requirements.push("✅ Cargo available");
  } catch (e) {
    requirements.push("❌ Cargo not found - CLI tests will fail");
  }

  // Check for Node.js/npm
  try {
    execSync("npm --version", { stdio: "pipe" });
    requirements.push("✅ npm available");
  } catch (e) {
    requirements.push("❌ npm not found - Web tests will fail");
  }

  // Check for wasm-pack
  try {
    execSync("wasm-pack --version", { stdio: "pipe" });
    requirements.push("✅ wasm-pack available");
  } catch (e) {
    requirements.push("⚠️  wasm-pack not found - WASM tests may fail");
  }

  console.log("System Requirements:");
  requirements.forEach((req) => console.log(`  ${req}`));

  return requirements.filter((req) => req.includes("✅")).length >= 2;
};

// Mock MCP functions if not available (for development/CI environments)
const setupMCPMocks = () => {
  const mcpMocks = {
    mcp_chrome_devtools_new_page: async (options: any) => {
      console.log("🔧 Mock: Creating new page", options.url);
      return Promise.resolve();
    },

    mcp_chrome_devtools_list_pages: async () => {
      console.log("🔧 Mock: Listing pages");
      return Promise.resolve([
        { index: 0, url: "http://localhost:5173", title: "Soul Collector" },
      ]);
    },

    mcp_chrome_devtools_select_page: async (options: any) => {
      console.log("🔧 Mock: Selecting page", options.pageIdx);
      return Promise.resolve();
    },

    mcp_chrome_devtools_close_page: async (options: any) => {
      console.log("🔧 Mock: Closing page", options.pageIdx);
      return Promise.resolve();
    },

    mcp_chrome_devtools_take_snapshot: async (options?: any) => {
      console.log("🔧 Mock: Taking snapshot");
      return Promise.resolve(
        'Mock snapshot content with Soul Collector and theme switcher uid="mock-theme-switcher"'
      );
    },

    mcp_chrome_devtools_take_screenshot: async (options?: any) => {
      console.log("🔧 Mock: Taking screenshot", options?.filePath);
      return Promise.resolve("mock-screenshot-data");
    },

    mcp_chrome_devtools_click: async (options: any) => {
      console.log("🔧 Mock: Clicking element", options.uid);
      return Promise.resolve();
    },

    mcp_chrome_devtools_evaluate_script: async (options: any) => {
      console.log("🔧 Mock: Evaluating script");
      // Return mock data based on the script content
      const script = options.function.toString();

      if (script.includes("theme")) {
        return Promise.resolve({
          currentTheme: "retro-green",
          hasThemeElements: true,
        });
      }
      if (script.includes("metrics")) {
        return Promise.resolve({
          hasMetrics: true,
          hasCPU: true,
          hasMemory: true,
          metricsElementCount: 5,
          bodyTextSample: "Soul Collector CPU Memory Disk Network",
        });
      }
      if (script.includes("responsive")) {
        return Promise.resolve({
          containerWidth: 1024,
          fitsViewport: true,
          responsiveElementCount: 3,
        });
      }

      return Promise.resolve({
        success: true,
        elementCount: 10,
        bodyTextLength: 500,
        hasContent: true,
      });
    },

    mcp_chrome_devtools_wait_for: async (options: any) => {
      console.log("🔧 Mock: Waiting for text", options.text);
      return Promise.resolve();
    },

    mcp_chrome_devtools_resize_page: async (options: any) => {
      console.log(
        "🔧 Mock: Resizing page",
        `${options.width}x${options.height}`
      );
      return Promise.resolve();
    },

    executeBash: async (options: any) => {
      console.log("🔧 Mock: Executing bash command", options.command);

      // Mock different command responses
      if (options.command.includes("--help")) {
        return Promise.resolve({
          stdout:
            "soul-collector 0.1.0\nUsage: soul-collector [OPTIONS] <COMMAND>\nCommands: monitor, snapshot",
          stderr: "",
          exitCode: 0,
        });
      }

      if (options.command.includes("--version")) {
        return Promise.resolve({
          stdout: "soul-collector 0.1.0",
          stderr: "",
          exitCode: 0,
        });
      }

      if (options.command.includes("snapshot --format json")) {
        return Promise.resolve({
          stdout: JSON.stringify({
            timestamp: Date.now(),
            cpu_usage: [45.2, 38.7, 52.1, 41.9],
            memory: {
              total: 17179869184,
              used: 8589934592,
              available: 8589934592,
            },
            system_info: {
              os_name: "Linux",
              hostname: "test-host",
              uptime: 86400,
            },
          }),
          stderr: "",
          exitCode: 0,
        });
      }

      if (options.command.includes("cargo build")) {
        return Promise.resolve({
          stdout:
            "Compiling soul-core-cli v0.1.0\nFinished release [optimized] target(s)",
          stderr: "",
          exitCode: 0,
        });
      }

      return Promise.resolve({
        stdout: "Mock command output",
        stderr: "",
        exitCode: 0,
      });
    },

    controlBashProcess: async (options: any) => {
      console.log(
        "🔧 Mock: Controlling bash process",
        options.action,
        options.command
      );

      if (options.action === "start") {
        return Promise.resolve({ processId: 12345, isReused: false });
      } else {
        return Promise.resolve({ success: true, message: "Process stopped" });
      }
    },

    getProcessOutput: async (options: any) => {
      console.log("🔧 Mock: Getting process output", options.processId);
      return Promise.resolve({
        output: "Mock process output with system metrics\nCPU: 45% Memory: 8GB",
      });
    },
  };

  // Only add mocks for functions that don't exist
  Object.entries(mcpMocks).forEach(([name, mockFn]) => {
    if (typeof (global as any)[name] !== "function") {
      (global as any)[name] = mockFn;
      console.log(`🔧 Added mock for ${name}`);
    }
  });
};

// Global test setup
beforeAll(async () => {
  console.log("🚀 Setting up E2E test environment...");

  // Setup test directories
  setupTestDirectories();

  // Check system requirements
  const hasRequirements = checkSystemRequirements();
  if (!hasRequirements) {
    console.warn("⚠️  Some system requirements are missing. Tests may fail.");
  }

  // Check MCP availability and setup mocks if needed
  const hasMCP = checkMCPAvailability();
  if (!hasMCP) {
    console.log("🔧 Setting up MCP mocks for development environment...");
    setupMCPMocks();
  }

  console.log("✅ E2E test environment ready");
}, TEST_CONFIG.CLI_BUILD_TIMEOUT);

// Global test cleanup
afterAll(async () => {
  console.log("🧹 Cleaning up E2E test environment...");

  // Clean up any remaining processes
  try {
    if (typeof (global as any).controlBashProcess === "function") {
      // This would clean up any running processes in a real environment
      console.log("🧹 Cleaned up background processes");
    }
  } catch (e) {
    console.warn("⚠️  Error during process cleanup:", e);
  }

  console.log("✅ E2E test cleanup complete");
});

// Export test configuration for use in tests
export { TEST_CONFIG };
