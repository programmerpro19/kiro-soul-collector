/**
 * Settings Panel Component
 *
 * Provides a comprehensive settings interface for configuring
 * application behavior, metrics collection, and caching options.
 */

import React, { useCallback, useState } from 'react';
import styled from 'styled-components';
import {
  useAppSettings,
  useCacheConfig,
  usePerformanceStats,
} from '../../context';
import { useTheme } from '../themes';

/**
 * Settings container with CRT styling
 */
const SettingsContainer = styled.div`
  padding: 20px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: rgba(0, 0, 0, 0.3);
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  max-width: 800px;
  margin: 0 auto;
`;

const SettingsHeader = styled.h2`
  margin: 0 0 20px 0;
  font-size: 20px;
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  letter-spacing: 1px;
  text-align: center;
`;

const SettingsSection = styled.div`
  margin-bottom: 24px;
  padding: 16px;
  border: 1px solid ${props => props.theme.colors.secondary}40;
  background: rgba(0, 0, 0, 0.2);
`;

const SectionTitle = styled.h3`
  margin: 0 0 16px 0;
  font-size: 16px;
  color: ${props => props.theme.colors.accent};
  text-transform: uppercase;
  letter-spacing: 1px;
`;

const SettingRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding: 8px 0;

  &:last-child {
    margin-bottom: 0;
  }
`;

const SettingLabel = styled.label`
  font-size: 14px;
  color: ${props => props.theme.colors.primary};
  flex: 1;
  margin-right: 16px;
`;

const SettingControl = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const NumberInput = styled.input`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 4px 8px;
  font-family: inherit;
  font-size: 12px;
  width: 80px;
  text-align: right;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 4px ${props => props.theme.colors.glow};
  }
`;

const Checkbox = styled.input`
  appearance: none;
  width: 16px;
  height: 16px;
  border: 1px solid ${props => props.theme.colors.secondary};
  background: transparent;
  cursor: pointer;
  position: relative;

  &:checked {
    background: ${props => props.theme.colors.primary};

    &::after {
      content: '✓';
      position: absolute;
      top: -2px;
      left: 2px;
      color: ${props => props.theme.colors.background};
      font-size: 12px;
      font-weight: bold;
    }
  }

  &:focus {
    outline: none;
    box-shadow: 0 0 4px ${props => props.theme.colors.glow};
  }
`;

const Button = styled.button`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  padding: 8px 16px;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-transform: uppercase;
  letter-spacing: 1px;

  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 8px ${props => props.theme.colors.glow};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 8px;
  justify-content: center;
  margin-top: 20px;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin-top: 12px;
`;

const StatItem = styled.div`
  text-align: center;
  padding: 8px;
  border: 1px solid ${props => props.theme.colors.secondary}40;
  background: rgba(0, 0, 0, 0.2);
`;

const StatValue = styled.div`
  font-size: 18px;
  font-weight: bold;
  color: ${props => props.theme.colors.accent};
  margin-bottom: 4px;
`;

const StatLabel = styled.div`
  font-size: 10px;
  color: ${props => props.theme.colors.secondary};
  text-transform: uppercase;
  letter-spacing: 1px;
`;

/**
 * Settings Panel Props
 */
export interface SettingsPanelProps {
  /** Custom class name */
  className?: string;
  /** Whether to show performance stats */
  showPerformanceStats?: boolean;
  /** Callback when settings are saved */
  onSave?: () => void;
  /** Callback when settings are reset */
  onReset?: () => void;
}

/**
 * Settings Panel Component
 *
 * Comprehensive settings interface for the Soul Collector application.
 * Provides controls for metrics collection, caching, and performance tuning.
 */
export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  className,
  showPerformanceStats = true,
  onSave,
  onReset,
}) => {
  const { themeConfig } = useTheme();
  const { settings, updateSettings, resetSettings } = useAppSettings();
  const { cacheConfig, updateCacheConfig } = useCacheConfig();
  const performanceStats = usePerformanceStats();

  // Local state for form inputs
  const [localSettings, setLocalSettings] = useState(settings);
  const [localCacheConfig, setLocalCacheConfig] = useState(cacheConfig);
  const [hasChanges, setHasChanges] = useState(false);

  /**
   * Handle settings change
   */
  const handleSettingsChange = useCallback(
    (key: string, value: any) => {
      setLocalSettings(prev => {
        const updated = { ...prev, [key]: value };
        setHasChanges(JSON.stringify(updated) !== JSON.stringify(settings));
        return updated;
      });
    },
    [settings]
  );

  /**
   * Handle cache config change
   */
  const handleCacheConfigChange = useCallback(
    (key: string, value: any) => {
      setLocalCacheConfig(prev => {
        const updated = { ...prev, [key]: value };
        setHasChanges(JSON.stringify(updated) !== JSON.stringify(cacheConfig));
        return updated;
      });
    },
    [cacheConfig]
  );

  /**
   * Handle resource threshold change
   */
  const handleThresholdChange = useCallback((key: string, value: number) => {
    setLocalSettings(prev => ({
      ...prev,
      wasmConfig: {
        ...prev.wasmConfig,
        resource_thresholds: {
          ...prev.wasmConfig.resource_thresholds,
          [key]: value || 0,
        } as any,
      },
    }));
    setHasChanges(true);
  }, []);

  /**
   * Save settings
   */
  const handleSave = useCallback(() => {
    updateSettings(localSettings);
    updateCacheConfig(localCacheConfig);
    setHasChanges(false);
    onSave?.();
  }, [
    localSettings,
    localCacheConfig,
    updateSettings,
    updateCacheConfig,
    onSave,
  ]);

  /**
   * Reset settings
   */
  const handleReset = useCallback(() => {
    resetSettings();
    setLocalSettings(settings);
    setLocalCacheConfig(cacheConfig);
    setHasChanges(false);
    onReset?.();
  }, [resetSettings, settings, cacheConfig, onReset]);

  /**
   * Discard changes
   */
  const handleDiscard = useCallback(() => {
    setLocalSettings(settings);
    setLocalCacheConfig(cacheConfig);
    setHasChanges(false);
  }, [settings, cacheConfig]);

  return (
    <SettingsContainer className={className} theme={themeConfig}>
      <SettingsHeader theme={themeConfig}>
        SOUL COLLECTOR SETTINGS
      </SettingsHeader>

      {/* Metrics Collection Settings */}
      <SettingsSection theme={themeConfig}>
        <SectionTitle theme={themeConfig}>Metrics Collection</SectionTitle>

        <SettingRow>
          <SettingLabel>Polling Interval (ms)</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="100"
              max="10000"
              step="100"
              value={localSettings.pollingInterval}
              onChange={e =>
                handleSettingsChange(
                  'pollingInterval',
                  parseInt(e.target.value)
                )
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Enable Real-time Monitoring</SettingLabel>
          <SettingControl>
            <Checkbox
              theme={themeConfig}
              type="checkbox"
              checked={localSettings.enableMonitoring}
              onChange={e =>
                handleSettingsChange('enableMonitoring', e.target.checked)
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Enable Resource Events</SettingLabel>
          <SettingControl>
            <Checkbox
              theme={themeConfig}
              type="checkbox"
              checked={localSettings.enableResourceEvents}
              onChange={e =>
                handleSettingsChange('enableResourceEvents', e.target.checked)
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Auto-start on Load</SettingLabel>
          <SettingControl>
            <Checkbox
              theme={themeConfig}
              type="checkbox"
              checked={localSettings.autoStart}
              onChange={e =>
                handleSettingsChange('autoStart', e.target.checked)
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Max Retries</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="1"
              max="10"
              value={localSettings.maxRetries}
              onChange={e =>
                handleSettingsChange('maxRetries', parseInt(e.target.value))
              }
            />
          </SettingControl>
        </SettingRow>
      </SettingsSection>

      {/* Alert Thresholds */}
      <SettingsSection theme={themeConfig}>
        <SectionTitle theme={themeConfig}>Alert Thresholds</SectionTitle>

        <SettingRow>
          <SettingLabel>CPU Threshold (%)</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="1"
              max="100"
              value={
                localSettings.wasmConfig.resource_thresholds?.cpu_threshold ||
                80
              }
              onChange={e =>
                handleThresholdChange(
                  'cpu_threshold',
                  parseFloat(e.target.value)
                )
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Memory Threshold (%)</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="1"
              max="100"
              value={
                localSettings.wasmConfig.resource_thresholds
                  ?.memory_threshold || 90
              }
              onChange={e =>
                handleThresholdChange(
                  'memory_threshold',
                  parseFloat(e.target.value)
                )
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Disk Threshold (%)</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="1"
              max="100"
              value={
                localSettings.wasmConfig.resource_thresholds?.disk_threshold ||
                95
              }
              onChange={e =>
                handleThresholdChange(
                  'disk_threshold',
                  parseFloat(e.target.value)
                )
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Alert Cooldown (seconds)</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="10"
              max="300"
              value={
                localSettings.wasmConfig.resource_thresholds
                  ?.alert_cooldown_seconds || 60
              }
              onChange={e =>
                handleThresholdChange(
                  'alert_cooldown_seconds',
                  parseInt(e.target.value)
                )
              }
            />
          </SettingControl>
        </SettingRow>
      </SettingsSection>

      {/* Cache Settings */}
      <SettingsSection theme={themeConfig}>
        <SectionTitle theme={themeConfig}>Data Caching</SectionTitle>

        <SettingRow>
          <SettingLabel>Max History Size</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="10"
              max="1000"
              value={localCacheConfig.maxHistorySize}
              onChange={e =>
                handleCacheConfigChange(
                  'maxHistorySize',
                  parseInt(e.target.value)
                )
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Cache Retention (minutes)</SettingLabel>
          <SettingControl>
            <NumberInput
              theme={themeConfig}
              type="number"
              min="1"
              max="60"
              value={localCacheConfig.cacheRetentionTime / (60 * 1000)}
              onChange={e =>
                handleCacheConfigChange(
                  'cacheRetentionTime',
                  parseInt(e.target.value) * 60 * 1000
                )
              }
            />
          </SettingControl>
        </SettingRow>

        <SettingRow>
          <SettingLabel>Persist Cache</SettingLabel>
          <SettingControl>
            <Checkbox
              theme={themeConfig}
              type="checkbox"
              checked={localCacheConfig.persistCache}
              onChange={e =>
                handleCacheConfigChange('persistCache', e.target.checked)
              }
            />
          </SettingControl>
        </SettingRow>
      </SettingsSection>

      {/* Performance Stats */}
      {showPerformanceStats && (
        <SettingsSection theme={themeConfig}>
          <SectionTitle theme={themeConfig}>
            Performance Statistics
          </SectionTitle>

          <StatsGrid>
            <StatItem theme={themeConfig}>
              <StatValue theme={themeConfig}>
                {performanceStats.totalRequests}
              </StatValue>
              <StatLabel theme={themeConfig}>Total Requests</StatLabel>
            </StatItem>

            <StatItem theme={themeConfig}>
              <StatValue theme={themeConfig}>
                {performanceStats.successRate.toFixed(1)}%
              </StatValue>
              <StatLabel theme={themeConfig}>Success Rate</StatLabel>
            </StatItem>

            <StatItem theme={themeConfig}>
              <StatValue theme={themeConfig}>
                {performanceStats.failedRequests}
              </StatValue>
              <StatLabel theme={themeConfig}>Failed Requests</StatLabel>
            </StatItem>

            <StatItem theme={themeConfig}>
              <StatValue theme={themeConfig}>
                {performanceStats.averageResponseTime.toFixed(0)}ms
              </StatValue>
              <StatLabel theme={themeConfig}>Avg Response Time</StatLabel>
            </StatItem>
          </StatsGrid>
        </SettingsSection>
      )}

      {/* Action Buttons */}
      <ButtonGroup>
        <Button theme={themeConfig} onClick={handleSave} disabled={!hasChanges}>
          Save Changes
        </Button>

        <Button
          theme={themeConfig}
          onClick={handleDiscard}
          disabled={!hasChanges}
        >
          Discard Changes
        </Button>

        <Button theme={themeConfig} onClick={handleReset}>
          Reset to Defaults
        </Button>
      </ButtonGroup>
    </SettingsContainer>
  );
};
