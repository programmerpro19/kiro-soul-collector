/**
 * Active Network Display Component
 *
 * Enhanced network display component that applies active filtering logic
 * to show only network interfaces with active traffic, matching CLI behavior.
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  createRealTimeNetworkFilter,
  DEFAULT_NETWORK_FILTER_CONFIG,
  getNetworkInterfaceStats,
  transformAndFilterBackendNetworkData,
  transformAndFilterWasmNetworkData,
  type NetworkFilterConfig,
  type NetworkInterface,
} from '../../../utils/networkFiltering';
import { useTheme } from '../../themes';
import type {
  NetworkAvailability,
  NetworkData,
  NetworkError,
} from './network-display';
import { NetworkDisplay } from './network-display';

/**
 * Active Network Display Props
 */
export interface ActiveNetworkDisplayProps {
  /** Raw network interface data from WASM or backend */
  rawInterfaces: NetworkInterface[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Error information */
  error?: NetworkError | null;
  /** Availability status */
  availability?: NetworkAvailability | null;
  /** Whether to show diagnostic information */
  showDiagnostics?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback for retry attempts */
  onRetry?: () => void;
  /** Callback for clearing errors */
  onClearError?: () => void;
  /** Callback for running diagnostics */
  onRunDiagnostics?: () => void;
  /** Network filtering configuration */
  filterConfig?: Partial<NetworkFilterConfig>;
  /** Maximum number of interfaces to display */
  maxInterfaces?: number;
  /** Whether to show filtering controls */
  showFilterControls?: boolean;
  /** Data source type for appropriate transformation */
  dataSource?: 'wasm' | 'backend';
}

/**
 * Active Network Display Component
 *
 * Wraps the NetworkDisplay component with active filtering logic.
 * Automatically filters interfaces to show only those with active traffic,
 * with fallback logic matching the CLI behavior.
 */
export const ActiveNetworkDisplay: React.FC<ActiveNetworkDisplayProps> = ({
  rawInterfaces = [],
  isLoading = false,
  error = null,
  availability = null,
  showDiagnostics = false,
  className,
  onRetry,
  onClearError,
  onRunDiagnostics,
  filterConfig = {},
  maxInterfaces = 10,
  showFilterControls = false,
  dataSource = 'wasm',
}) => {
  const { themeConfig } = useTheme();

  // Merge filter configuration with defaults
  const fullFilterConfig = useMemo(
    () => ({
      ...DEFAULT_NETWORK_FILTER_CONFIG,
      ...filterConfig,
    }),
    [filterConfig]
  );

  // State for filter controls
  const [localFilterConfig, setLocalFilterConfig] = useState(fullFilterConfig);
  const [showAllInterfaces, setShowAllInterfaces] = useState(false);

  // Create real-time filter function
  const realTimeFilter = useMemo(
    () => createRealTimeNetworkFilter(localFilterConfig),
    [localFilterConfig]
  );

  /**
   * Transform and filter network data based on data source
   */
  const filteredNetworkData = useMemo((): NetworkData[] => {
    if (!rawInterfaces || rawInterfaces.length === 0) {
      return [];
    }

    let transformedData: NetworkData[];

    if (showAllInterfaces) {
      // Show all interfaces without filtering
      transformedData =
        dataSource === 'backend'
          ? transformAndFilterBackendNetworkData(rawInterfaces, {
              ...localFilterConfig,
              showOnlyActive: false,
            })
          : transformAndFilterWasmNetworkData(rawInterfaces, {
              ...localFilterConfig,
              showOnlyActive: false,
            });
    } else {
      // Apply active filtering
      transformedData =
        dataSource === 'backend'
          ? transformAndFilterBackendNetworkData(
              rawInterfaces,
              localFilterConfig
            )
          : transformAndFilterWasmNetworkData(rawInterfaces, localFilterConfig);
    }

    // Limit to max interfaces
    return transformedData.slice(0, maxInterfaces);
  }, [
    rawInterfaces,
    localFilterConfig,
    maxInterfaces,
    showAllInterfaces,
    dataSource,
  ]);

  /**
   * Calculate network statistics for diagnostics
   */
  const networkStats = useMemo(
    () => getNetworkInterfaceStats(rawInterfaces),
    [rawInterfaces]
  );

  /**
   * Enhanced availability status with filtering information
   */
  const enhancedAvailability = useMemo((): NetworkAvailability | null => {
    if (!availability) return null;

    return {
      ...availability,
      reason:
        availability.reason ||
        (networkStats.active === 0 && networkStats.total > 0
          ? 'No active network interfaces detected'
          : availability.reason),
      supportedFeatures: {
        ...availability.supportedFeatures,
        // activeFiltering: true, // Custom property not in base interface
        // interfaceTypeDetection: true, // Custom property not in base interface
        // trafficAnalysis: networkStats.withTraffic > 0, // Custom property not in base interface
      },
    };
  }, [availability, networkStats]);

  /**
   * Handle filter configuration changes
   */
  const handleFilterConfigChange = useCallback(
    (key: keyof NetworkFilterConfig, value: any) => {
      setLocalFilterConfig(prev => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  /**
   * Toggle showing all interfaces
   */
  const handleToggleShowAll = useCallback(() => {
    setShowAllInterfaces(prev => !prev);
  }, []);

  /**
   * Reset filter configuration to defaults
   */
  const handleResetFilters = useCallback(() => {
    setLocalFilterConfig(fullFilterConfig);
    setShowAllInterfaces(false);
  }, [fullFilterConfig]);

  /**
   * Render filter controls
   */
  const renderFilterControls = () => {
    if (!showFilterControls) return null;

    return (
      <div
        className="crt-filter-controls"
        style={{
          border: `1px solid ${themeConfig.colors.secondary}`,
          padding: '12px',
          margin: '8px 0',
          backgroundColor: `${themeConfig.colors.secondary}08`,
        }}
      >
        <div
          className="crt-text"
          style={{
            color: themeConfig.colors.primary,
            fontSize: '12px',
            fontWeight: 'bold',
            marginBottom: '8px',
          }}
        >
          NETWORK FILTER CONTROLS
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            alignItems: 'center',
          }}
        >
          {/* Show All Toggle */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="checkbox"
              checked={showAllInterfaces}
              onChange={handleToggleShowAll}
              style={{ accentColor: themeConfig.colors.primary }}
            />
            <span className="crt-text" style={{ fontSize: '11px' }}>
              Show All Interfaces
            </span>
          </label>

          {/* Active Only Toggle */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="checkbox"
              checked={localFilterConfig.showOnlyActive}
              onChange={e =>
                handleFilterConfigChange('showOnlyActive', e.target.checked)
              }
              disabled={showAllInterfaces}
              style={{ accentColor: themeConfig.colors.primary }}
            />
            <span className="crt-text" style={{ fontSize: '11px' }}>
              Active Traffic Only
            </span>
          </label>

          {/* Include Loopback Toggle */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="checkbox"
              checked={localFilterConfig.includeLoopback}
              onChange={e =>
                handleFilterConfigChange('includeLoopback', e.target.checked)
              }
              style={{ accentColor: themeConfig.colors.primary }}
            />
            <span className="crt-text" style={{ fontSize: '11px' }}>
              Include Loopback
            </span>
          </label>

          {/* Reset Button */}
          <button
            onClick={handleResetFilters}
            className="crt-interactive"
            style={{
              background: 'transparent',
              border: `1px solid ${themeConfig.colors.accent}`,
              color: themeConfig.colors.accent,
              padding: '4px 8px',
              cursor: 'pointer',
              fontSize: '11px',
            }}
          >
            RESET
          </button>
        </div>

        {/* Statistics Display */}
        <div
          className="crt-text"
          style={{
            fontSize: '10px',
            opacity: 0.7,
            marginTop: '8px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <span>Total: {networkStats.total}</span>
          <span>Up: {networkStats.up}</span>
          <span>Active: {networkStats.active}</span>
          <span>With Traffic: {networkStats.withTraffic}</span>
          <span>Showing: {filteredNetworkData.length}</span>
        </div>
      </div>
    );
  };

  /**
   * Render active interface indicators
   */
  const renderActiveIndicators = () => {
    if (!showDiagnostics || rawInterfaces.length === 0) return null;

    const activeCount = rawInterfaces.filter(
      iface => iface.bytes_received > 0 || iface.bytes_transmitted > 0
    ).length;

    const upCount = rawInterfaces.filter(iface => iface.is_up).length;

    return (
      <div
        className="crt-active-indicators"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 12px',
          margin: '8px 0',
          border: `1px solid ${themeConfig.colors.secondary}`,
          backgroundColor: `${themeConfig.colors.secondary}05`,
        }}
      >
        <div className="crt-text" style={{ fontSize: '11px' }}>
          <span style={{ color: themeConfig.colors.primary }}>
            Active Filtering: {localFilterConfig.showOnlyActive ? 'ON' : 'OFF'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '12px', fontSize: '11px' }}>
          <span className="crt-text">
            <span style={{ color: '#44ff44' }}>●</span> Up: {upCount}
          </span>
          <span className="crt-text">
            <span style={{ color: themeConfig.colors.accent }}>●</span> Active:{' '}
            {activeCount}
          </span>
          <span className="crt-text">
            <span style={{ color: themeConfig.colors.primary }}>●</span> Shown:{' '}
            {filteredNetworkData.length}
          </span>
        </div>
      </div>
    );
  };

  /**
   * Enhanced error with filtering context
   */
  const enhancedError = useMemo((): NetworkError | null => {
    if (!error) return null;

    // Add filtering context to error message
    const contextMessage =
      networkStats.total > 0 && filteredNetworkData.length === 0
        ? ` (${networkStats.total} interfaces available but none match active filter criteria)`
        : '';

    return {
      ...error,
      message: error.message + contextMessage,
      details:
        error.details ||
        `Filter Config: ${JSON.stringify(localFilterConfig, null, 2)}`,
    };
  }, [
    error,
    networkStats.total,
    filteredNetworkData.length,
    localFilterConfig,
  ]);

  return (
    <div className={className}>
      {/* Filter Controls */}
      {renderFilterControls()}

      {/* Active Indicators */}
      {renderActiveIndicators()}

      {/* Main Network Display */}
      <NetworkDisplay
        interfaces={filteredNetworkData}
        isLoading={isLoading}
        error={enhancedError}
        availability={enhancedAvailability}
        showDiagnostics={showDiagnostics}
        onRetry={onRetry}
        onClearError={onClearError}
        onRunDiagnostics={onRunDiagnostics}
      />

      {/* No Active Interfaces Message */}
      {!isLoading &&
        !error &&
        rawInterfaces.length > 0 &&
        filteredNetworkData.length === 0 && (
          <div
            className="crt-no-active-panel"
            style={{
              textAlign: 'center',
              padding: '16px',
              margin: '8px 0',
              border: `1px solid ${themeConfig.colors.secondary}`,
              backgroundColor: `${themeConfig.colors.secondary}08`,
            }}
          >
            <div className="crt-text" style={{ marginBottom: '8px' }}>
              No active network interfaces found
            </div>
            <div
              className="crt-text"
              style={{ fontSize: '12px', opacity: 0.7 }}
            >
              {networkStats.total} interface
              {networkStats.total !== 1 ? 's' : ''} detected, but{' '}
              {networkStats.active === 0
                ? 'none have active traffic'
                : 'none match filter criteria'}
            </div>
            {showFilterControls && (
              <div
                className="crt-text"
                style={{ fontSize: '11px', opacity: 0.6, marginTop: '8px' }}
              >
                Try adjusting filter settings or enabling "Show All Interfaces"
              </div>
            )}
          </div>
        )}
    </div>
  );
};

/**
 * Default export
 */
export default ActiveNetworkDisplay;
