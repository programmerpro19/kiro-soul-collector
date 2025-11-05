/**
 * Metrics Diagnostics Hook
 *
 * Provides comprehensive diagnostic capabilities for the metrics system,
 * including initialization validation, data flow tracking, and error analysis.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WasmBridge } from '../../../wasm-bridge/src';
import {
  DataFlowValidationResult,
  DetailedErrorInfo,
  IndividualMetricsTestResult,
  InitializationDiagnostics,
  StepByStepValidation,
  SystemCapabilitiesResult,
  WasmDiagnosticInfo,
} from '../types/diagnostics';

/**
 * Diagnostic configuration
 */
interface DiagnosticConfig {
  /** Whether to enable automatic diagnostic collection */
  enableAutoDiagnostics: boolean;
  /** Interval for automatic diagnostics in milliseconds */
  diagnosticInterval: number;
  /** Maximum number of diagnostic snapshots to keep */
  maxDiagnosticHistory: number;
  /** Whether to log diagnostic events to console */
  enableConsoleLogging: boolean;
}

/**
 * Diagnostic snapshot containing all diagnostic information at a point in time
 */
interface DiagnosticSnapshot {
  timestamp: number;
  wasmDiagnostics?: WasmDiagnosticInfo;
  systemCapabilities?: SystemCapabilitiesResult;
  dataFlowValidation?: DataFlowValidationResult;
  errorInfo?: DetailedErrorInfo;
  individualTests?: IndividualMetricsTestResult;
  initializationDiagnostics?: InitializationDiagnostics;
  stepByStepValidation?: StepByStepValidation;
  bridgeHealthCheck?: any;
}

/**
 * Diagnostic analysis results
 */
interface DiagnosticAnalysis {
  overallHealth: 'healthy' | 'degraded' | 'unhealthy';
  criticalIssues: string[];
  warnings: string[];
  recommendations: string[];
  performanceMetrics: {
    avgInitializationTime: number;
    avgMetricsCollectionTime: number;
    successRate: number;
    errorRate: number;
  };
  availabilityStatus: {
    cpu: boolean;
    memory: boolean;
    disk: boolean;
    network: boolean;
    gpu: boolean;
  };
}

/**
 * Diagnostic state
 */
interface DiagnosticState {
  isCollecting: boolean;
  lastCollection: number | null;
  snapshots: DiagnosticSnapshot[];
  currentSnapshot: DiagnosticSnapshot | null;
  analysis: DiagnosticAnalysis | null;
  error: Error | null;
}

/**
 * Diagnostic controls
 */
interface DiagnosticControls {
  /** Collect comprehensive diagnostics */
  collectDiagnostics: () => Promise<DiagnosticSnapshot>;
  /** Run step-by-step validation */
  runStepByStepValidation: () => Promise<StepByStepValidation>;
  /** Test individual metrics */
  testIndividualMetrics: () => Promise<IndividualMetricsTestResult>;
  /** Analyze diagnostic data */
  analyzeDiagnostics: () => DiagnosticAnalysis;
  /** Clear diagnostic history */
  clearHistory: () => void;
  /** Export diagnostics for debugging */
  exportDiagnostics: () => string;
  /** Start automatic diagnostic collection */
  startAutoDiagnostics: () => void;
  /** Stop automatic diagnostic collection */
  stopAutoDiagnostics: () => void;
}

/**
 * Complete diagnostics interface
 */
interface UseMetricsDiagnosticsReturn
  extends DiagnosticState,
    DiagnosticControls {}

/**
 * Default diagnostic configuration
 */
const DEFAULT_CONFIG: DiagnosticConfig = {
  enableAutoDiagnostics: false,
  diagnosticInterval: 30000, // 30 seconds
  maxDiagnosticHistory: 20,
  enableConsoleLogging: true,
};

/**
 * Metrics diagnostics hook
 *
 * Provides comprehensive diagnostic capabilities for troubleshooting
 * metrics collection issues and monitoring system health.
 *
 * @param bridge - WASM bridge instance
 * @param config - Diagnostic configuration
 * @returns Diagnostic state and controls
 */
export const useMetricsDiagnostics = (
  bridge: WasmBridge | null,
  config: Partial<DiagnosticConfig> = {}
): UseMetricsDiagnosticsReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  const [state, setState] = useState<DiagnosticState>({
    isCollecting: false,
    lastCollection: null,
    snapshots: [],
    currentSnapshot: null,
    analysis: null,
    error: null,
  });

  const intervalRef = useRef<number | null>(null);
  const isUnmountedRef = useRef(false);

  // Reset unmounted flag when bridge changes
  useEffect(() => {
    isUnmountedRef.current = false;
  }, [bridge]);

  /**
   * Collect comprehensive diagnostics
   */
  const collectDiagnostics =
    useCallback(async (): Promise<DiagnosticSnapshot> => {
      if (!bridge) {
        throw new Error('WASM bridge not available for diagnostics');
      }

      setState(prev => ({ ...prev, isCollecting: true, error: null }));

      try {
        const timestamp = Date.now();
        const snapshot: DiagnosticSnapshot = { timestamp };

        // Collect WASM diagnostics
        try {
          snapshot.wasmDiagnostics = await bridge.getDiagnosticInfo();
        } catch (error) {
          console.warn('Failed to collect WASM diagnostics:', error);
        }

        // Check system capabilities
        try {
          snapshot.systemCapabilities = await bridge.checkSystemCapabilities();
        } catch (error) {
          console.warn('Failed to check system capabilities:', error);
        }

        // Validate data flow
        try {
          snapshot.dataFlowValidation = await bridge.validateMetricsDataFlow();
        } catch (error) {
          console.warn('Failed to validate data flow:', error);
        }

        // Get error information
        try {
          snapshot.errorInfo = await bridge.getDetailedErrorInfo();
        } catch (error) {
          console.warn('Failed to get error info:', error);
        }

        // Test individual metrics
        try {
          snapshot.individualTests = await bridge.testIndividualMetrics();
        } catch (error) {
          console.warn('Failed to test individual metrics:', error);
        }

        // Get initialization diagnostics
        try {
          snapshot.initializationDiagnostics =
            bridge.getInitializationDiagnostics();
        } catch (error) {
          console.warn('Failed to get initialization diagnostics:', error);
        }

        // Run step-by-step validation
        try {
          snapshot.stepByStepValidation = await bridge.validateStepByStep();
        } catch (error) {
          console.warn('Failed to run step-by-step validation:', error);
        }

        // Run bridge health check
        try {
          if (
            'healthCheck' in bridge &&
            typeof bridge.healthCheck === 'function'
          ) {
            snapshot.bridgeHealthCheck = await (bridge as any).healthCheck();
          }
        } catch (error) {
          console.warn('Failed to run bridge health check:', error);
        }

        if (!isUnmountedRef.current) {
          setState(prev => ({
            ...prev,
            isCollecting: false,
            lastCollection: timestamp,
            currentSnapshot: snapshot,
            snapshots: [snapshot, ...prev.snapshots].slice(
              0,
              fullConfig.maxDiagnosticHistory
            ),
          }));
        }

        if (fullConfig.enableConsoleLogging) {
          console.log('Diagnostic snapshot collected:', snapshot);
        }

        return snapshot;
      } catch (error) {
        if (!isUnmountedRef.current) {
          setState(prev => ({
            ...prev,
            isCollecting: false,
            error: error instanceof Error ? error : new Error(String(error)),
          }));
        }
        throw error;
      }
    }, [
      bridge,
      fullConfig.maxDiagnosticHistory,
      fullConfig.enableConsoleLogging,
    ]);

  /**
   * Run step-by-step validation
   */
  const runStepByStepValidation =
    useCallback(async (): Promise<StepByStepValidation> => {
      if (!bridge) {
        throw new Error('WASM bridge not available for validation');
      }

      return await bridge.validateStepByStep();
    }, [bridge]);

  /**
   * Test individual metrics
   */
  const testIndividualMetrics =
    useCallback(async (): Promise<IndividualMetricsTestResult> => {
      if (!bridge) {
        throw new Error('WASM bridge not available for testing');
      }

      return await bridge.testIndividualMetrics();
    }, [bridge]);

  /**
   * Analyze diagnostic data
   */
  const analyzeDiagnostics = useCallback((): DiagnosticAnalysis => {
    const { snapshots, currentSnapshot } = state;

    if (!currentSnapshot && snapshots.length === 0) {
      return {
        overallHealth: 'unhealthy',
        criticalIssues: ['No diagnostic data available'],
        warnings: [],
        recommendations: ['Run diagnostic collection first'],
        performanceMetrics: {
          avgInitializationTime: 0,
          avgMetricsCollectionTime: 0,
          successRate: 0,
          errorRate: 100,
        },
        availabilityStatus: {
          cpu: false,
          memory: false,
          disk: false,
          network: false,
          gpu: false,
        },
      };
    }

    const latest = currentSnapshot || snapshots[0];
    const criticalIssues: string[] = [];
    const warnings: string[] = [];
    const recommendations: string[] = [];

    // Analyze WASM diagnostics
    if (latest.wasmDiagnostics) {
      const wasm = latest.wasmDiagnostics;

      if (!wasm.wasm_initialized) {
        criticalIssues.push('WASM module not initialized');
      }

      if (wasm.data_flow_status.overall_health === 'Unhealthy') {
        criticalIssues.push('Data flow validation failed');
      } else if (wasm.data_flow_status.overall_health === 'Degraded') {
        warnings.push('Data flow is degraded');
      }

      if (wasm.last_errors.length > 0) {
        warnings.push(`${wasm.last_errors.length} recent errors detected`);
      }
    }

    // Analyze system capabilities
    if (latest.systemCapabilities) {
      const caps = latest.systemCapabilities;
      const unavailableApis: string[] = [];

      if (!caps.browser_capabilities.performance_api)
        unavailableApis.push('Performance API');
      if (!caps.browser_capabilities.navigator_api)
        unavailableApis.push('Navigator API');
      if (!caps.browser_capabilities.storage_api)
        unavailableApis.push('Storage API');
      if (!caps.browser_capabilities.network_info_api)
        unavailableApis.push('Network Info API');
      if (!caps.browser_capabilities.webgl_available)
        unavailableApis.push('WebGL');

      if (unavailableApis.length > 0) {
        warnings.push(
          `Browser APIs not available: ${unavailableApis.join(', ')}`
        );
        recommendations.push(
          'Some metrics may be limited due to browser API availability'
        );
      }
    }

    // Analyze individual tests
    if (latest.individualTests) {
      const tests = latest.individualTests.individual_tests;
      const failedTests: string[] = [];

      Object.entries(tests).forEach(([metric, result]) => {
        if (
          result &&
          typeof result === 'object' &&
          'success' in result &&
          !result.success
        ) {
          failedTests.push(metric);
        }
      });

      if (failedTests.length > 0) {
        criticalIssues.push(`Failed metric tests: ${failedTests.join(', ')}`);
        recommendations.push(
          'Check individual metric collection implementations'
        );
      }
    }

    // Analyze step-by-step validation
    if (latest.stepByStepValidation) {
      const validation = latest.stepByStepValidation;
      const failedSteps = validation.steps.filter((step: any) => !step.success);

      if (failedSteps.length > 0) {
        criticalIssues.push(
          `Validation failures: ${failedSteps.map((s: any) => s.step_name).join(', ')}`
        );
        failedSteps.forEach((step: any) => {
          if (step.recommendations) {
            recommendations.push(...step.recommendations);
          }
        });
      }
    }

    // Calculate performance metrics
    const initTimes = snapshots
      .map(s => s.initializationDiagnostics?.initialization_duration_ms)
      .filter((t): t is number => t !== undefined);

    const avgInitializationTime =
      initTimes.length > 0
        ? initTimes.reduce((sum, time) => sum + time, 0) / initTimes.length
        : 0;

    const collectionTimes = snapshots
      .map(s => s.wasmDiagnostics?.performance_metrics.last_collection_time_ms)
      .filter((t): t is number => t !== undefined);

    const avgMetricsCollectionTime =
      collectionTimes.length > 0
        ? collectionTimes.reduce((sum, time) => sum + time, 0) /
          collectionTimes.length
        : 0;

    // Calculate success/error rates
    const totalOperations = snapshots.reduce((sum, s) => {
      const perf = s.wasmDiagnostics?.performance_metrics;
      return (
        sum + (perf ? perf.successful_collections + perf.failed_collections : 0)
      );
    }, 0);

    const successfulOperations = snapshots.reduce((sum, s) => {
      const perf = s.wasmDiagnostics?.performance_metrics;
      return sum + (perf ? perf.successful_collections : 0);
    }, 0);

    const successRate =
      totalOperations > 0 ? (successfulOperations / totalOperations) * 100 : 0;
    const errorRate = 100 - successRate;

    // Determine availability status
    const availabilityStatus = {
      cpu:
        latest.systemCapabilities?.metrics_availability.cpu.available ?? false,
      memory:
        latest.systemCapabilities?.metrics_availability.memory.available ??
        false,
      disk:
        latest.systemCapabilities?.metrics_availability.disk.available ?? false,
      network:
        latest.systemCapabilities?.metrics_availability.network.available ??
        false,
      gpu:
        latest.systemCapabilities?.metrics_availability.gpu.available ?? false,
    };

    // Determine overall health
    let overallHealth: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (criticalIssues.length > 0) {
      overallHealth = 'unhealthy';
    } else if (warnings.length > 2 || successRate < 80) {
      overallHealth = 'degraded';
    }

    // Add general recommendations
    if (overallHealth !== 'healthy') {
      recommendations.push(
        'Consider running individual metric tests for detailed analysis'
      );
      recommendations.push(
        'Check browser console for additional error details'
      );
    }

    return {
      overallHealth,
      criticalIssues,
      warnings,
      recommendations: [...new Set(recommendations)], // Remove duplicates
      performanceMetrics: {
        avgInitializationTime,
        avgMetricsCollectionTime,
        successRate,
        errorRate,
      },
      availabilityStatus,
    };
  }, [state]);

  /**
   * Clear diagnostic history
   */
  const clearHistory = useCallback((): void => {
    setState(prev => ({
      ...prev,
      snapshots: [],
      currentSnapshot: null,
      analysis: null,
    }));
  }, []);

  /**
   * Export diagnostics for debugging
   */
  const exportDiagnostics = useCallback((): string => {
    const exportData = {
      timestamp: Date.now(),
      snapshots: state.snapshots,
      analysis: analyzeDiagnostics(),
      config: fullConfig,
    };

    return JSON.stringify(exportData, null, 2);
  }, [state.snapshots, analyzeDiagnostics, fullConfig]);

  /**
   * Start automatic diagnostic collection
   */
  const startAutoDiagnostics = useCallback((): void => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    intervalRef.current = setInterval(() => {
      if (!isUnmountedRef.current && bridge) {
        collectDiagnostics().catch(error => {
          console.warn('Auto-diagnostic collection failed:', error);
        });
      }
    }, fullConfig.diagnosticInterval);

    if (fullConfig.enableConsoleLogging) {
      console.log(
        `Started auto-diagnostics with ${fullConfig.diagnosticInterval}ms interval`
      );
    }
  }, [
    bridge,
    collectDiagnostics,
    fullConfig.diagnosticInterval,
    fullConfig.enableConsoleLogging,
  ]);

  /**
   * Stop automatic diagnostic collection
   */
  const stopAutoDiagnostics = useCallback((): void => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (fullConfig.enableConsoleLogging) {
      console.log('Stopped auto-diagnostics');
    }
  }, [fullConfig.enableConsoleLogging]);

  /**
   * Auto-start diagnostics if enabled
   */
  useEffect(() => {
    if (fullConfig.enableAutoDiagnostics && bridge) {
      startAutoDiagnostics();
    }

    return () => {
      stopAutoDiagnostics();
    };
  }, [
    fullConfig.enableAutoDiagnostics,
    bridge,
    startAutoDiagnostics,
    stopAutoDiagnostics,
  ]);

  /**
   * Update analysis when snapshots change
   */
  useEffect(() => {
    if (state.snapshots.length > 0 || state.currentSnapshot) {
      const analysis = analyzeDiagnostics();
      setState(prev => ({ ...prev, analysis }));
    }
  }, [state.snapshots, state.currentSnapshot, analyzeDiagnostics]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      isUnmountedRef.current = true;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    ...state,
    collectDiagnostics,
    runStepByStepValidation,
    testIndividualMetrics,
    analyzeDiagnostics,
    clearHistory,
    exportDiagnostics,
    startAutoDiagnostics,
    stopAutoDiagnostics,
  };
};

/**
 * Hook for simplified diagnostic status
 */
export const useDiagnosticStatus = (
  diagnostics: UseMetricsDiagnosticsReturn
) => {
  return useMemo(
    () => ({
      isHealthy: diagnostics.analysis?.overallHealth === 'healthy',
      isDegraded: diagnostics.analysis?.overallHealth === 'degraded',
      isUnhealthy: diagnostics.analysis?.overallHealth === 'unhealthy',
      hasCriticalIssues: (diagnostics.analysis?.criticalIssues.length ?? 0) > 0,
      hasWarnings: (diagnostics.analysis?.warnings.length ?? 0) > 0,
      hasRecommendations:
        (diagnostics.analysis?.recommendations.length ?? 0) > 0,
      lastCollection: diagnostics.lastCollection,
      isCollecting: diagnostics.isCollecting,
      snapshotCount: diagnostics.snapshots.length,
    }),
    [diagnostics]
  );
};
