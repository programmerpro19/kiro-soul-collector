/**
 * Alert Panel Component
 * Displays high usage alerts with history and dismissal functionality
 */

import React, { useMemo, useState } from 'react';
import { useTheme } from '../../themes';
import {
  AlertClearButton,
  AlertContent,
  AlertDetails,
  AlertDismissButton,
  AlertFilterSelect,
  AlertIcon,
  AlertItem,
  AlertList,
  AlertNoData,
  AlertPanelContainer,
  AlertPanelControls,
  AlertPanelHeader,
  AlertSeverityBadge,
  AlertStatItem,
  AlertStatLabel,
  AlertStats,
  AlertStatValue,
  AlertTimestamp,
  AlertTitle,
} from './alert-panel.styles';

/**
 * Resource Type Enum - matches Rust ResourceType
 */
export type ResourceType = 'CPU' | 'Memory' | 'Disk';

/**
 * Alert Severity Levels
 */
export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';

/**
 * High Usage Alert Interface - matches Rust HighUsageAlert
 */
export interface HighUsageAlert {
  id?: string; // Added for UI management
  process_name: string;
  pid: number;
  resource_type: ResourceType;
  usage_percentage: number;
  threshold: number;
  timestamp: number;
  dismissed?: boolean; // Added for UI management
}

/**
 * Alert Panel Props
 */
export interface AlertPanelProps {
  /** Array of high usage alerts */
  alerts: HighUsageAlert[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback when an alert is dismissed */
  onAlertDismiss?: (alertId: string) => void;
  /** Callback when all alerts are cleared */
  onClearAll?: () => void;
  /** Maximum number of alerts to display */
  maxAlerts?: number;
  /** Whether to show dismissed alerts */
  showDismissed?: boolean;
}

/**
 * Alert Panel Component
 * Renders high usage alerts with filtering, history, and dismissal
 */
export const AlertPanel: React.FC<AlertPanelProps> = ({
  alerts = [],
  isLoading = false,
  className,
  onAlertDismiss,
  onClearAll,
  maxAlerts = 100,
  showDismissed = false,
}) => {
  const { themeConfig } = useTheme();
  const [filterType, setFilterType] = useState<ResourceType | 'all'>('all');

  /**
   * Generate unique ID for alert if not provided
   */
  const alertsWithIds = useMemo(() => {
    return alerts.map((alert, index) => ({
      ...alert,
      id:
        alert.id ||
        `${alert.pid}-${alert.resource_type}-${alert.timestamp}-${index}`,
    }));
  }, [alerts]);

  /**
   * Calculate alert severity based on usage percentage and threshold
   */
  const getAlertSeverity = (
    usagePercentage: number,
    threshold: number
  ): AlertSeverity => {
    const overageRatio = usagePercentage / threshold;

    if (overageRatio >= 2.0) return 'critical'; // 200% of threshold
    if (overageRatio >= 1.5) return 'high'; // 150% of threshold
    if (overageRatio >= 1.2) return 'medium'; // 120% of threshold
    return 'low'; // Just above threshold
  };

  /**
   * Get severity color
   */
  const getSeverityColor = (severity: AlertSeverity): string => {
    switch (severity) {
      case 'critical':
        return '#ff0000';
      case 'high':
        return '#ff4444';
      case 'medium':
        return '#ffaa00';
      case 'low':
        return '#ffff44';
      default:
        return themeConfig.colors.primary;
    }
  };

  /**
   * Get resource type icon
   */
  const getResourceIcon = (resourceType: ResourceType): string => {
    switch (resourceType) {
      case 'CPU':
        return '⚡';
      case 'Memory':
        return '🧠';
      case 'Disk':
        return '💾';
      default:
        return '⚠️';
    }
  };

  /**
   * Format timestamp for display
   */
  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  };

  /**
   * Filter and sort alerts
   */
  const filteredAlerts = useMemo(() => {
    let filtered = alertsWithIds;

    // Filter by dismissed status
    if (!showDismissed) {
      filtered = filtered.filter(alert => !alert.dismissed);
    }

    // Filter by resource type
    if (filterType !== 'all') {
      filtered = filtered.filter(alert => alert.resource_type === filterType);
    }

    // Sort by timestamp (newest first)
    filtered.sort((a, b) => b.timestamp - a.timestamp);

    // Limit number of alerts
    return filtered.slice(0, maxAlerts);
  }, [alertsWithIds, showDismissed, filterType, maxAlerts]);

  /**
   * Calculate alert statistics
   */
  const alertStats = useMemo(() => {
    const activeAlerts = alertsWithIds.filter(alert => !alert.dismissed);
    const cpuAlerts = activeAlerts.filter(
      alert => alert.resource_type === 'CPU'
    ).length;
    const memoryAlerts = activeAlerts.filter(
      alert => alert.resource_type === 'Memory'
    ).length;
    const diskAlerts = activeAlerts.filter(
      alert => alert.resource_type === 'Disk'
    ).length;

    return {
      total: activeAlerts.length,
      cpu: cpuAlerts,
      memory: memoryAlerts,
      disk: diskAlerts,
    };
  }, [alertsWithIds]);

  /**
   * Handle alert dismissal
   */
  const handleAlertDismiss = (alertId: string) => {
    if (onAlertDismiss) {
      onAlertDismiss(alertId);
    }
  };

  /**
   * Handle clear all alerts
   */
  const handleClearAll = () => {
    if (onClearAll) {
      onClearAll();
    }
  };

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <AlertPanelContainer className={`crt-loading ${className || ''}`}>
        <AlertPanelHeader>HIGH USAGE ALERTS</AlertPanelHeader>
        <div className="crt-text">Loading alerts...</div>
      </AlertPanelContainer>
    );
  }

  return (
    <AlertPanelContainer className={className}>
      <AlertPanelHeader>HIGH USAGE ALERTS</AlertPanelHeader>

      {/* Alert Statistics */}
      <AlertStats>
        <AlertStatItem>
          <AlertStatLabel>TOTAL:</AlertStatLabel>
          <AlertStatValue $severity="medium">{alertStats.total}</AlertStatValue>
        </AlertStatItem>
        <AlertStatItem>
          <AlertStatLabel>CPU:</AlertStatLabel>
          <AlertStatValue $severity="low">{alertStats.cpu}</AlertStatValue>
        </AlertStatItem>
        <AlertStatItem>
          <AlertStatLabel>MEM:</AlertStatLabel>
          <AlertStatValue $severity="low">{alertStats.memory}</AlertStatValue>
        </AlertStatItem>
        <AlertStatItem>
          <AlertStatLabel>DISK:</AlertStatLabel>
          <AlertStatValue $severity="low">{alertStats.disk}</AlertStatValue>
        </AlertStatItem>
      </AlertStats>

      {/* Controls */}
      <AlertPanelControls>
        <AlertFilterSelect
          value={filterType}
          onChange={e => setFilterType(e.target.value as ResourceType | 'all')}
          className="crt-select"
        >
          <option value="all">All Resources</option>
          <option value="CPU">CPU Only</option>
          <option value="Memory">Memory Only</option>
          <option value="Disk">Disk Only</option>
        </AlertFilterSelect>

        {alertStats.total > 0 && onClearAll && (
          <AlertClearButton onClick={handleClearAll} className="crt-button">
            CLEAR ALL
          </AlertClearButton>
        )}
      </AlertPanelControls>

      {/* Alert List */}
      {filteredAlerts.length > 0 ? (
        <AlertList>
          {filteredAlerts.map(alert => {
            const severity = getAlertSeverity(
              alert.usage_percentage,
              alert.threshold
            );
            const severityColor = getSeverityColor(severity);

            return (
              <AlertItem
                key={alert.id}
                $severity={severity}
                $dismissed={alert.dismissed}
              >
                <AlertIcon $color={severityColor}>
                  {getResourceIcon(alert.resource_type)}
                </AlertIcon>

                <AlertContent>
                  <AlertTitle>
                    {alert.process_name} (PID: {alert.pid})
                    <AlertSeverityBadge
                      $severity={severity}
                      $color={severityColor}
                    >
                      {severity.toUpperCase()}
                    </AlertSeverityBadge>
                  </AlertTitle>

                  <AlertDetails>
                    {alert.resource_type} usage:{' '}
                    {alert.usage_percentage.toFixed(1)}% (threshold:{' '}
                    {alert.threshold.toFixed(1)}%)
                  </AlertDetails>

                  <AlertTimestamp>
                    {formatTimestamp(alert.timestamp)}
                  </AlertTimestamp>
                </AlertContent>

                {onAlertDismiss && !alert.dismissed && (
                  <AlertDismissButton
                    onClick={() => handleAlertDismiss(alert.id!)}
                    className="crt-button-small"
                  >
                    ✕
                  </AlertDismissButton>
                )}
              </AlertItem>
            );
          })}
        </AlertList>
      ) : (
        <AlertNoData className="crt-text">
          {filterType === 'all'
            ? showDismissed
              ? 'No alerts in history'
              : 'No active alerts'
            : `No ${filterType} alerts ${showDismissed ? 'in history' : 'active'}`}
        </AlertNoData>
      )}

      {alertsWithIds.length > maxAlerts && (
        <div
          className="crt-text"
          style={{ textAlign: 'center', marginTop: '10px', fontSize: '12px' }}
        >
          Showing {maxAlerts} of {alertsWithIds.length} alerts
        </div>
      )}
    </AlertPanelContainer>
  );
};
