/**
 * Connected Diagnostic Panel Component
 *
 * Diagnostic Panel component connected to live metrics data and context.
 * Provides comprehensive system diagnostics and troubleshooting information.
 */

import React from 'react';
import { DiagnosticPanel, DiagnosticPanelProps } from '../diagnostic-panel';

/**
 * Connected Diagnostic Panel Props
 */
export interface ConnectedDiagnosticPanelProps
  extends Omit<DiagnosticPanelProps, 'visible'> {
  /** Whether to show the panel (defaults to true) */
  visible?: boolean;
}

/**
 * Connected Diagnostic Panel Component
 *
 * Wraps the DiagnosticPanel component with live data from the metrics context.
 * Automatically provides system diagnostics, error analysis, and troubleshooting guidance.
 */
export const ConnectedDiagnosticPanel: React.FC<
  ConnectedDiagnosticPanelProps
> = ({
  visible = true,
  showTechnicalDetails = true,
  showPerformanceMetrics = true,
  showTroubleshooting = true,
  className,
  onClose,
}) => {
  return (
    <DiagnosticPanel
      visible={visible}
      showTechnicalDetails={showTechnicalDetails}
      showPerformanceMetrics={showPerformanceMetrics}
      showTroubleshooting={showTroubleshooting}
      className={className}
      onClose={onClose}
    />
  );
};
