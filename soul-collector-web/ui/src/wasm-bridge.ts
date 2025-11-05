/**
 * WASM Bridge for UI
 *
 * Simple bridge that imports WASM directly and provides the necessary types and functions
 * for the React components to use.
 */

// Import WASM module directly
import wasmInit, * as wasmModule from './wasm/soul_core.js';

// Re-export WASM functions
export * from './wasm/soul_core.js';
export { wasmInit as default };

// Type definitions for the bridge
export interface WasmBridgeConfig {
  polling_interval_ms: number;
  enable_process_monitoring: boolean;
  enable_callbacks: boolean;
  resource_thresholds: {
    cpu_threshold: number;
    memory_threshold: number;
    disk_threshold: number;
    monitor_cpu: boolean;
    monitor_memory: boolean;
    monitor_disk: boolean;
    alert_cooldown_seconds: number;
    max_alerts_history: number;
  };
}

export interface SystemMetrics {
  timestamp: number;
  metadata: {
    collection_time_ms: number;
    metrics_count: number;
    library_version: string;
    platform: string;
    collection_interval_ms: number;
  };
  cpu_usage: number[];
  memory: {
    total: number;
    used: number;
    available: number;
    free: number;
    swap_total: number;
    swap_used: number;
    swap_free: number;
    usage_percentage: number;
  };
  disk: Array<{
    name: string;
    mount_point: string;
    total_space: number;
    available_space: number;
    used_space: number;
    usage_percentage: number;
    file_system: string;
    read_bytes: number;
    write_bytes: number;
    is_removable: boolean;
  }>;
  network: Array<{
    interface_name: string;
    bytes_received: number;
    bytes_transmitted: number;
    packets_received: number;
    packets_transmitted: number;
    errors_received: number;
    errors_transmitted: number;
    is_up: boolean;
    speed_bps?: number;
  }>;
  gpu?: {
    name: string;
    memory_used: number;
    memory_total: number;
    utilization: number;
    temperature?: number;
    power_usage?: number;
    clock_speed?: number;
  };
  system_info: {
    os_name: string;
    os_version: string;
    kernel_version: string;
    hostname: string;
    uptime: number;
    boot_time: number;
    cpu_count: number;
    cpu_arch: string;
    process_count: number;
    load_average?: number[];
    temperature?: number;
    battery_level?: number;
  };
}

// Simple WASM bridge implementation
export class WasmBridge {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Register global callbacks that WASM expects
      this.registerCallbacks();

      await wasmInit();
      this.initialized = true;
      console.log('WASM bridge initialized successfully');
    } catch (error) {
      console.error('Failed to initialize WASM bridge:', error);
      throw error;
    }
  }

  private registerCallbacks(): void {
    const globalScope = globalThis as any;

    // Resource logging callback
    globalScope.logResourceEvent = (event: any) => {
      console.log('Resource Event:', event);
    };

    // High usage alert callback
    globalScope.alertHighUsage = (alert: any) => {
      console.warn('High Usage Alert:', alert);
    };

    // Error reporting callback
    globalScope.reportError = (error: any) => {
      console.error('WASM Error:', error);
    };

    console.log('WASM callbacks registered');
  }

  async getSystemMetrics(): Promise<SystemMetrics> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      console.log('Calling WASM get_system_metrics...');
      const result = wasmModule.get_system_metrics();
      console.log('WASM get_system_metrics result:', result);
      return result;
    } catch (error) {
      console.error('Failed to get system metrics:', error);
      console.error('Error details:', error);
      throw error;
    }
  }

  async startMonitoring(intervalMs: number): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      await wasmModule.start_monitoring(intervalMs);
    } catch (error) {
      console.error('Failed to start monitoring:', error);
      throw error;
    }
  }

  async stopMonitoring(): Promise<void> {
    if (!this.initialized) return;

    try {
      await wasmModule.stop_monitoring();
    } catch (error) {
      console.error('Failed to stop monitoring:', error);
      throw error;
    }
  }

  isMonitoringActive(): boolean {
    if (!this.initialized) return false;

    try {
      return wasmModule.is_monitoring_active();
    } catch (error) {
      console.error('Failed to check monitoring status:', error);
      return false;
    }
  }

  getMonitoringInterval(): number | null {
    if (!this.initialized) return null;

    try {
      const interval = wasmModule.get_monitoring_interval();
      return interval !== undefined ? interval : null;
    } catch (error) {
      console.error('Failed to get monitoring interval:', error);
      return null;
    }
  }

  isSupported(): boolean {
    return (
      typeof WebAssembly === 'object' &&
      typeof WebAssembly.instantiate === 'function'
    );
  }

  async getDiagnosticInfo(): Promise<any> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      return wasmModule.get_diagnostic_info();
    } catch (error) {
      console.error('Failed to get diagnostic info:', error);
      throw error;
    }
  }

  async checkSystemCapabilities(): Promise<any> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      return wasmModule.check_system_capabilities();
    } catch (error) {
      console.error('Failed to check system capabilities:', error);
      throw error;
    }
  }

  async validateMetricsDataFlow(): Promise<any> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      return wasmModule.validate_metrics_data_flow();
    } catch (error) {
      console.error('Failed to validate metrics data flow:', error);
      throw error;
    }
  }

  async getDetailedErrorInfo(): Promise<any> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      return wasmModule.get_detailed_error_info();
    } catch (error) {
      console.error('Failed to get detailed error info:', error);
      throw error;
    }
  }

  async testIndividualMetrics(): Promise<any> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      return wasmModule.test_individual_metrics();
    } catch (error) {
      console.error('Failed to test individual metrics:', error);
      throw error;
    }
  }

  getInitializationDiagnostics(): any {
    // Placeholder for initialization diagnostics
    return {
      initialized: this.initialized,
      timestamp: Date.now(),
    };
  }

  async validateStepByStep(): Promise<any> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      return wasmModule.validate_metrics_data_flow();
    } catch (error) {
      console.error('Failed to validate step by step:', error);
      throw error;
    }
  }

  cleanup(): void {
    // WASM cleanup would go here if needed
    this.initialized = false;
  }
}

// Factory function
export const createWasmBridge = (_config?: WasmBridgeConfig): WasmBridge => {
  return new WasmBridge();
};

// Default configuration
export const createDefaultWasmBridgeConfig = (): WasmBridgeConfig => ({
  polling_interval_ms: 1000,
  enable_process_monitoring: true,
  enable_callbacks: true,
  resource_thresholds: {
    cpu_threshold: 80.0,
    memory_threshold: 90.0,
    disk_threshold: 95.0,
    monitor_cpu: true,
    monitor_memory: true,
    monitor_disk: true,
    alert_cooldown_seconds: 60,
    max_alerts_history: 100,
  },
});
