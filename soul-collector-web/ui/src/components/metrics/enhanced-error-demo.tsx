/**
 * Enhanced Error Handling Demo
 *
 * Demonstrates the enhanced error handling capabilities of the metrics components
 */

import React, { useState } from 'react';
import {
  ConnectedDiagnosticPanel,
  ConnectedDiskMonitor,
  ConnectedGpuMonitor,
  ConnectedNetworkDisplay,
} from './connected';

/**
 * Enhanced Error Demo Component
 *
 * Shows how the enhanced error handling works with diagnostic information
 */
export const EnhancedErrorDemo: React.FC = () => {
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showDiagnosticPanel, setShowDiagnosticPanel] = useState(false);

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h2 className="crt-text" style={{ marginBottom: '20px' }}>
        Enhanced Error Handling Demo
      </h2>

      <div style={{ marginBottom: '20px' }}>
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '8px',
          }}
        >
          <input
            type="checkbox"
            checked={showDiagnostics}
            onChange={e => setShowDiagnostics(e.target.checked)}
          />
          <span className="crt-text">Show Diagnostic Information</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="checkbox"
            checked={showDiagnosticPanel}
            onChange={e => setShowDiagnosticPanel(e.target.checked)}
          />
          <span className="crt-text">Show Diagnostic Panel</span>
        </label>
      </div>

      {showDiagnosticPanel && (
        <ConnectedDiagnosticPanel
          visible={true}
          showTechnicalDetails={true}
          showPerformanceMetrics={true}
          showTroubleshooting={true}
          onClose={() => setShowDiagnosticPanel(false)}
        />
      )}

      <div
        style={{
          display: 'grid',
          gap: '20px',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        }}
      >
        <ConnectedDiskMonitor
          showDiagnostics={showDiagnostics}
          className="enhanced-demo-component"
        />

        <ConnectedNetworkDisplay
          showDiagnostics={showDiagnostics}
          className="enhanced-demo-component"
        />

        <ConnectedGpuMonitor
          showDiagnostics={showDiagnostics}
          className="enhanced-demo-component"
        />
      </div>

      <div
        className="crt-text"
        style={{ marginTop: '20px', fontSize: '12px', opacity: 0.7 }}
      >
        <p>This demo shows the enhanced error handling capabilities:</p>
        <ul style={{ marginLeft: '20px' }}>
          <li>Detailed error states with specific failure information</li>
          <li>Manual retry mechanisms and diagnostic display</li>
          <li>Progressive loading states and availability indicators</li>
          <li>Comprehensive diagnostic panel with troubleshooting guidance</li>
        </ul>
      </div>
    </div>
  );
};
