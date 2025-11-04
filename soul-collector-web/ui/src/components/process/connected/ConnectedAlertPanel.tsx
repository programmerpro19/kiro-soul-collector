/**
 * Connected Alert Panel Component
 *
 * Alert Panel component connected to live resource events from the WASM bridge.
 * Automatically displays high usage alerts and resource events.
 */

import React from 'react';
import { useResourceEvents } from '../../../hooks';
import type { HighUsageAlert } from '../alert-panel';
import { AlertPanel } from '../alert-panel';

/**
 * Connected Alert Panel Props
 */
export interface ConnectedAlertPanelProps {
  /** Custom class name */
  className?: string;
  /** Maximum number of alerts to display */
  maxAlerts?: number;
  /** Whether to auto-dismiss alerts after a timeout */
  autoDismiss?: boolean;
  /** Auto-dismiss timeout in milliseconds */
  autoDismissTimeout?: number;
}

/**
 * Connected Alert Panel Component
 *
 * Wraps the AlertPanel component with live resource events from the metrics manager.
 * Handles real-time alerts, dismissal, and event management automatically.
 */
export const ConnectedAlertPanel: React.FC<ConnectedAlertPanelProps> = ({
  className,
  maxAlerts = 10,
}) => {
  const resourceEvents = useResourceEvents({
    maxAlerts: maxAlerts,
    enableConsoleLogging: import.meta.env.DEV,
  });

  /**
   * Transform resource events to alert data format
   */
  const transformAlertData = (): HighUsageAlert[] => {
    return resourceEvents.alerts;
  };

  /**
   * Handle alert dismissal
   */
  const handleDismissAlert = (alertId: string) => {
    // Remove the alert from the resource events
    // Note: This would require adding a dismiss method to useResourceEvents
    console.log('Dismissing alert:', alertId);
  };

  /**
   * Handle dismiss all alerts
   */
  const handleDismissAll = () => {
    resourceEvents.clearAlerts();
  };

  /**
   * Handle no alerts state
   */
  if (!resourceEvents.alerts.length) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No active alerts</div>
        <div
          className="crt-text"
          style={{ fontSize: '12px', opacity: 0.7, marginTop: '4px' }}
        >
          System resources are within normal thresholds
        </div>
      </div>
    );
  }

  // Transform alerts and render
  const alertData = transformAlertData();

  return (
    <AlertPanel
      alerts={alertData}
      onAlertDismiss={handleDismissAlert}
      onClearAll={handleDismissAll}
      className={className}
    />
  );
};
