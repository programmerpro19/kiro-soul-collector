/**
 * Diagnostic Panel Component
 *
 * Displays comprehensive diagnostic information about system capabilities,
 * metrics availability, error details, and troubleshooting guidance.
 */

import React, { useCallback, useState } from 'react';
import { useMetricsContext } from '../../../context/MetricsContext';
import {
  DiagnosticActions,
  DiagnosticButton,
  DiagnosticCode,
  DiagnosticCollapsible,
  DiagnosticContainer,
  DiagnosticDetails,
  DiagnosticHeader,
  DiagnosticItem,
  DiagnosticLabel,
  DiagnosticSection,
  DiagnosticSectionHeader,
  DiagnosticStatus,
  DiagnosticToggle,
  DiagnosticValue,
} from './diagnostic-panel.styles';

/**
 * Diagnostic Panel Props
 */
export interface DiagnosticPanelProps {
  /** Whether to show the panel */
  visible?: boolean;
  /** Whether to show detailed technical information */
  showTechnicalDetails?: boolean;
  /** Whether to show performance metrics */
  showPerformanceMetrics?: boolean;
  /** Whether to show troubleshooting guidance */
  showTroubleshooting?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback when panel is closed */
  onClose?: () => void;
}

/**
 * System capability status
 */
interface CapabilityStatus {
  name: string;
  available: boolean;
  details?: string;
  recommendation?: string;
}

/**
 * Diagnostic Panel Component
 *
 * Provides comprehensive diagnostic information for troubleshooting
 * metrics collection issues and understanding system capabilities.
 */
export const DiagnosticPanel: React.FC<DiagnosticPanelProps> = ({
  visible = true,
  showTechnicalDetails = true,
  showPerformanceMetrics = true,
  showTroubleshooting = true,
  className,
  onClose,
}) => {
  const { metricsManager, performanceStats } = useMetricsContext();

  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['overview'])
  );

  /**
   * Toggle section expansion
   */
  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  }, []);

  /**
   * Get system capabilities
   */
  const getSystemCapabilities = useCallback((): CapabilityStatus[] => {
    const capabilities: CapabilityStatus[] = [];

    // WASM Support
    capabilities.push({
      name: 'WebAssembly Support',
      available: metricsManager.isSupported,
      details: metricsManager.isSupported
        ? 'WASM is supported and available'
        : 'WASM not supported in this browser',
      recommendation: !metricsManager.isSupported
        ? 'Use a modern browser with WASM support'
        : undefined,
    });

    // Metrics Availability
    const availability = metricsManager.metricsAvailability;
    if (availability) {
      capabilities.push(
        {
          name: 'CPU Metrics',
          available: availability.cpu,
          details: availability.cpu
            ? 'CPU usage monitoring available'
            : 'CPU metrics not available',
        },
        {
          name: 'Memory Metrics',
          available: availability.memory,
          details: availability.memory
            ? 'Memory usage monitoring available'
            : 'Memory metrics not available',
        },
        {
          name: 'Disk Metrics',
          available: availability.disk,
          details: availability.disk
            ? 'Disk usage monitoring available'
            : 'Disk metrics limited in browser environment',
          recommendation: !availability.disk
            ? 'Disk monitoring requires native system access'
            : undefined,
        },
        {
          name: 'Network Metrics',
          available: availability.network,
          details: availability.network
            ? 'Network interface monitoring available'
            : 'Network metrics limited in browser environment',
          recommendation: !availability.network
            ? 'Network monitoring requires system-level access'
            : undefined,
        },
        {
          name: 'GPU Metrics',
          available: availability.gpu,
          details: availability.gpu
            ? 'GPU monitoring available'
            : 'GPU metrics not available in browser environment',
          recommendation: !availability.gpu
            ? 'GPU monitoring requires native system access or specialized APIs'
            : undefined,
        }
      );
    }

    // Browser APIs
    capabilities.push(
      {
        name: 'Performance API',
        available: 'performance' in window,
        details:
          'performance' in window
            ? 'Performance timing API available'
            : 'Performance API not supported',
      },
      {
        name: 'Network Information API',
        available: 'connection' in navigator,
        details:
          'connection' in navigator
            ? 'Network connection info available'
            : 'Network Information API not supported',
      },
      {
        name: 'WebGL',
        available: (() => {
          try {
            const canvas = document.createElement('canvas');
            return !!(
              canvas.getContext('webgl') ||
              canvas.getContext('experimental-webgl')
            );
          } catch {
            return false;
          }
        })(),
        details: 'WebGL support for GPU detection',
      },
      {
        name: 'WebGPU',
        available: 'gpu' in navigator,
        details:
          'gpu' in navigator
            ? 'WebGPU API available (experimental)'
            : 'WebGPU not supported',
      }
    );

    return capabilities;
  }, [metricsManager]);

  /**
   * Get error analysis
   */
  const getErrorAnalysis = useCallback(() => {
    if (!metricsManager.hasErrors || !metricsManager.error) {
      return null;
    }

    const error = metricsManager.error;
    const analysis = {
      type: 'Unknown',
      severity: 'Medium',
      cause: 'Unknown error occurred',
      solution: 'Try refreshing the page or restarting the application',
      technical: error.stack || error.message,
    };

    // Analyze error type and provide specific guidance
    if (
      error.message.includes('WASM') ||
      error.message.includes('WebAssembly')
    ) {
      analysis.type = 'WASM Initialization';
      analysis.severity = 'High';
      analysis.cause = 'WebAssembly module failed to initialize';
      analysis.solution =
        'Check browser WASM support and try refreshing the page';
    } else if (
      error.message.includes('fetch') ||
      error.message.includes('network')
    ) {
      analysis.type = 'Network Error';
      analysis.severity = 'Medium';
      analysis.cause = 'Network request failed or timed out';
      analysis.solution = 'Check internet connection and try again';
    } else if (
      error.message.includes('permission') ||
      error.message.includes('access')
    ) {
      analysis.type = 'Permission Error';
      analysis.severity = 'Low';
      analysis.cause = 'Browser security restrictions prevent access';
      analysis.solution =
        'This is expected in browser environments - some features are limited';
    } else if (
      error.message.includes('unavailable') ||
      error.message.includes('not supported')
    ) {
      analysis.type = 'Feature Unavailable';
      analysis.severity = 'Low';
      analysis.cause = 'Requested feature not available in this environment';
      analysis.solution =
        'Feature limitations are normal in browser environments';
    }

    return analysis;
  }, [metricsManager.hasErrors, metricsManager.error]);

  /**
   * Handle diagnostic actions
   */
  const handleRunDiagnostics = useCallback(async () => {
    try {
      await metricsManager.runDiagnostics();
      console.log('Comprehensive diagnostics completed');
    } catch (error) {
      console.error('Failed to run diagnostics:', error);
    }
  }, [metricsManager]);

  const handleValidateDataFlow = useCallback(async () => {
    try {
      await metricsManager.validateDataFlow();
      console.log('Data flow validation completed');
    } catch (error) {
      console.error('Failed to validate data flow:', error);
    }
  }, [metricsManager]);

  const handleTestMetrics = useCallback(async () => {
    try {
      await metricsManager.testMetrics();
      console.log('Individual metrics test completed');
    } catch (error) {
      console.error('Failed to test metrics:', error);
    }
  }, [metricsManager]);

  const handleExportDiagnostics = useCallback(() => {
    try {
      const diagnosticData = metricsManager.getDiagnosticReport();
      const blob = new Blob([diagnosticData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soul-collector-diagnostics-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export diagnostics:', error);
    }
  }, [metricsManager]);

  if (!visible) {
    return null;
  }

  const capabilities = getSystemCapabilities();
  const errorAnalysis = getErrorAnalysis();

  return (
    <DiagnosticContainer className={className}>
      <DiagnosticHeader>
        <div className="crt-text" style={{ fontWeight: 'bold' }}>
          SYSTEM DIAGNOSTICS
        </div>
        {onClose && (
          <DiagnosticButton
            onClick={onClose}
            style={{ padding: '2px 8px', fontSize: '12px' }}
          >
            CLOSE
          </DiagnosticButton>
        )}
      </DiagnosticHeader>

      {/* Overview Section */}
      <DiagnosticSection>
        <DiagnosticCollapsible>
          <DiagnosticToggle
            onClick={() => toggleSection('overview')}
            $expanded={expandedSections.has('overview')}
          >
            <DiagnosticSectionHeader>SYSTEM OVERVIEW</DiagnosticSectionHeader>
          </DiagnosticToggle>

          {expandedSections.has('overview') && (
            <DiagnosticDetails>
              <DiagnosticItem>
                <DiagnosticLabel>Initialization Status:</DiagnosticLabel>
                <DiagnosticStatus
                  $status={metricsManager.isInitialized ? 'success' : 'error'}
                >
                  {metricsManager.isInitialized
                    ? 'INITIALIZED'
                    : 'NOT INITIALIZED'}
                </DiagnosticStatus>
              </DiagnosticItem>

              <DiagnosticItem>
                <DiagnosticLabel>WASM Support:</DiagnosticLabel>
                <DiagnosticStatus
                  $status={metricsManager.isSupported ? 'success' : 'error'}
                >
                  {metricsManager.isSupported ? 'SUPPORTED' : 'NOT SUPPORTED'}
                </DiagnosticStatus>
              </DiagnosticItem>

              <DiagnosticItem>
                <DiagnosticLabel>Monitoring Active:</DiagnosticLabel>
                <DiagnosticStatus
                  $status={metricsManager.isMonitoring ? 'success' : 'warning'}
                >
                  {metricsManager.isMonitoring ? 'ACTIVE' : 'INACTIVE'}
                </DiagnosticStatus>
              </DiagnosticItem>

              <DiagnosticItem>
                <DiagnosticLabel>Error State:</DiagnosticLabel>
                <DiagnosticStatus
                  $status={metricsManager.hasErrors ? 'error' : 'success'}
                >
                  {metricsManager.hasErrors ? 'ERRORS PRESENT' : 'NO ERRORS'}
                </DiagnosticStatus>
              </DiagnosticItem>

              {metricsManager.lastFetch && (
                <DiagnosticItem>
                  <DiagnosticLabel>Last Update:</DiagnosticLabel>
                  <DiagnosticValue>
                    {new Date(metricsManager.lastFetch).toLocaleString()}
                  </DiagnosticValue>
                </DiagnosticItem>
              )}
            </DiagnosticDetails>
          )}
        </DiagnosticCollapsible>
      </DiagnosticSection>

      {/* System Capabilities */}
      <DiagnosticSection>
        <DiagnosticCollapsible>
          <DiagnosticToggle
            onClick={() => toggleSection('capabilities')}
            $expanded={expandedSections.has('capabilities')}
          >
            <DiagnosticSectionHeader>
              SYSTEM CAPABILITIES
            </DiagnosticSectionHeader>
          </DiagnosticToggle>

          {expandedSections.has('capabilities') && (
            <DiagnosticDetails>
              {capabilities.map((capability, index) => (
                <DiagnosticItem key={index}>
                  <DiagnosticLabel>{capability.name}:</DiagnosticLabel>
                  <DiagnosticStatus
                    $status={capability.available ? 'success' : 'warning'}
                  >
                    {capability.available ? 'AVAILABLE' : 'LIMITED'}
                  </DiagnosticStatus>
                  {capability.details && (
                    <div
                      className="crt-text"
                      style={{
                        fontSize: '11px',
                        opacity: 0.7,
                        marginTop: '2px',
                      }}
                    >
                      {capability.details}
                    </div>
                  )}
                  {capability.recommendation && (
                    <div
                      className="crt-text"
                      style={{
                        fontSize: '11px',
                        color: '#ffaa44',
                        marginTop: '2px',
                      }}
                    >
                      Recommendation: {capability.recommendation}
                    </div>
                  )}
                </DiagnosticItem>
              ))}
            </DiagnosticDetails>
          )}
        </DiagnosticCollapsible>
      </DiagnosticSection>

      {/* Performance Metrics */}
      {showPerformanceMetrics && (
        <DiagnosticSection>
          <DiagnosticCollapsible>
            <DiagnosticToggle
              onClick={() => toggleSection('performance')}
              $expanded={expandedSections.has('performance')}
            >
              <DiagnosticSectionHeader>
                PERFORMANCE METRICS
              </DiagnosticSectionHeader>
            </DiagnosticToggle>

            {expandedSections.has('performance') && (
              <DiagnosticDetails>
                <DiagnosticItem>
                  <DiagnosticLabel>Success Rate:</DiagnosticLabel>
                  <DiagnosticValue>
                    {performanceStats.successRate.toFixed(1)}%
                  </DiagnosticValue>
                </DiagnosticItem>

                <DiagnosticItem>
                  <DiagnosticLabel>Total Requests:</DiagnosticLabel>
                  <DiagnosticValue>
                    {performanceStats.totalRequests}
                  </DiagnosticValue>
                </DiagnosticItem>

                <DiagnosticItem>
                  <DiagnosticLabel>Failed Requests:</DiagnosticLabel>
                  <DiagnosticValue>
                    {performanceStats.failedRequests}
                  </DiagnosticValue>
                </DiagnosticItem>

                <DiagnosticItem>
                  <DiagnosticLabel>Initialization Attempts:</DiagnosticLabel>
                  <DiagnosticValue>
                    {metricsManager.initializationAttempts}
                  </DiagnosticValue>
                </DiagnosticItem>
              </DiagnosticDetails>
            )}
          </DiagnosticCollapsible>
        </DiagnosticSection>
      )}

      {/* Error Analysis */}
      {errorAnalysis && (
        <DiagnosticSection>
          <DiagnosticCollapsible>
            <DiagnosticToggle
              onClick={() => toggleSection('errors')}
              $expanded={expandedSections.has('errors')}
            >
              <DiagnosticSectionHeader>ERROR ANALYSIS</DiagnosticSectionHeader>
            </DiagnosticToggle>

            {expandedSections.has('errors') && (
              <DiagnosticDetails>
                <DiagnosticItem>
                  <DiagnosticLabel>Error Type:</DiagnosticLabel>
                  <DiagnosticValue>{errorAnalysis.type}</DiagnosticValue>
                </DiagnosticItem>

                <DiagnosticItem>
                  <DiagnosticLabel>Severity:</DiagnosticLabel>
                  <DiagnosticStatus
                    $status={
                      errorAnalysis.severity === 'High'
                        ? 'error'
                        : errorAnalysis.severity === 'Medium'
                          ? 'warning'
                          : 'info'
                    }
                  >
                    {errorAnalysis.severity.toUpperCase()}
                  </DiagnosticStatus>
                </DiagnosticItem>

                <DiagnosticItem>
                  <DiagnosticLabel>Probable Cause:</DiagnosticLabel>
                  <DiagnosticValue>{errorAnalysis.cause}</DiagnosticValue>
                </DiagnosticItem>

                <DiagnosticItem>
                  <DiagnosticLabel>Recommended Solution:</DiagnosticLabel>
                  <DiagnosticValue>{errorAnalysis.solution}</DiagnosticValue>
                </DiagnosticItem>

                {showTechnicalDetails && errorAnalysis.technical && (
                  <DiagnosticItem>
                    <DiagnosticLabel>Technical Details:</DiagnosticLabel>
                    <DiagnosticCode>{errorAnalysis.technical}</DiagnosticCode>
                  </DiagnosticItem>
                )}
              </DiagnosticDetails>
            )}
          </DiagnosticCollapsible>
        </DiagnosticSection>
      )}

      {/* Troubleshooting Actions */}
      {showTroubleshooting && (
        <DiagnosticSection>
          <DiagnosticCollapsible>
            <DiagnosticToggle
              onClick={() => toggleSection('actions')}
              $expanded={expandedSections.has('actions')}
            >
              <DiagnosticSectionHeader>
                DIAGNOSTIC ACTIONS
              </DiagnosticSectionHeader>
            </DiagnosticToggle>

            {expandedSections.has('actions') && (
              <DiagnosticActions>
                <DiagnosticButton onClick={handleRunDiagnostics}>
                  RUN FULL DIAGNOSTICS
                </DiagnosticButton>

                <DiagnosticButton onClick={handleValidateDataFlow}>
                  VALIDATE DATA FLOW
                </DiagnosticButton>

                <DiagnosticButton onClick={handleTestMetrics}>
                  TEST INDIVIDUAL METRICS
                </DiagnosticButton>

                <DiagnosticButton onClick={handleExportDiagnostics}>
                  EXPORT DIAGNOSTIC DATA
                </DiagnosticButton>

                <DiagnosticButton onClick={metricsManager.clearErrors}>
                  CLEAR ERRORS
                </DiagnosticButton>

                <DiagnosticButton onClick={metricsManager.refresh}>
                  REFRESH METRICS
                </DiagnosticButton>
              </DiagnosticActions>
            )}
          </DiagnosticCollapsible>
        </DiagnosticSection>
      )}
    </DiagnosticContainer>
  );
};
