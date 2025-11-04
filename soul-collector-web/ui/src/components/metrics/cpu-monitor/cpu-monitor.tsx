/**
 * CPU Monitor Component
 * Displays real-time CPU usage with CRT styling and theme integration
 */

import React from 'react';
import { ResponsiveHeading, ResponsiveText } from '../../../styles/responsive';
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
  frequency?: number; // Core frequency in MHz
}

/**
 * CPU Load Average Data Interface
 */
export interface CpuLoadAverage {
  oneMinute: number;
  fiveMinute: number;
  fifteenMinute: number;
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
  /** CPU model name (optional) */
  modelName?: string;
  /** CPU vendor (optional) */
  vendor?: string;
  /** CPU load averages (optional) */
  loadAverage?: CpuLoadAverage;
  /** CPU cache sizes in KB (optional) */
  cacheSize?: {
    l1?: number;
    l2?: number;
    l3?: number;
  };
  /** Number of threads (optional) */
  threadCount?: number;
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
    modelName,
    vendor,
    loadAverage,
    cacheSize,
    threadCount,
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
        <ResponsiveHeading level={2} theme={themeConfig}>
          CPU MONITOR
        </ResponsiveHeading>

        {/* CPU Information */}
        {(modelName || vendor) && (
          <div style={{ marginBottom: '16px', textAlign: 'center' }}>
            <ResponsiveText theme={themeConfig} size="medium">
              {vendor && `${vendor} `}
              {modelName}
            </ResponsiveText>
            {threadCount && (
              <ResponsiveText
                theme={themeConfig}
                size="small"
                style={{ display: 'block', opacity: 0.8 }}
              >
                {cores.length} Cores • {threadCount} Threads
              </ResponsiveText>
            )}
          </div>
        )}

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

          {cores.length > 0 && (
            <CpuStatItem>
              <CpuStatLabel>CORES:</CpuStatLabel>
              <CpuStatValue $usage={0}>{cores.length}</CpuStatValue>
            </CpuStatItem>
          )}
        </CpuOverallStats>

        {/* Load Average (if available) */}
        {loadAverage && (
          <CpuOverallStats style={{ marginTop: '12px' }}>
            <CpuStatItem>
              <CpuStatLabel>LOAD 1M:</CpuStatLabel>
              <CpuStatValue $usage={loadAverage.oneMinute > 1 ? 70 : 0}>
                {loadAverage.oneMinute.toFixed(2)}
              </CpuStatValue>
            </CpuStatItem>
            <CpuStatItem>
              <CpuStatLabel>LOAD 5M:</CpuStatLabel>
              <CpuStatValue $usage={loadAverage.fiveMinute > 1 ? 70 : 0}>
                {loadAverage.fiveMinute.toFixed(2)}
              </CpuStatValue>
            </CpuStatItem>
            <CpuStatItem>
              <CpuStatLabel>LOAD 15M:</CpuStatLabel>
              <CpuStatValue $usage={loadAverage.fifteenMinute > 1 ? 70 : 0}>
                {loadAverage.fifteenMinute.toFixed(2)}
              </CpuStatValue>
            </CpuStatItem>
          </CpuOverallStats>
        )}

        {/* Cache Information (if available) */}
        {cacheSize && (cacheSize.l1 || cacheSize.l2 || cacheSize.l3) && (
          <CpuOverallStats style={{ marginTop: '12px' }}>
            {cacheSize.l1 && (
              <CpuStatItem>
                <CpuStatLabel>L1:</CpuStatLabel>
                <CpuStatValue $usage={0}>{cacheSize.l1}KB</CpuStatValue>
              </CpuStatItem>
            )}
            {cacheSize.l2 && (
              <CpuStatItem>
                <CpuStatLabel>L2:</CpuStatLabel>
                <CpuStatValue $usage={0}>{cacheSize.l2}KB</CpuStatValue>
              </CpuStatItem>
            )}
            {cacheSize.l3 && (
              <CpuStatItem>
                <CpuStatLabel>L3:</CpuStatLabel>
                <CpuStatValue $usage={0}>{cacheSize.l3}KB</CpuStatValue>
              </CpuStatItem>
            )}
          </CpuOverallStats>
        )}

        {/* Individual CPU Cores */}
        <CpuCoresList>
          {cores.map(core => (
            <CpuCoreItem key={core.coreId}>
              <CpuCoreLabel>
                CORE {core.coreId.toString().padStart(2, '0')}:
                {core.frequency && (
                  <ResponsiveText
                    theme={themeConfig}
                    size="small"
                    style={{ marginLeft: '8px', opacity: 0.7 }}
                  >
                    {core.frequency}MHz
                  </ResponsiveText>
                )}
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
            <ResponsiveText theme={themeConfig} size="medium">
              No CPU core data available
            </ResponsiveText>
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
