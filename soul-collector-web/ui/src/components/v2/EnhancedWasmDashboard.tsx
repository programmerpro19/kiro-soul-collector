/**
 * Enhanced WASM Dashboard V2 Component
 *
 * Enhanced v2 version of the WASM dashboard with active network filtering
 * and all v2 improvements integrated.
 */

import React from 'react';
import styled from 'styled-components';
import {
  ConnectedActiveNetworkDisplay,
  ConnectedCpuMonitor,
  ConnectedDiskMonitor,
  ConnectedMemoryDisplay,
  ConnectedSystemInfo,
} from '../metrics/connected';
import { ConnectedEnhancedGpuMonitor } from '../metrics/connected/ConnectedEnhancedGpuMonitor';
import { useTheme } from '../themes';

/**
 * V2 Metrics grid with compact spacing
 */
const V2MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: var(--spacing-v2-componentGap, 12px);
  width: 100%;
  padding: var(--spacing-v2-cardPadding, 14px);

  /* Responsive breakpoints */
  @media (max-width: 1200px) {
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: var(--spacing-v2-medium, 12px);
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: var(--spacing-v2-small, 6px);
    padding: var(--spacing-v2-medium, 12px);
  }

  @media (max-width: 480px) {
    gap: var(--spacing-v2-small, 6px);
    padding: var(--spacing-v2-small, 6px);
  }
`;

/**
 * Enhanced WASM Dashboard V2 Props
 */
export interface EnhancedWasmDashboardProps {
  /** Custom class name */
  className?: string;
  /** Whether to show GPU monitor (default: true) */
  showGpu?: boolean;
  /** Whether to show system info (default: true) */
  showSystemInfo?: boolean;
  /** Whether to show diagnostic information (default: false) */
  showDiagnostics?: boolean;
  /** Whether to show network filter controls (default: false) */
  showNetworkFilterControls?: boolean;
  /** Maximum number of network interfaces to display (default: 5) */
  maxNetworkInterfaces?: number;
}

/**
 * Enhanced WASM Dashboard V2 Component
 *
 * Complete dashboard showing all system metrics with WASM data and v2 enhancements:
 * - Active network interface filtering
 * - Enhanced GPU temperature handling
 * - Compact UI density
 * - Improved layout system
 */
export const EnhancedWasmDashboard: React.FC<EnhancedWasmDashboardProps> = ({
  className,
  showGpu = true,
  showSystemInfo = true,
  showDiagnostics = false,
  showNetworkFilterControls = false,
  maxNetworkInterfaces = 5,
}) => {
  const { themeConfig } = useTheme();

  return (
    <div className={className} data-testid="enhanced-wasm-dashboard-v2">
      <V2MetricsGrid theme={themeConfig}>
        {/* CPU Monitor */}
        <ConnectedCpuMonitor />

        {/* Memory Display */}
        <ConnectedMemoryDisplay />

        {/* Disk Monitor */}
        <ConnectedDiskMonitor />

        {/* Enhanced Active Network Display */}
        <ConnectedActiveNetworkDisplay
          maxInterfaces={maxNetworkInterfaces}
          showDiagnostics={showDiagnostics}
          showFilterControls={showNetworkFilterControls}
          filterConfig={{
            showOnlyActive: true,
            includeLoopback: false,
            fallbackInterfaces: ['en0', 'eth0', 'wlan0', 'WiFi', 'Ethernet'],
          }}
        />

        {/* Enhanced GPU Monitor (with temperature fix) */}
        {showGpu && <ConnectedEnhancedGpuMonitor />}

        {/* System Info */}
        {showSystemInfo && <ConnectedSystemInfo />}
      </V2MetricsGrid>
    </div>
  );
};
