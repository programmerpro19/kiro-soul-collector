/**
 * Comprehensive tests for WASM Bridge module exports and functionality
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as WasmBridge from "../src/index";

describe("WASM Bridge Module Structure", () => {
  it("should export main bridge functions", () => {
    expect(typeof WasmBridge.createWasmBridge).toBe("function");
    expect(typeof WasmBridge.createDefaultWasmBridgeConfig).toBe("function");
    expect(typeof WasmBridge.handleWasmCall).toBe("function");
  });

  it("should export error class", () => {
    expect(WasmBridge.WasmBridgeError).toBeDefined();
    expect(typeof WasmBridge.WasmBridgeError).toBe("function");
  });

  it("should create default configuration", () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();

    expect(config).toHaveProperty("polling_interval_ms");
    expect(config).toHaveProperty("enable_process_monitoring");
    expect(config).toHaveProperty("resource_thresholds");
    expect(config).toHaveProperty("enable_callbacks");

    expect(typeof config.polling_interval_ms).toBe("number");
    expect(typeof config.enable_process_monitoring).toBe("boolean");
    expect(typeof config.enable_callbacks).toBe("boolean");

    // Check resource thresholds structure
    expect(config.resource_thresholds).toHaveProperty("cpu_threshold");
    expect(config.resource_thresholds).toHaveProperty("memory_threshold");
    expect(config.resource_thresholds).toHaveProperty("disk_threshold");
  });

  it("should create bridge instance", () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();
    const bridge = WasmBridge.createWasmBridge(config);

    expect(bridge).toBeDefined();
    expect(typeof bridge.initialize).toBe("function");
    expect(typeof bridge.getSystemMetrics).toBe("function");
    expect(typeof bridge.startMonitoring).toBe("function");
    expect(typeof bridge.stopMonitoring).toBe("function");
    expect(typeof bridge.isSupported).toBe("function");
    expect(typeof bridge.cleanup).toBe("function");
  });

  it("should support WebAssembly detection", () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();
    const bridge = WasmBridge.createWasmBridge(config);

    // Should return boolean
    const isSupported = bridge.isSupported();
    expect(typeof isSupported).toBe("boolean");
  });

  it("should handle WASM calls with proper error wrapping", async () => {
    const testFunction = () => {
      throw new Error("Test error");
    };

    await expect(
      WasmBridge.handleWasmCall(testFunction, "Test context")
    ).rejects.toThrow(WasmBridge.WasmBridgeError);
  });

  it("should create WasmBridgeError with proper properties", () => {
    const error = new WasmBridge.WasmBridgeError("Test message", "TEST_ERROR");

    expect(error.message).toBe("Test message");
    expect(error.code).toBe("TEST_ERROR");
    expect(error.name).toBe("WasmBridgeError");
    expect(error instanceof Error).toBe(true);
  });
});

describe("WASM Bridge Error Handling", () => {
  it("should handle structured WASM errors", async () => {
    const mockWasmError = {
      type: "SystemMetricsError",
      message: "Failed to collect CPU metrics",
    };

    const testFunction = () => {
      throw mockWasmError;
    };

    await expect(
      WasmBridge.handleWasmCall(testFunction, "Test context")
    ).rejects.toThrow("Test context: Failed to collect CPU metrics");
  });

  it("should handle unexpected errors", async () => {
    const testFunction = () => {
      throw "String error";
    };

    await expect(
      WasmBridge.handleWasmCall(testFunction, "Test context")
    ).rejects.toThrow(WasmBridge.WasmBridgeError);
  });

  it("should handle successful operations", async () => {
    const testFunction = () => {
      return { success: true };
    };

    const result = await WasmBridge.handleWasmCall(
      testFunction,
      "Test context"
    );
    expect(result).toEqual({ success: true });
  });
});

describe("WASM Bridge Configuration Validation", () => {
  it("should create valid default configuration", () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();

    // Validate polling interval
    expect(config.polling_interval_ms).toBeGreaterThan(0);
    expect(config.polling_interval_ms).toBeLessThanOrEqual(60000);

    // Validate thresholds
    expect(config.resource_thresholds.cpu_threshold).toBeGreaterThan(0);
    expect(config.resource_thresholds.cpu_threshold).toBeLessThanOrEqual(100);
    expect(config.resource_thresholds.memory_threshold).toBeGreaterThan(0);
    expect(config.resource_thresholds.memory_threshold).toBeLessThanOrEqual(
      100
    );
    expect(config.resource_thresholds.disk_threshold).toBeGreaterThan(0);
    expect(config.resource_thresholds.disk_threshold).toBeLessThanOrEqual(100);

    // Validate boolean flags
    expect(typeof config.enable_process_monitoring).toBe("boolean");
    expect(typeof config.enable_callbacks).toBe("boolean");
    expect(typeof config.resource_thresholds.monitor_cpu).toBe("boolean");
    expect(typeof config.resource_thresholds.monitor_memory).toBe("boolean");
    expect(typeof config.resource_thresholds.monitor_disk).toBe("boolean");
  });

  it("should validate alert cooldown settings", () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();

    expect(config.resource_thresholds.alert_cooldown_seconds).toBeGreaterThan(
      0
    );
    expect(config.resource_thresholds.max_alerts_history).toBeGreaterThan(0);
  });
});

describe("WASM Bridge Instance Management", () => {
  let bridge: WasmBridge.WasmBridge;
  let config: WasmBridge.WasmBridgeConfig;

  beforeEach(() => {
    config = WasmBridge.createDefaultWasmBridgeConfig();
    bridge = WasmBridge.createWasmBridge(config);
  });

  afterEach(() => {
    if (bridge) {
      bridge.cleanup();
    }
  });

  it("should create bridge with all required methods", () => {
    expect(typeof bridge.initialize).toBe("function");
    expect(typeof bridge.getSystemMetrics).toBe("function");
    expect(typeof bridge.startMonitoring).toBe("function");
    expect(typeof bridge.stopMonitoring).toBe("function");
    expect(typeof bridge.isMonitoringActive).toBe("function");
    expect(typeof bridge.getMonitoringInterval).toBe("function");
    expect(typeof bridge.processSystemDataWithLogging).toBe("function");
    expect(typeof bridge.isSupported).toBe("function");
    expect(typeof bridge.cleanup).toBe("function");
  });

  it("should handle initialization state correctly", () => {
    // Before initialization
    expect(bridge.isMonitoringActive()).toBe(false);
    expect(bridge.getMonitoringInterval()).toBeNull();
  });

  it("should detect WebAssembly support", () => {
    const isSupported = bridge.isSupported();
    expect(typeof isSupported).toBe("boolean");

    // In test environment, WebAssembly should be available
    expect(isSupported).toBe(true);
  });

  it("should handle cleanup properly", () => {
    expect(() => bridge.cleanup()).not.toThrow();

    // After cleanup, monitoring should be inactive
    expect(bridge.isMonitoringActive()).toBe(false);
    expect(bridge.getMonitoringInterval()).toBeNull();
  });
});

describe("WASM Bridge Diagnostic Functions", () => {
  beforeEach(() => {
    // Clear diagnostic logs before each test
    WasmBridge.clearDiagnosticLogs();
  });

  it("should export diagnostic functions", () => {
    expect(typeof WasmBridge.getDiagnosticLogs).toBe("function");
    expect(typeof WasmBridge.clearDiagnosticLogs).toBe("function");
  });

  it("should track diagnostic logs", () => {
    const initialLogs = WasmBridge.getDiagnosticLogs();
    expect(Array.isArray(initialLogs)).toBe(true);
  });

  it("should clear diagnostic logs", () => {
    WasmBridge.clearDiagnosticLogs();
    const logs = WasmBridge.getDiagnosticLogs();
    expect(logs.length).toBe(0);
  });
});
