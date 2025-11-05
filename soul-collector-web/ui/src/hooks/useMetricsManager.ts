/**
 * Metrics Manager Hook
 *
 * Comprehensive hook that combines WASM bridge, system metrics, and resource events
 * into a single, easy-to-use interface for React components.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { WasmBridgeConfig } from '../wasm-bridge';
import {
  useDiagnosticStatus,
  useMetricsDiagnostics,
} from './useMetricsDiagnostics';
import { useResourceEvents, useResourceEventStats } from './useResourceEvents';
import { useMetricValues, useSystemMetrics } from './useSystemMetrics';
import { useWasmBridge } from './useWasmBridge';

/**
 * Metrics manager configuration
 */
interface UseMetricsManagerConfig {
  /** WASM bridge configuration */
  wasmConfig?: Partial<WasmBridgeConfig>;
  /** Polling interval in milliseconds (default: 1000) */
  pollingInterval?: number;
  /** Whether to auto-initialize on mount (default: true) */
  autoInitialize?: boolean;
  /** Whether to enable real-time monitoring (default: true) */
  enableMonitoring?: boolean;
  /** Whether to enable resource event logging (default: true) */
  enableResourceEvents?: boolean;
  /** Maximum retries for failed operations (default: 3) */
  maxRetries?: number;
  /** Whether to enable diagnostic collection (default: false) */
  enableDiagnostics?: boolean;
  /** Whether to enable automatic diagnostic collection (default: false) */
  enableAutoDiagnostics?: boolean;
  /** Diagnostic collection interval in milliseconds (default: 30000) */
  diagnosticInterval?: number;
}

/**
 * Initialization validation result
 */
interface InitializationValidation {
  wasmSupported: boolean;
  bridgeInitialized: boolean;
  metricsAvailable: boolean;
  diagnosticsEnabled: boolean;
  callbacksRegistered: boolean;
  overallSuccess: boolean;
  errors: string[];
  warnings: string[];
  duration: number;
}

/**
 * Metrics availability status
 */
interface MetricsAvailabilityStatus {
  cpu: boolean;
  memory: boolean;
  disk: boolean;
  network: boolean;
  gpu: boolean;
  systemInfo: boolean;
  lastChecked: number;
}

/**
 * Metrics manager state interface
 */
interface UseMetricsManagerState {
  // Bridge state
  isInitialized: boolean;
  isInitializing: boolean;
  isSupported: boolean;
  initializationValidation: InitializationValidation | null;

  // Metrics state
  metrics: ReturnType<typeof useMetricValues>;
  isLoading: boolean;
  isFetching: boolean;
  isMonitoring: boolean;
  lastFetch: number | null;
  metricsAvailability: MetricsAvailabilityStatus | null;

  // Events state
  resourceEvents: ReturnType<typeof useResourceEvents>;
  eventStats: ReturnType<typeof useResourceEventStats>;

  // Diagnostic state
  diagnostics: ReturnType<typeof useMetricsDiagnostics>;
  diagnosticStatus: ReturnType<typeof useDiagnosticStatus>;

  // Error state
  error: Error | null;
  hasErrors: boolean;
  initializationAttempts: number;
  lastInitializationError: Error | null;
}

/**
 * Metrics manager control interface
 */
interface UseMetricsManagerControls {
  /** Initialize the metrics system */
  initialize: () => Promise<void>;
  /** Start real-time monitoring */
  startMonitoring: () => Promise<void>;
  /** Stop real-time monitoring */
  stopMonitoring: () => Promise<void>;
  /** Fetch metrics once */
  fetchMetrics: () => Promise<void>;
  /** Refresh all data */
  refresh: () => Promise<void>;
  /** Clear all errors */
  clearErrors: () => void;
  /** Cleanup and reset */
  cleanup: () => void;
  /** Run comprehensive diagnostics */
  runDiagnostics: () => Promise<void>;
  /** Validate data flow step by step */
  validateDataFlow: () => Promise<void>;
  /** Test individual metrics collection */
  testMetrics: () => Promise<void>;
  /** Get diagnostic report for debugging */
  getDiagnosticReport: () => string;
  /** Check metrics availability and update status */
  checkMetricsAvailability: () => Promise<MetricsAvailabilityStatus>;
}

/**
 * Complete metrics manager return interface
 */
interface UseMetricsManagerReturn
  extends UseMetricsManagerState,
    UseMetricsManagerControls {}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<UseMetricsManagerConfig> = {
  wasmConfig: {},
  pollingInterval: 1000,
  autoInitialize: true,
  enableMonitoring: true,
  enableResourceEvents: true,
  maxRetries: 3,
  enableDiagnostics: false,
  enableAutoDiagnostics: false,
  diagnosticInterval: 30000,
};

/**
 * Comprehensive metrics management hook
 *
 * Provides a complete solution for managing system metrics, WASM bridge,
 * and resource events in a single, easy-to-use interface.
 *
 * @param config - Configuration options
 * @returns Complete metrics management interface
 */
export const useMetricsManager = (
  config: UseMetricsManagerConfig = {}
): UseMetricsManagerReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  // State tracking for initialization
  const [initializationValidation, setInitializationValidation] =
    useState<InitializationValidation | null>(null);
  const [metricsAvailability, setMetricsAvailability] =
    useState<MetricsAvailabilityStatus | null>(null);
  const [initializationAttempts, setInitializationAttempts] = useState(0);
  const [lastInitializationError, setLastInitializationError] =
    useState<Error | null>(null);

  // Initialize WASM bridge
  const wasmBridge = useWasmBridge(fullConfig.wasmConfig);

  // Initialize system metrics with stable config
  const systemMetricsConfig = useMemo(
    () => ({
      pollingInterval: fullConfig.pollingInterval,
      autoStart: false, // We'll handle initialization manually to avoid lifecycle issues
      enableMonitoring: fullConfig.enableMonitoring,
      maxRetries: fullConfig.maxRetries,
    }),
    [
      fullConfig.pollingInterval,
      fullConfig.enableMonitoring,
      fullConfig.maxRetries,
    ]
  );

  const systemMetrics = useSystemMetrics(
    wasmBridge.bridge,
    systemMetricsConfig
  );

  // Initialize resource events
  const resourceEvents = useResourceEvents({
    enableConsoleLogging: import.meta.env.DEV,
  });

  // Get metric values with type safety
  const metricValues = useMetricValues(systemMetrics.data);

  // Get event statistics
  const eventStats = useResourceEventStats(resourceEvents);

  // Initialize diagnostics if enabled
  const diagnostics = useMetricsDiagnostics(
    wasmBridge.bridge,
    fullConfig.enableDiagnostics
      ? {
          enableAutoDiagnostics: fullConfig.enableAutoDiagnostics,
          diagnosticInterval: fullConfig.diagnosticInterval,
          enableConsoleLogging: import.meta.env.DEV,
        }
      : { enableAutoDiagnostics: false }
  );

  const diagnosticStatus = useDiagnosticStatus(diagnostics);

  /**
   * Initialize the entire metrics system with comprehensive validation
   */
  const initialize = useCallback(async (): Promise<void> => {
    const initStartTime = performance.now();
    setInitializationAttempts(prev => prev + 1);
    setLastInitializationError(null);

    const validation: InitializationValidation = {
      wasmSupported: false,
      bridgeInitialized: false,
      metricsAvailable: false,
      diagnosticsEnabled: false,
      callbacksRegistered: false,
      overallSuccess: false,
      errors: [],
      warnings: [],
      duration: 0,
    };

    try {
      console.log('Starting metrics manager initialization...');

      // Step 1: Check WASM support
      validation.wasmSupported = wasmBridge.isSupported;
      if (!validation.wasmSupported) {
        validation.errors.push('WebAssembly not supported in this environment');
        throw new Error('WebAssembly not supported');
      }

      // Step 2: Initialize WASM bridge with retry
      await initializeWithRetry(
        () => wasmBridge.initialize(),
        'WASM bridge initialization',
        fullConfig.maxRetries
      );

      // Step 2.5: Validate bridge functionality directly
      // Don't rely on React state, check the bridge instance directly
      let bridgeInstance = wasmBridge.bridge;
      let retryCount = 0;
      const maxStateRetries = 20;

      while (retryCount < maxStateRetries && !bridgeInstance) {
        await new Promise(resolve => setTimeout(resolve, 50));
        bridgeInstance = wasmBridge.bridge;
        retryCount++;
      }

      validation.bridgeInitialized = !!bridgeInstance;
      if (!validation.bridgeInitialized) {
        validation.errors.push(
          `WASM bridge failed to initialize (bridge instance not available after ${retryCount} retries)`
        );
        throw new Error('WASM bridge initialization failed');
      }

      // Step 3: Test bridge functionality directly
      if (!bridgeInstance) {
        validation.errors.push(
          'WASM bridge not available after initialization'
        );
        throw new Error('WASM bridge not available after initialization');
      }

      // Step 4: Test callback registration
      try {
        const globalScope = globalThis as any;
        validation.callbacksRegistered = [
          'logResourceEvent',
          'alertHighUsage',
          'reportError',
        ].every(callback => typeof globalScope[callback] === 'function');

        if (!validation.callbacksRegistered) {
          validation.warnings.push(
            'Some WASM callbacks may not be properly registered'
          );
        }
      } catch (callbackError) {
        validation.warnings.push('Failed to validate callback registration');
      }

      // Step 5: Test basic metrics collection and check availability
      try {
        console.log('Testing initial metrics collection...');
        const testMetrics = await bridgeInstance.getSystemMetrics();
        validation.metricsAvailable = true;

        // Update metrics availability status
        const availability: MetricsAvailabilityStatus = {
          cpu: testMetrics.cpu_usage && testMetrics.cpu_usage.length > 0,
          memory: !!testMetrics.memory && testMetrics.memory.total > 0,
          disk: testMetrics.disk && testMetrics.disk.length > 0,
          network: testMetrics.network && testMetrics.network.length > 0,
          gpu: !!testMetrics.gpu,
          systemInfo: !!testMetrics.system_info,
          lastChecked: Date.now(),
        };

        setMetricsAvailability(availability);
        console.log('Initial metrics collection successful', availability);

        // Log warnings for unavailable metrics
        if (!availability.disk)
          validation.warnings.push('Disk metrics not available');
        if (!availability.network)
          validation.warnings.push('Network metrics not available');
        if (!availability.gpu)
          validation.warnings.push('GPU metrics not available');
      } catch (metricsError) {
        validation.warnings.push(
          `Initial metrics collection failed: ${metricsError}`
        );
        console.warn(
          'Initial metrics collection failed, but continuing:',
          metricsError
        );
        // Don't fail initialization if metrics collection fails - we have fallbacks
      }

      // Step 6: Initialize diagnostics if enabled
      if (fullConfig.enableDiagnostics) {
        try {
          await diagnostics.collectDiagnostics();
          validation.diagnosticsEnabled = true;
          console.log('Diagnostic collection initialized');
        } catch (diagnosticError) {
          validation.warnings.push(
            `Diagnostic initialization failed: ${diagnosticError}`
          );
          console.warn('Diagnostic initialization failed:', diagnosticError);
          // Don't fail initialization for diagnostic issues
        }
      }

      // Step 7: Finalize validation
      validation.overallSuccess =
        validation.wasmSupported && validation.bridgeInitialized;
      validation.duration = performance.now() - initStartTime;

      setInitializationValidation(validation);

      console.log(
        `Metrics manager initialized successfully in ${validation.duration.toFixed(2)}ms`
      );
      console.log('Initialization validation:', validation);
    } catch (error) {
      const initError =
        error instanceof Error ? error : new Error(String(error));
      validation.duration = performance.now() - initStartTime;
      validation.errors.push(initError.message);

      setInitializationValidation(validation);
      setLastInitializationError(initError);

      console.error(
        `Failed to initialize metrics manager after ${validation.duration.toFixed(2)}ms:`,
        initError
      );
      console.error('Initialization validation:', validation);
      throw initError;
    }
  }, [
    wasmBridge,
    fullConfig.maxRetries,
    fullConfig.enableDiagnostics,
    diagnostics,
  ]);

  /**
   * Initialize with exponential backoff retry mechanism
   */
  const initializeWithRetry = useCallback(
    async (
      initFunction: () => Promise<void>,
      context: string,
      maxRetries: number
    ): Promise<void> => {
      let lastError: Error | null = null;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          if (attempt > 0) {
            const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
            console.log(
              `${context}: Retry attempt ${attempt}/${maxRetries} after ${delay}ms delay`
            );
            await new Promise(resolve => setTimeout(resolve, delay));
          }

          await initFunction();

          if (attempt > 0) {
            console.log(`${context}: Succeeded on attempt ${attempt + 1}`);
          }

          return;
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          console.warn(
            `${context}: Attempt ${attempt + 1} failed:`,
            lastError.message
          );

          if (attempt >= maxRetries) {
            console.error(`${context}: All ${maxRetries + 1} attempts failed`);
            throw lastError;
          }
        }
      }

      throw lastError || new Error(`${context}: Unknown initialization error`);
    },
    []
  );

  /**
   * Start real-time monitoring
   */
  const startMonitoring = useCallback(async (): Promise<void> => {
    if (!wasmBridge.isInitialized) {
      await initialize();
    }
    await systemMetrics.startMonitoring();
  }, [systemMetrics]);

  /**
   * Stop real-time monitoring
   */
  const stopMonitoring = useCallback(async (): Promise<void> => {
    await systemMetrics.stopMonitoring();
  }, [systemMetrics]);

  /**
   * Fetch metrics once
   */
  const fetchMetrics = useCallback(async (): Promise<void> => {
    console.log('MetricsManager fetchMetrics called');
    console.log('WASM bridge initialized:', wasmBridge.isInitialized);
    console.log('WASM bridge instance:', wasmBridge.bridge);

    if (!wasmBridge.isInitialized) {
      console.log('WASM bridge not initialized, cannot fetch metrics');
      throw new Error('WASM bridge not initialized');
    }

    console.log('Calling systemMetrics.fetchMetrics...');
    await systemMetrics.fetchMetrics();
  }, [wasmBridge.isInitialized, systemMetrics]);

  /**
   * Refresh all data
   */
  const refresh = useCallback(async (): Promise<void> => {
    await fetchMetrics();
  }, [fetchMetrics]);

  /**
   * Clear all errors
   */
  const clearErrors = useCallback((): void => {
    wasmBridge.clearError();
    systemMetrics.clearError();
  }, [wasmBridge, systemMetrics]);

  /**
   * Cleanup and reset
   */
  const cleanup = useCallback((): void => {
    systemMetrics.stopMonitoring();
    resourceEvents.clearAll();
    diagnostics.stopAutoDiagnostics();
    wasmBridge.cleanup();
  }, [systemMetrics, resourceEvents, diagnostics, wasmBridge]);

  /**
   * Run comprehensive diagnostics
   */
  const runDiagnostics = useCallback(async (): Promise<void> => {
    if (!fullConfig.enableDiagnostics) {
      console.warn('Diagnostics not enabled in configuration');
      return;
    }

    try {
      await diagnostics.collectDiagnostics();
      console.log('Comprehensive diagnostics completed');
    } catch (error) {
      console.error('Failed to run diagnostics:', error);
      throw error;
    }
  }, [fullConfig.enableDiagnostics, diagnostics]);

  /**
   * Validate data flow step by step
   */
  const validateDataFlow = useCallback(async (): Promise<void> => {
    if (!fullConfig.enableDiagnostics) {
      console.warn('Diagnostics not enabled in configuration');
      return;
    }

    try {
      const validation = await diagnostics.runStepByStepValidation();
      console.log('Data flow validation completed:', validation);

      if (!validation.overall_success) {
        const failedSteps = validation.steps.filter(
          (step: any) => !step.success
        );
        console.warn('Data flow validation failed:', failedSteps);
      }
    } catch (error) {
      console.error('Failed to validate data flow:', error);
      throw error;
    }
  }, [fullConfig.enableDiagnostics, diagnostics]);

  /**
   * Test individual metrics collection
   */
  const testMetrics = useCallback(async (): Promise<void> => {
    if (!fullConfig.enableDiagnostics) {
      console.warn('Diagnostics not enabled in configuration');
      return;
    }

    try {
      const testResults = await diagnostics.testIndividualMetrics();
      console.log('Individual metrics test completed:', testResults);

      const failedTests = Object.entries(testResults.individual_tests)
        .filter(
          ([, result]) =>
            result &&
            typeof result === 'object' &&
            'success' in result &&
            !(result as any).success
        )
        .map(([metric]) => metric);

      if (failedTests.length > 0) {
        console.warn('Some metric tests failed:', failedTests);
      }
    } catch (error) {
      console.error('Failed to test individual metrics:', error);
      throw error;
    }
  }, [fullConfig.enableDiagnostics, diagnostics]);

  /**
   * Get diagnostic report for debugging
   */
  const getDiagnosticReport = useCallback((): string => {
    if (!fullConfig.enableDiagnostics) {
      return JSON.stringify(
        {
          error: 'Diagnostics not enabled',
          timestamp: Date.now(),
        },
        null,
        2
      );
    }

    return diagnostics.exportDiagnostics();
  }, [fullConfig.enableDiagnostics, diagnostics]);

  /**
   * Check metrics availability and update status
   */
  const checkMetricsAvailability =
    useCallback(async (): Promise<MetricsAvailabilityStatus> => {
      if (!wasmBridge.isInitialized || !wasmBridge.bridge) {
        throw new Error('WASM bridge not initialized');
      }

      try {
        const testMetrics = await wasmBridge.bridge.getSystemMetrics();

        const availability: MetricsAvailabilityStatus = {
          cpu: testMetrics.cpu_usage && testMetrics.cpu_usage.length > 0,
          memory: !!testMetrics.memory && testMetrics.memory.total > 0,
          disk: testMetrics.disk && testMetrics.disk.length > 0,
          network: testMetrics.network && testMetrics.network.length > 0,
          gpu: !!testMetrics.gpu,
          systemInfo: !!testMetrics.system_info,
          lastChecked: Date.now(),
        };

        setMetricsAvailability(availability);
        console.log('Metrics availability updated:', availability);

        return availability;
      } catch (error) {
        console.error('Failed to check metrics availability:', error);
        throw error;
      }
    }, [wasmBridge.isInitialized, wasmBridge.bridge]);

  /**
   * Auto-initialize if configured and fetch initial data
   */
  useEffect(() => {
    let isMounted = true;
    let initializationAttempted = false;

    const performCompleteAutoInitialization = async () => {
      if (
        !fullConfig.autoInitialize ||
        !wasmBridge.isSupported ||
        initializationAttempted
      ) {
        return;
      }

      initializationAttempted = true;

      try {
        console.log('🚀 Starting complete auto-initialization...');

        // Step 1: Initialize the React WASM bridge hook first
        console.log('Step 1: Initializing React WASM bridge...');
        await wasmBridge.initialize();

        // Wait for React state to update
        let retryCount = 0;
        while (retryCount < 50 && !wasmBridge.isInitialized && isMounted) {
          await new Promise(resolve => setTimeout(resolve, 100));
          retryCount++;
        }

        if (!wasmBridge.isInitialized) {
          console.log('React bridge not ready, using direct approach...');

          // Step 2: Direct WASM initialization as fallback
          const { createWasmBridge, createDefaultWasmBridgeConfig } =
            await import('../wasm-bridge');
          const config = createDefaultWasmBridgeConfig();
          const directBridge = createWasmBridge(config);
          await directBridge.initialize();

          console.log('Direct WASM bridge initialized, testing metrics...');
          const testMetrics = await directBridge.getSystemMetrics();
          console.log('Direct metrics test successful:', {
            cpuCores: testMetrics.cpu_usage?.length || 0,
            memoryTotal: testMetrics.memory?.total || 0,
          });
        }

        if (!isMounted) return;

        // Step 3: Force complete data refresh through multiple approaches
        console.log('Step 3: Triggering complete data refresh...');

        // Direct approach: Get WASM data and force UI update
        try {
          console.log('Getting WASM data directly...');
          const wasmModule = await import('../wasm/soul_core.js');
          await wasmModule.default();
          const metrics = wasmModule.get_system_metrics();

          console.log('WASM data retrieved successfully:', {
            cpuCores: metrics.cpu_usage?.length || 0,
            memoryPercent: Math.round(metrics.memory?.usage_percentage || 0),
            hasSystemInfo: !!metrics.system_info,
          });

          // Force React state update by triggering a refresh
          if (isMounted) {
            console.log('Forcing React refresh...');
            setTimeout(() => {
              if (isMounted) {
                window.location.reload();
              }
            }, 1000);
            return;
          }
        } catch (directError) {
          console.warn('Direct WASM approach failed:', directError);
        }

        // Approach A: Try React hook system first
        try {
          if (wasmBridge.isInitialized) {
            console.log('Using React hook system for data fetch...');
            await systemMetrics.fetchMetrics();

            // Wait for data to load
            let dataRetryCount = 0;
            while (dataRetryCount < 30 && !systemMetrics.data && isMounted) {
              await new Promise(resolve => setTimeout(resolve, 100));
              dataRetryCount++;
            }

            if (systemMetrics.data) {
              console.log('✅ React hook system data loaded successfully!');
              return; // Success!
            }
          }
        } catch (hookError) {
          console.log('React hook approach failed:', hookError);
        }

        if (!isMounted) return;

        // Approach B: Programmatic button click with retry
        console.log('Trying programmatic button click approach...');
        let buttonClickAttempts = 0;
        const maxButtonAttempts = 5;

        while (buttonClickAttempts < maxButtonAttempts && isMounted) {
          await new Promise(resolve => setTimeout(resolve, 200));

          const buttons = Array.from(document.querySelectorAll('button'));
          const refreshBtn = buttons.find(
            btn =>
              btn.textContent?.includes('REFRESH') &&
              !btn.disabled &&
              btn.offsetParent !== null // visible
          );

          if (refreshBtn) {
            console.log(
              `Button click attempt ${buttonClickAttempts + 1}/${maxButtonAttempts}`
            );
            refreshBtn.click();

            // Wait and check if data loaded
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Check if we have data now
            const cpuElements = document.querySelectorAll(
              '[data-testid*="cpu"], .cpu-monitor, [class*="cpu"]'
            );
            const hasDataElements = Array.from(cpuElements).some(
              el =>
                el.textContent?.includes('OVERALL') ||
                el.textContent?.includes('%') ||
                el.textContent?.includes('CORE')
            );

            if (hasDataElements) {
              console.log('✅ Button click approach successful - data loaded!');
              return; // Success!
            }
          }

          buttonClickAttempts++;
        }

        // Approach C: Force page refresh as last resort
        if (isMounted) {
          console.log(
            'All approaches failed, forcing page refresh in 2 seconds...'
          );
          setTimeout(() => {
            if (isMounted) {
              console.log('🔄 Forcing page refresh to ensure data loads...');
              window.location.reload();
            }
          }, 2000);
        }

        console.log('🎯 Auto-initialization sequence completed!');
      } catch (error) {
        if (isMounted) {
          console.error('❌ Complete auto-initialization failed:', error);
          // Force refresh on error
          setTimeout(() => {
            if (isMounted) {
              console.log('🔄 Error recovery: forcing page refresh...');
              window.location.reload();
            }
          }, 1000);
        }
      }
    };

    // Delay initialization slightly to ensure DOM is ready
    const initTimer = setTimeout(() => {
      if (isMounted) {
        performCompleteAutoInitialization();
      }
    }, 100);

    return () => {
      isMounted = false;
      clearTimeout(initTimer);
    };
  }, []); // Empty dependency array to run only once

  /**
   * Determine overall error state
   */
  const combinedError =
    wasmBridge.error || systemMetrics.error || diagnostics.error;
  const hasErrors = Boolean(
    combinedError ||
      resourceEvents.errors.length > 0 ||
      diagnosticStatus.hasCriticalIssues
  );

  /**
   * Memoized state object
   */
  const state = useMemo(
    (): UseMetricsManagerState => ({
      // Bridge state
      isInitialized: wasmBridge.isInitialized,
      isInitializing: wasmBridge.isInitializing,
      isSupported: wasmBridge.isSupported,
      initializationValidation,

      // Metrics state
      metrics: metricValues,
      isLoading: systemMetrics.isLoading,
      isFetching: systemMetrics.isFetching,
      isMonitoring: systemMetrics.isMonitoring,
      lastFetch: systemMetrics.lastFetch,
      metricsAvailability,

      // Events state
      resourceEvents,
      eventStats,

      // Diagnostic state
      diagnostics,
      diagnosticStatus,

      // Error state
      error: combinedError,
      hasErrors,
      initializationAttempts,
      lastInitializationError,
    }),
    [
      wasmBridge.isInitialized,
      wasmBridge.isInitializing,
      wasmBridge.isSupported,
      initializationValidation,
      metricValues,
      systemMetrics.isLoading,
      systemMetrics.isFetching,
      systemMetrics.isMonitoring,
      systemMetrics.lastFetch,
      metricsAvailability,
      resourceEvents,
      eventStats,
      diagnostics,
      diagnosticStatus,
      combinedError,
      hasErrors,
      initializationAttempts,
      lastInitializationError,
    ]
  );

  /**
   * Memoized controls object
   */
  const controls = useMemo(
    (): UseMetricsManagerControls => ({
      initialize,
      startMonitoring,
      stopMonitoring,
      fetchMetrics,
      refresh,
      clearErrors,
      cleanup,
      runDiagnostics,
      validateDataFlow,
      testMetrics,
      getDiagnosticReport,
      checkMetricsAvailability,
    }),
    [
      initialize,
      startMonitoring,
      stopMonitoring,
      fetchMetrics,
      refresh,
      clearErrors,
      cleanup,
      runDiagnostics,
      validateDataFlow,
      testMetrics,
      getDiagnosticReport,
      checkMetricsAvailability,
    ]
  );

  return {
    ...state,
    ...controls,
  };
};

/**
 * Hook for accessing metrics manager status
 *
 * Provides a simplified interface for checking the overall status
 * of the metrics system.
 *
 * @param metricsManager - Metrics manager instance
 * @returns Status information
 */
export const useMetricsStatus = (metricsManager: UseMetricsManagerReturn) => {
  return useMemo(
    () => ({
      // Overall status
      isReady: metricsManager.isInitialized && !metricsManager.hasErrors,
      isActive: metricsManager.isMonitoring,
      hasData: Boolean(metricsManager.metrics.memory),

      // Health indicators
      isHealthy:
        metricsManager.isInitialized &&
        !metricsManager.hasErrors &&
        metricsManager.diagnosticStatus.isHealthy &&
        (metricsManager.lastFetch
          ? Date.now() - metricsManager.lastFetch < 10000
          : false),

      // Diagnostic indicators
      isDegraded: metricsManager.diagnosticStatus.isDegraded,
      isUnhealthy: metricsManager.diagnosticStatus.isUnhealthy,
      hasCriticalIssues: metricsManager.diagnosticStatus.hasCriticalIssues,
      hasWarnings: metricsManager.diagnosticStatus.hasWarnings,
      hasRecommendations: metricsManager.diagnosticStatus.hasRecommendations,

      // Activity indicators
      hasRecentActivity:
        metricsManager.eventStats.recentActivity.resourceLogs > 0 ||
        metricsManager.eventStats.recentActivity.alerts > 0,

      // Alert indicators
      hasActiveAlerts: metricsManager.resourceEvents.hasUnreadAlerts,
      alertCount: metricsManager.eventStats.alertCount,

      // Error indicators
      errorCount: metricsManager.eventStats.errorCount,
      lastError: metricsManager.error,

      // Diagnostic status
      lastDiagnosticCollection: metricsManager.diagnosticStatus.lastCollection,
      isDiagnosticCollecting: metricsManager.diagnosticStatus.isCollecting,
      diagnosticSnapshotCount: metricsManager.diagnosticStatus.snapshotCount,
    }),
    [metricsManager]
  );
};
