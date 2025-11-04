/**
 * CPU Monitor Component
 * Displays real-time CPU usage with CRT styling and theme integration
 */

import React from 'react';
import { useTheme } from '../../themes';
import {
  CpuContainer,
  CpuCoreBar,
  CpuCoreFill,
  CpuCoreItem,
  CpuCoreLabel,
  CpuCoresList,
  CpuCoreValue,
  CpuHeader,
  CpuOverallStats,
  CpuStatItem,
  CpuStatLabel,
  CpuStatValue,
} from './cpu-monitor.styles';

/**
 * CPU Core Data Interface
 */
export interface CpuCoreData {
  coreId: number;
  usage: number; // Percentage 0-100
}

/**
 * CPU Monitor Props
 */
export interface CpuMonitorProps {
  /** Array of CPU core usage data */
  cores: CpuCoreData[];
  /** Overall CPU usage percentage */
  overallUsage: number;
  /** CPU temperature in Celsius (optional) */
  temperature?: number;
  /** CPU frequency in GHz (optional) */
  frequency?: number;
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
}

/**
 * CPU Monitor Component
 * Renders CPU usage data with theme-aware CRT styling
 */
export const CpuMonitor: React.FC<CpuMonitorProps> = React.memo(
  ({
    cores = [],
    overallUsage = 0,
    temperature,
    frequency,
    isLoading = false,
    className,
  }) => {
    const { themeConfig } = useTheme();

    /**
     * Format percentage value for display
     */
    const formatPercentage = (value: number): string => {
      return `${Math.round(value)}%`;
    };

    /**
     * Get usage color based on percentage
     */
    const getUsageColor = (usage: number): string => {
      if (usage >= 90) return '#ff4444'; // High usage - red
      if (usage >= 70) return '#ffff44'; // Medium-high usage - yellow
      return themeConfig.colors.primary; // Normal usage - theme color
    };

    /**
     * Render loading state
     */
    if (isLoading) {
      return (
        <CpuContainer className={`crt-loading ${className || ''}`}>
          <CpuHeader>CPU MONITOR</CpuHeader>
          <div className="crt-text">Collecting CPU metrics...</div>
        </CpuContainer>
      );
    }

    return (
      <CpuContainer className={className}>
        <CpuHeader>CPU MONITOR</CpuHeader>

        {/* Overall CPU Statistics */}
        <CpuOverallStats>
          <CpuStatItem>
            <CpuStatLabel>OVERALL:</CpuStatLabel>
            <CpuStatValue $usage={overallUsage}>
              {formatPercentage(overallUsage)}
            </CpuStatValue>
          </CpuStatItem>

          {temperature !== undefined && (
            <CpuStatItem>
              <CpuStatLabel>TEMP:</CpuStatLabel>
              <CpuStatValue $usage={temperature > 80 ? 90 : 0}>
                {Math.round(temperature)}°C
              </CpuStatValue>
            </CpuStatItem>
          )}

          {frequency !== undefined && (
            <CpuStatItem>
              <CpuStatLabel>FREQ:</CpuStatLabel>
              <CpuStatValue $usage={0}>{frequency.toFixed(2)}GHz</CpuStatValue>
            </CpuStatItem>
          )}
        </CpuOverallStats>

        {/* Individual CPU Cores */}
        <CpuCoresList>
          {cores.map(core => (
            <CpuCoreItem key={core.coreId}>
              <CpuCoreLabel>
                CORE {core.coreId.toString().padStart(2, '0')}:
              </CpuCoreLabel>

              <CpuCoreBar>
                <CpuCoreFill
                  $progress={core.usage}
                  $color={getUsageColor(core.usage)}
                />
              </CpuCoreBar>

              <CpuCoreValue $usage={core.usage}>
                {formatPercentage(core.usage)}
              </CpuCoreValue>
            </CpuCoreItem>
          ))}
        </CpuCoresList>

        {cores.length === 0 && (
          <div
            className="crt-text"
            style={{ textAlign: 'center', padding: '20px' }}
          >
            No CPU core data available
          </div>
        )}
      </CpuContainer>
    );
  },
  (prevProps, nextProps) => {
    // Custom comparison for performance optimization
    return (
      prevProps.overallUsage === nextProps.overallUsage &&
      prevProps.temperature === nextProps.temperature &&
      prevProps.frequency === nextProps.frequency &&
      prevProps.isLoading === nextProps.isLoading &&
      prevProps.className === nextProps.className &&
      prevProps.cores.length === nextProps.cores.length &&
      prevProps.cores.every(
        (core, index) =>
          core.coreId === nextProps.cores[index]?.coreId &&
          core.usage === nextProps.cores[index]?.usage
      )
    );
  }
);
