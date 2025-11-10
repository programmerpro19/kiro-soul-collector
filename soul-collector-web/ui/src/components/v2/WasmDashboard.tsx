/**
 * WASM Dashboard V2 Component (Enhanced)
 *
 * This is the enhanced v2 version of the WASM dashboard.
 * Uses the new V2 layout system to prevent UI element overlap.
 */

import React from 'react';
import { CRTHeading, CRTSubheading } from '../../styles/styled-components';
import { V2Layout, V2ModeNavigation } from '../layout';
import { ThemeSwitcher } from '../themes';
import { EnhancedWasmDashboard } from './EnhancedWasmDashboard';

// Header Content Component
const HeaderContent: React.FC = () => (
  <>
    <CRTHeading>SOUL COLLECTOR V2</CRTHeading>
    <CRTSubheading>Data-Mancy Bridge :: Enhanced System Monitor</CRTSubheading>
  </>
);

/**
 * WASM Dashboard V2 Component
 * Uses the new V2 layout system to prevent UI element overlap
 */
export const WasmDashboardV2: React.FC = () => {
  return (
    <V2Layout
      data-testid="wasm-dashboard-v2"
      header={<HeaderContent />}
      modeNavigation={
        <V2ModeNavigation
          mode="wasm"
          version="v2"
          connectionStatus="connected"
        />
      }
      themeSwitcher={<ThemeSwitcher />}
    >
      {/* Enhanced V2 WASM Dashboard with active network filtering */}
      <EnhancedWasmDashboard
        showDiagnostics={false}
        showNetworkFilterControls={false}
        maxNetworkInterfaces={5}
      />
    </V2Layout>
  );
};
