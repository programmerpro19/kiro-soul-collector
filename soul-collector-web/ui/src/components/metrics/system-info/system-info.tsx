/**
 * System Info Component
 * Displays system information with CRT styling and theme integration
 */

import React from 'react';
import { useTheme } from '../../themes';
import {
  SystemBadge,
  SystemContainer,
  SystemGrid,
  SystemHeader,
  SystemInfoItem,
  SystemInfoLabel,
  SystemInfoList,
  SystemInfoValue,
  SystemSection,
  SystemSectionTitle,
  SystemStatusIndicator,
  SystemUptimeBar,
  SystemUptimeFill,
  SystemUptimeLabel,
} from './system-info.styles';

/**
 * System Information Data Interface
 */
export interface SystemData {
  /** Operating system name */
  osName: string;
  /** OS version */
  osVersion: string;
  /** Kernel version */
  kernelVersion: string;
  /** System hostname */
  hostname: string;
  /** System uptime in seconds */
  uptime: number;
  /** CPU architecture */
  architecture?: string;
  /** Number of CPU cores */
  cpuCores?: number;
  /** Total system memory in bytes */
  totalMemory?: number;
  /** System boot time timestamp */
  bootTime?: number;
  /** Current system load average (optional) */
  loadAverage?: number[];
  /** Number of running processes (optional) */
  processCount?: number;
  /** System timezone (optional) */
  timezone?: string;
}

/**
 * System Info Props
 */
export interface SystemInfoProps {
  /** System information data */
  system: SystemData;
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
}

/**
 * System Info Component
 * Renders system information with theme-aware CRT styling
 */
export const SystemInfo: React.FC<SystemInfoProps> = ({
  system,
  isLoading = false,
  className,
}) => {
  const { themeConfig } = useTheme();

  /**
   * Format uptime to human readable format
   */
  const formatUptime = (seconds: number): string => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  /**
   * Format bytes to human readable format
   */
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  /**
   * Format boot time to readable date
   */
  const formatBootTime = (timestamp: number): string => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString();
  };

  /**
   * Get uptime percentage (assuming max 365 days = 100%)
   */
  const getUptimePercentage = (seconds: number): number => {
    const maxSeconds = 365 * 24 * 60 * 60; // 1 year
    return Math.min(100, (seconds / maxSeconds) * 100);
  };

  /**
   * Get system health status based on load average
   */
  const getSystemHealth = (): { status: string; color: string } => {
    if (!system.loadAverage || system.loadAverage.length === 0) {
      return { status: 'UNKNOWN', color: '#ffff44' };
    }

    const load = system.loadAverage[0];
    const cores = system.cpuCores || 1;
    const loadPerCore = load / cores;

    if (loadPerCore > 1.5) {
      return { status: 'HIGH LOAD', color: '#ff4444' };
    } else if (loadPerCore > 1.0) {
      return { status: 'MODERATE', color: '#ffaa44' };
    } else if (loadPerCore > 0.7) {
      return { status: 'NORMAL', color: '#ffff44' };
    } else {
      return { status: 'IDLE', color: themeConfig.colors.primary };
    }
  };

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <SystemContainer className={`crt-loading ${className || ''}`}>
        <SystemHeader>SYSTEM INFO</SystemHeader>
        <div className="crt-text">Collecting system information...</div>
      </SystemContainer>
    );
  }

  const systemHealth = getSystemHealth();
  const uptimePercentage = getUptimePercentage(system.uptime);

  return (
    <SystemContainer className={className}>
      <SystemHeader>SYSTEM INFO</SystemHeader>

      {/* System Status Indicator */}
      <SystemStatusIndicator>
        <SystemBadge $color={systemHealth.color}>
          {systemHealth.status}
        </SystemBadge>
        <span className="crt-text" style={{ fontSize: '12px', opacity: 0.8 }}>
          {system.hostname}
        </span>
      </SystemStatusIndicator>

      {/* System Uptime Bar */}
      <SystemUptimeBar>
        <SystemUptimeFill
          $progress={uptimePercentage}
          $color={themeConfig.colors.primary}
        />
        <SystemUptimeLabel>
          UPTIME: {formatUptime(system.uptime)}
        </SystemUptimeLabel>
      </SystemUptimeBar>

      <SystemGrid>
        {/* Operating System Section */}
        <SystemSection>
          <SystemSectionTitle>OPERATING SYSTEM</SystemSectionTitle>
          <SystemInfoList>
            <SystemInfoItem>
              <SystemInfoLabel>OS:</SystemInfoLabel>
              <SystemInfoValue>{system.osName}</SystemInfoValue>
            </SystemInfoItem>
            <SystemInfoItem>
              <SystemInfoLabel>VERSION:</SystemInfoLabel>
              <SystemInfoValue>{system.osVersion}</SystemInfoValue>
            </SystemInfoItem>
            <SystemInfoItem>
              <SystemInfoLabel>KERNEL:</SystemInfoLabel>
              <SystemInfoValue>{system.kernelVersion}</SystemInfoValue>
            </SystemInfoItem>
            {system.architecture && (
              <SystemInfoItem>
                <SystemInfoLabel>ARCH:</SystemInfoLabel>
                <SystemInfoValue>{system.architecture}</SystemInfoValue>
              </SystemInfoItem>
            )}
          </SystemInfoList>
        </SystemSection>

        {/* Hardware Section */}
        <SystemSection>
          <SystemSectionTitle>HARDWARE</SystemSectionTitle>
          <SystemInfoList>
            {system.cpuCores && (
              <SystemInfoItem>
                <SystemInfoLabel>CPU CORES:</SystemInfoLabel>
                <SystemInfoValue>{system.cpuCores}</SystemInfoValue>
              </SystemInfoItem>
            )}
            {system.totalMemory && (
              <SystemInfoItem>
                <SystemInfoLabel>TOTAL RAM:</SystemInfoLabel>
                <SystemInfoValue>
                  {formatBytes(system.totalMemory)}
                </SystemInfoValue>
              </SystemInfoItem>
            )}
            <SystemInfoItem>
              <SystemInfoLabel>HOSTNAME:</SystemInfoLabel>
              <SystemInfoValue>{system.hostname}</SystemInfoValue>
            </SystemInfoItem>
            {system.timezone && (
              <SystemInfoItem>
                <SystemInfoLabel>TIMEZONE:</SystemInfoLabel>
                <SystemInfoValue>{system.timezone}</SystemInfoValue>
              </SystemInfoItem>
            )}
          </SystemInfoList>
        </SystemSection>

        {/* System Status Section */}
        <SystemSection>
          <SystemSectionTitle>STATUS</SystemSectionTitle>
          <SystemInfoList>
            {system.bootTime && (
              <SystemInfoItem>
                <SystemInfoLabel>BOOT TIME:</SystemInfoLabel>
                <SystemInfoValue>
                  {formatBootTime(system.bootTime)}
                </SystemInfoValue>
              </SystemInfoItem>
            )}
            {system.processCount && (
              <SystemInfoItem>
                <SystemInfoLabel>PROCESSES:</SystemInfoLabel>
                <SystemInfoValue>{system.processCount}</SystemInfoValue>
              </SystemInfoItem>
            )}
            {system.loadAverage && system.loadAverage.length > 0 && (
              <>
                <SystemInfoItem>
                  <SystemInfoLabel>LOAD 1M:</SystemInfoLabel>
                  <SystemInfoValue>
                    {system.loadAverage[0].toFixed(2)}
                  </SystemInfoValue>
                </SystemInfoItem>
                {system.loadAverage[1] !== undefined && (
                  <SystemInfoItem>
                    <SystemInfoLabel>LOAD 5M:</SystemInfoLabel>
                    <SystemInfoValue>
                      {system.loadAverage[1].toFixed(2)}
                    </SystemInfoValue>
                  </SystemInfoItem>
                )}
                {system.loadAverage[2] !== undefined && (
                  <SystemInfoItem>
                    <SystemInfoLabel>LOAD 15M:</SystemInfoLabel>
                    <SystemInfoValue>
                      {system.loadAverage[2].toFixed(2)}
                    </SystemInfoValue>
                  </SystemInfoItem>
                )}
              </>
            )}
          </SystemInfoList>
        </SystemSection>
      </SystemGrid>
    </SystemContainer>
  );
};
