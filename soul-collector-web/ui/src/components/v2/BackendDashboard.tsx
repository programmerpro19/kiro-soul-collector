/**
 * Backend Dashboard V2 Component (Enhanced)
 *
 * This is the enhanced v2 version of the backend dashboard.
 * Uses the new V2 layout system to prevent UI element overlap.
 */

import React from 'react';
import { useBackendMetrics } from '../../hooks/useBackendMetrics';
import { CRTHeading, CRTSubheading } from '../../styles/styled-components';
import { EnhancedConnectionStatus } from '../connection';
import { V2Layout, V2ModeNavigation } from '../layout';
import { ThemeSwitcher, useTheme } from '../themes';
import { EnhancedBackendDashboard } from './EnhancedBackendDashboard';

// Header Content Component
const HeaderContent: React.FC = () => (
  <>
    <CRTHeading>SOUL COLLECTOR V2</CRTHeading>
    <CRTSubheading>
      Data-Mancy Bridge :: Enhanced Full System Access
    </CRTSubheading>
  </>
);

/**
 * Backend Dashboard V2 Component
 * Uses the new V2 layout system to prevent UI element overlap
 */
export const BackendDashboardV2: React.FC = () => {
  const { themeConfig } = useTheme();
  const { isConnected, isConnecting, isFailed, error, lastUpdate } =
    useBackendMetrics({
      autoConnect: true, // Enable auto-connect for v2
    });

  // Determine connection status for mode navigation
  const connectionStatus =
    isFailed || error
      ? 'error'
      : isConnecting
        ? 'connecting'
        : isConnected
          ? 'connected'
          : 'disconnected';

  return (
    <V2Layout
      data-testid="backend-dashboard-v2"
      header={<HeaderContent />}
      modeNavigation={
        <V2ModeNavigation
          mode="backend"
          version="v2"
          connectionStatus={connectionStatus}
          connectionStatusComponent={
            <EnhancedConnectionStatus
              isConnected={isConnected}
              isConnecting={isConnecting}
              isFailed={isFailed}
              lastDataUpdate={lastUpdate}
              error={error}
              dataFreshnessThreshold={5000}
            />
          }
        />
      }
      themeSwitcher={<ThemeSwitcher />}
    >
      {/* Enhanced V2 Backend Dashboard with active network filtering and top processes */}
      <EnhancedBackendDashboard
        showDiagnostics={true}
        showNetworkFilterControls={true}
        maxNetworkInterfaces={5}
        showTopProcesses={true}
        maxProcesses={10}
        wsUrl="ws://localhost:8080/ws"
      />
    </V2Layout>
  );
};
