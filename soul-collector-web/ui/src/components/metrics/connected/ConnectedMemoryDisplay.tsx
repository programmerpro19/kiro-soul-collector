/**
 * Connected Memory Display Component
 *
 * Memory Display component connected to live WASM data through metrics hooks.
 * Automatically fetches and displays real-time memory usage data.
 */

import React from 'react';
import { useMetricsManager } from '../../../hooks';
import { MemoryData, MemoryDisplay } from '../memory-display';

/**
 * Connected Memory Display Props
 */
export interface ConnectedMemoryDisplayProps {
  /** Custom class name */
  className?: string;
}

/**
 * Connected Memory Display Component
 *
 * Wraps the MemoryDisplay component with live data from the metrics manager.
 * Handles loading states, errors, and data transformation automatically.
 */
export const ConnectedMemoryDisplay: React.FC<ConnectedMemoryDisplayProps> = ({
  className,
}) => {
  const metricsManager = useMetricsManager({
    pollingInterval: 1000,
    enableMonitoring: true,
  });

  /**
   * Transform WASM memory data to component format
   */
  const transformMemoryData = (): MemoryData => {
    const { memory } = metricsManager.metrics;

    if (!memory) {
      return {
        total: 0,
        used: 0,
        available: 0,
      };
    }

    return {
      total: memory.total,
      used: memory.used,
      available: memory.available,
      cached: memory.free > 0 ? undefined : undefined, // WASM data doesn't include cached
      buffers: undefined, // WASM data doesn't include buffers
      swapTotal: memory.swap_total > 0 ? memory.swap_total : undefined,
      swapUsed: memory.swap_used > 0 ? memory.swap_used : undefined,
    };
  };

  /**
   * Handle error state
   */
  if (metricsManager.hasErrors && metricsManager.error) {
    return (
      <div className={`crt-error ${className || ''}`}>
        <div className="crt-text" style={{ color: '#ff4444' }}>
          Memory Monitor Error: {metricsManager.error.message}
        </div>
        <button
          onClick={metricsManager.clearErrors}
          style={{
            marginTop: '8px',
            background: 'transparent',
            border: '1px solid #ff4444',
            color: '#ff4444',
            padding: '4px 8px',
            cursor: 'pointer',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  /**
   * Handle loading state
   */
  if (metricsManager.isLoading || !metricsManager.isInitialized) {
    return (
      <MemoryDisplay
        memory={{ total: 0, used: 0, available: 0 }}
        isLoading={true}
        className={className}
      />
    );
  }

  /**
   * Handle no data state
   */
  if (!metricsManager.metrics.memory) {
    return (
      <div className={`crt-no-data ${className || ''}`}>
        <div className="crt-text">No memory data available</div>
        <button
          onClick={metricsManager.refresh}
          style={{
            marginTop: '8px',
            background: 'transparent',
            border: '1px solid currentColor',
            color: 'inherit',
            padding: '4px 8px',
            cursor: 'pointer',
          }}
        >
          Refresh
        </button>
      </div>
    );
  }

  // Render with live data
  const memoryData = transformMemoryData();

  return (
    <MemoryDisplay
      memory={memoryData}
      isLoading={metricsManager.isFetching}
      className={className}
    />
  );
};
