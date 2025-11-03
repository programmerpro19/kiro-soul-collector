/**
 * Tests for WASM Bridge module exports and structure
 */

import { describe, it, expect } from 'vitest';
import * as WasmBridge from './index';

describe('WASM Bridge Module Structure', () => {
  it('should export main bridge functions', () => {
    expect(typeof WasmBridge.createWasmBridge).toBe('function');
    expect(typeof WasmBridge.createDefaultWasmBridgeConfig).toBe('function');
    expect(typeof WasmBridge.handleWasmCall).toBe('function');
  });

  it('should export error class', () => {
    expect(WasmBridge.WasmBridgeError).toBeDefined();
    expect(typeof WasmBridge.WasmBridgeError).toBe('function');
  });

  it('should create default configuration', () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();
    
    expect(config).toHaveProperty('polling_interval_ms');
    expect(config).toHaveProperty('enable_process_monitoring');
    expect(config).toHaveProperty('resource_thresholds');
    expect(config).toHaveProperty('enable_callbacks');
    
    expect(typeof config.polling_interval_ms).toBe('number');
    expect(typeof config.enable_process_monitoring).toBe('boolean');
    expect(typeof config.enable_callbacks).toBe('boolean');
    
    // Check resource thresholds structure
    expect(config.resource_thresholds).toHaveProperty('cpu_threshold');
    expect(config.resource_thresholds).toHaveProperty('memory_threshold');
    expect(config.resource_thresholds).toHaveProperty('disk_threshold');
  });

  it('should create bridge instance', () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();
    const bridge = WasmBridge.createWasmBridge(config);
    
    expect(bridge).toBeDefined();
    expect(typeof bridge.initialize).toBe('function');
    expect(typeof bridge.getSystemMetrics).toBe('function');
    expect(typeof bridge.startMonitoring).toBe('function');
    expect(typeof bridge.stopMonitoring).toBe('function');
    expect(typeof bridge.isSupported).toBe('function');
    expect(typeof bridge.cleanup).toBe('function');
  });

  it('should support WebAssembly detection', () => {
    const config = WasmBridge.createDefaultWasmBridgeConfig();
    const bridge = WasmBridge.createWasmBridge(config);
    
    // Should return boolean
    const isSupported = bridge.isSupported();
    expect(typeof isSupported).toBe('boolean');
  });

  it('should handle WASM calls with proper error wrapping', async () => {
    const testFunction = () => {
      throw new Error('Test error');
    };
    
    await expect(
      WasmBridge.handleWasmCall(testFunction, 'Test context')
    ).rejects.toThrow(WasmBridge.WasmBridgeError);
  });

  it('should create WasmBridgeError with proper properties', () => {
    const error = new WasmBridge.WasmBridgeError(
      'Test message',
      'TEST_ERROR'
    );
    
    expect(error.message).toBe('Test message');
    expect(error.code).toBe('TEST_ERROR');
    expect(error.name).toBe('WasmBridgeError');
    expect(error instanceof Error).toBe(true);
  });
});