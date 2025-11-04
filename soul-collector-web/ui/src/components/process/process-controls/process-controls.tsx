/**
 * Process Controls Component
 * Threshold configuration UI, monitoring toggle, and data export functionality
 */

import React, { useCallback, useState } from 'react';
import { useTheme } from '../../themes';
import {
  ControlButton,
  ControlInput,
  ControlLabel,
  ControlRow,
  ControlSection,
  ExportButtonGroup,
  ExportSection,
  ProcessControlsContainer,
  ProcessControlsHeader,
  SectionTitle,
  StatusIndicator,
  StatusText,
  ThresholdGrid,
  ThresholdInput,
  ThresholdInputGroup,
  ThresholdItem,
  ThresholdLabel,
  ThresholdUnit,
  ToggleSlider,
  ToggleSwitch,
} from './process-controls.styles';

/**
 * Resource Threshold Configuration
 */
export interface ResourceThreshold {
  cpu: number; // CPU usage percentage threshold
  memory: number; // Memory usage percentage threshold
  disk: number; // Disk usage percentage threshold
}

/**
 * Threshold Configuration with additional settings
 */
export interface ThresholdConfig extends ResourceThreshold {
  enabled: boolean; // Whether monitoring is enabled
  checkInterval: number; // Check interval in seconds
  alertCooldown: number; // Cooldown period in seconds
}

/**
 * Process Controls Props
 */
export interface ProcessControlsProps {
  /** Current threshold configuration */
  thresholds: ThresholdConfig;
  /** Whether process monitoring is currently active */
  isMonitoring: boolean;
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback when thresholds are updated */
  onThresholdsChange?: (thresholds: ThresholdConfig) => void;
  /** Callback when monitoring is toggled */
  onMonitoringToggle?: (enabled: boolean) => void;
  /** Callback for exporting process data */
  onExportProcessData?: (format: 'json' | 'csv') => void;
  /** Callback for exporting alert data */
  onExportAlertData?: (format: 'json' | 'csv') => void;
  /** Number of active processes being monitored */
  activeProcessCount?: number;
  /** Number of active alerts */
  activeAlertCount?: number;
}

/**
 * Process Controls Component
 * Provides threshold configuration, monitoring controls, and export functionality
 */
export const ProcessControls: React.FC<ProcessControlsProps> = ({
  thresholds,
  isMonitoring = false,
  isLoading = false,
  className,
  onThresholdsChange,
  onMonitoringToggle,
  onExportProcessData,
  onExportAlertData,
  activeProcessCount = 0,
  activeAlertCount = 0,
}) => {
  const {} = useTheme(); // Theme is applied via styled-components
  const [localThresholds, setLocalThresholds] =
    useState<ThresholdConfig>(thresholds);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  /**
   * Handle threshold value change
   */
  const handleThresholdChange = useCallback(
    (field: keyof ThresholdConfig, value: number | boolean) => {
      const newThresholds = { ...localThresholds, [field]: value };
      setLocalThresholds(newThresholds);
      setHasUnsavedChanges(true);
    },
    [localThresholds]
  );

  /**
   * Apply threshold changes
   */
  const handleApplyChanges = useCallback(() => {
    if (onThresholdsChange) {
      onThresholdsChange(localThresholds);
      setHasUnsavedChanges(false);
    }
  }, [localThresholds, onThresholdsChange]);

  /**
   * Reset to original thresholds
   */
  const handleResetChanges = useCallback(() => {
    setLocalThresholds(thresholds);
    setHasUnsavedChanges(false);
  }, [thresholds]);

  /**
   * Handle monitoring toggle
   */
  const handleMonitoringToggle = useCallback(() => {
    if (onMonitoringToggle) {
      onMonitoringToggle(!isMonitoring);
    }
  }, [isMonitoring, onMonitoringToggle]);

  /**
   * Handle export actions
   */
  const handleExport = useCallback(
    (type: 'process' | 'alert', format: 'json' | 'csv') => {
      if (type === 'process' && onExportProcessData) {
        onExportProcessData(format);
      } else if (type === 'alert' && onExportAlertData) {
        onExportAlertData(format);
      }
    },
    [onExportProcessData, onExportAlertData]
  );

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <ProcessControlsContainer className={`crt-loading ${className || ''}`}>
        <ProcessControlsHeader>
          PROCESS MONITORING CONTROLS
        </ProcessControlsHeader>
        <div className="crt-text">Loading configuration...</div>
      </ProcessControlsContainer>
    );
  }

  return (
    <ProcessControlsContainer className={className}>
      <ProcessControlsHeader>PROCESS MONITORING CONTROLS</ProcessControlsHeader>

      {/* Monitoring Status and Toggle */}
      <ControlSection>
        <SectionTitle>MONITORING STATUS</SectionTitle>

        <ControlRow>
          <ControlLabel>Process Monitoring:</ControlLabel>
          <ToggleSwitch
            $enabled={isMonitoring}
            onClick={handleMonitoringToggle}
          >
            <ToggleSlider $enabled={isMonitoring} />
          </ToggleSwitch>
          <StatusIndicator $active={isMonitoring}>
            <StatusText>{isMonitoring ? 'ACTIVE' : 'INACTIVE'}</StatusText>
          </StatusIndicator>
        </ControlRow>

        <ControlRow>
          <ControlLabel>Active Processes:</ControlLabel>
          <StatusText>{activeProcessCount}</StatusText>
        </ControlRow>

        <ControlRow>
          <ControlLabel>Active Alerts:</ControlLabel>
          <StatusText $alert={activeAlertCount > 0}>
            {activeAlertCount}
          </StatusText>
        </ControlRow>
      </ControlSection>

      {/* Threshold Configuration */}
      <ControlSection>
        <SectionTitle>RESOURCE THRESHOLDS</SectionTitle>

        <ThresholdGrid>
          <ThresholdItem>
            <ThresholdLabel>CPU Usage Threshold:</ThresholdLabel>
            <ThresholdInputGroup>
              <ThresholdInput
                type="number"
                min="1"
                max="100"
                value={localThresholds.cpu}
                onChange={e =>
                  handleThresholdChange('cpu', parseFloat(e.target.value) || 0)
                }
              />
              <ThresholdUnit>%</ThresholdUnit>
            </ThresholdInputGroup>
          </ThresholdItem>

          <ThresholdItem>
            <ThresholdLabel>Memory Usage Threshold:</ThresholdLabel>
            <ThresholdInputGroup>
              <ThresholdInput
                type="number"
                min="1"
                max="100"
                value={localThresholds.memory}
                onChange={e =>
                  handleThresholdChange(
                    'memory',
                    parseFloat(e.target.value) || 0
                  )
                }
              />
              <ThresholdUnit>%</ThresholdUnit>
            </ThresholdInputGroup>
          </ThresholdItem>

          <ThresholdItem>
            <ThresholdLabel>Disk Usage Threshold:</ThresholdLabel>
            <ThresholdInputGroup>
              <ThresholdInput
                type="number"
                min="1"
                max="100"
                value={localThresholds.disk}
                onChange={e =>
                  handleThresholdChange('disk', parseFloat(e.target.value) || 0)
                }
              />
              <ThresholdUnit>%</ThresholdUnit>
            </ThresholdInputGroup>
          </ThresholdItem>
        </ThresholdGrid>

        <ControlRow>
          <ControlLabel>Check Interval:</ControlLabel>
          <ControlInput
            type="number"
            min="1"
            max="300"
            value={localThresholds.checkInterval}
            onChange={e =>
              handleThresholdChange(
                'checkInterval',
                parseInt(e.target.value) || 1
              )
            }
          />
          <span className="crt-text">seconds</span>
        </ControlRow>

        <ControlRow>
          <ControlLabel>Alert Cooldown:</ControlLabel>
          <ControlInput
            type="number"
            min="0"
            max="3600"
            value={localThresholds.alertCooldown}
            onChange={e =>
              handleThresholdChange(
                'alertCooldown',
                parseInt(e.target.value) || 0
              )
            }
          />
          <span className="crt-text">seconds</span>
        </ControlRow>

        {/* Apply/Reset Buttons */}
        {hasUnsavedChanges && (
          <ControlRow style={{ marginTop: '16px', gap: '12px' }}>
            <ControlButton
              onClick={handleApplyChanges}
              className="crt-button-primary"
            >
              APPLY CHANGES
            </ControlButton>
            <ControlButton
              onClick={handleResetChanges}
              className="crt-button-secondary"
            >
              RESET
            </ControlButton>
          </ControlRow>
        )}
      </ControlSection>

      {/* Data Export */}
      <ControlSection>
        <SectionTitle>DATA EXPORT</SectionTitle>

        <ExportSection>
          <div>
            <ControlLabel>Process Data:</ControlLabel>
            <ExportButtonGroup>
              <ControlButton
                onClick={() => handleExport('process', 'json')}
                disabled={!onExportProcessData}
                className="crt-button-small"
              >
                JSON
              </ControlButton>
              <ControlButton
                onClick={() => handleExport('process', 'csv')}
                disabled={!onExportProcessData}
                className="crt-button-small"
              >
                CSV
              </ControlButton>
            </ExportButtonGroup>
          </div>

          <div>
            <ControlLabel>Alert Data:</ControlLabel>
            <ExportButtonGroup>
              <ControlButton
                onClick={() => handleExport('alert', 'json')}
                disabled={!onExportAlertData}
                className="crt-button-small"
              >
                JSON
              </ControlButton>
              <ControlButton
                onClick={() => handleExport('alert', 'csv')}
                disabled={!onExportAlertData}
                className="crt-button-small"
              >
                CSV
              </ControlButton>
            </ExportButtonGroup>
          </div>
        </ExportSection>
      </ControlSection>
    </ProcessControlsContainer>
  );
};
