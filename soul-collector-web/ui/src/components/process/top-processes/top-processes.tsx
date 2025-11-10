/**
 * Top Processes Component
 *
 * Displays the top resource-consuming processes with real-time updates.
 * Implements sorting by combined resource consumption (CPU 70% + Memory 30%).
 */

import React, { useMemo } from 'react';
import { useTheme } from '../../themes';
import {
  ProcessStatusIndicator,
  ProcessUsageBar,
  ProcessUsageFill,
  ProcessUsageText,
  ShowMoreButton,
  TopProcessesContainer,
  TopProcessesControls,
  TopProcessesHeader,
  TopProcessesNoData,
  TopProcessesTable,
  TopProcessesTableBody,
  TopProcessesTableCell,
  TopProcessesTableHeader,
  TopProcessesTableHeaderCell,
  TopProcessesTableRow,
} from './top-processes.styles';

/**
 * Process Status Enum - matches Rust ProcessStatus
 */
export type ProcessStatus =
  | 'Running'
  | 'Sleeping'
  | 'Stopped'
  | 'Zombie'
  | 'Unknown';

/**
 * Disk Usage Interface - matches Rust DiskUsage
 */
export interface DiskUsage {
  read_bytes: number;
  write_bytes: number;
}

/**
 * Process Metric Interface - matches Rust ProcessMetrics
 */
export interface ProcessMetric {
  pid: number;
  name: string;
  cpu_usage: number; // Percentage 0-100
  memory_usage: number; // Bytes
  disk_usage: DiskUsage;
  start_time: number; // Unix timestamp
  status: ProcessStatus;
}

/**
 * Top Processes Props
 */
export interface TopProcessesProps {
  /** Array of process data */
  processes: ProcessMetric[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
  /** Maximum number of processes to display initially */
  maxProcesses?: number;
  /** Refresh interval in milliseconds */
  refreshInterval?: number;
  /** Whether to show expand/collapse controls */
  showControls?: boolean;
  /** Callback when a process is selected */
  onProcessSelect?: (process: ProcessMetric) => void;
}

/**
 * Top Processes Component
 *
 * Displays top resource-consuming processes sorted by combined CPU and memory usage.
 * Uses the design specification's sorting algorithm: CPU 70% + Memory 30%.
 */
export const TopProcesses: React.FC<TopProcessesProps> = ({
  processes = [],
  isLoading = false,
  className,
  maxProcesses = 10,
  showControls = true,
  onProcessSelect,
}) => {
  const { themeConfig } = useTheme();
  const [showAll, setShowAll] = React.useState(false);

  /**
   * Calculate combined resource score for sorting
   * CPU usage (70%) + Memory usage percentage (30%)
   */
  const calculateResourceScore = (
    process: ProcessMetric,
    totalSystemMemory: number
  ): number => {
    const memoryPercentage =
      totalSystemMemory > 0
        ? (process.memory_usage / totalSystemMemory) * 100
        : 0;

    // Weighted score: CPU usage (70%) + Memory usage (30%)
    return process.cpu_usage * 0.7 + memoryPercentage * 0.3;
  };

  /**
   * Sort processes by combined resource consumption
   */
  const sortedProcesses = useMemo(() => {
    if (processes.length === 0) return [];

    // Estimate total system memory from the highest memory usage
    // This is a rough approximation since we don't have system memory info here
    const maxMemoryUsage = Math.max(...processes.map(p => p.memory_usage));
    const estimatedTotalMemory = maxMemoryUsage * 10; // Rough estimate

    // Calculate scores and sort
    const processesWithScores = processes.map(process => ({
      process,
      score: calculateResourceScore(process, estimatedTotalMemory),
    }));

    // Sort by score in descending order
    processesWithScores.sort((a, b) => b.score - a.score);

    return processesWithScores.map(item => item.process);
  }, [processes]);

  /**
   * Get processes to display based on current view state
   */
  const displayedProcesses = useMemo(() => {
    if (showAll) {
      return sortedProcesses;
    }
    return sortedProcesses.slice(0, maxProcesses);
  }, [sortedProcesses, showAll, maxProcesses]);

  /**
   * Format memory usage for display
   */
  const formatMemoryUsage = (bytes: number): string => {
    if (bytes >= 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)}GB`;
    }
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
    }
    if (bytes >= 1024) {
      return `${(bytes / 1024).toFixed(1)}KB`;
    }
    return `${bytes}B`;
  };

  /**
   * Format CPU usage for display
   */
  const formatCpuUsage = (usage: number): string => {
    return `${usage.toFixed(1)}%`;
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
   * Get status indicator color
   */
  const getStatusColor = (status: ProcessStatus): string => {
    switch (status) {
      case 'Running':
        return themeConfig.colors.primary;
      case 'Sleeping':
        return themeConfig.colors.secondary;
      case 'Stopped':
        return '#ff4444';
      case 'Zombie':
        return '#ff8844';
      default:
        return themeConfig.colors.secondary;
    }
  };

  /**
   * Handle process row click
   */
  const handleProcessClick = (process: ProcessMetric) => {
    if (onProcessSelect) {
      onProcessSelect(process);
    }
  };

  /**
   * Handle show more/less toggle
   */
  const handleToggleShowAll = () => {
    setShowAll(!showAll);
  };

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <TopProcessesContainer className={`crt-loading ${className || ''}`}>
        <TopProcessesHeader>TOP PROCESSES</TopProcessesHeader>
        <div className="crt-text">Loading process data...</div>
      </TopProcessesContainer>
    );
  }

  /**
   * Render no data state
   */
  if (sortedProcesses.length === 0) {
    return (
      <TopProcessesContainer className={className}>
        <TopProcessesHeader>TOP PROCESSES</TopProcessesHeader>
        <TopProcessesNoData className="crt-text">
          No process data available
        </TopProcessesNoData>
      </TopProcessesContainer>
    );
  }

  return (
    <TopProcessesContainer className={className}>
      <TopProcessesHeader>TOP PROCESSES</TopProcessesHeader>

      {/* Process Table */}
      <TopProcessesTable>
        <TopProcessesTableHeader>
          <TopProcessesTableRow>
            <TopProcessesTableHeaderCell>PID</TopProcessesTableHeaderCell>
            <TopProcessesTableHeaderCell>NAME</TopProcessesTableHeaderCell>
            <TopProcessesTableHeaderCell>STATUS</TopProcessesTableHeaderCell>
            <TopProcessesTableHeaderCell>CPU</TopProcessesTableHeaderCell>
            <TopProcessesTableHeaderCell>MEMORY</TopProcessesTableHeaderCell>
          </TopProcessesTableRow>
        </TopProcessesTableHeader>

        <TopProcessesTableBody>
          {displayedProcesses.map((process, index) => (
            <TopProcessesTableRow
              key={`${process.pid}-${index}`}
              onClick={() => handleProcessClick(process)}
              $clickable={!!onProcessSelect}
            >
              <TopProcessesTableCell>{process.pid}</TopProcessesTableCell>

              <TopProcessesTableCell $truncate>
                {process.name}
              </TopProcessesTableCell>

              <TopProcessesTableCell>
                <ProcessStatusIndicator $color={getStatusColor(process.status)}>
                  {process.status}
                </ProcessStatusIndicator>
              </TopProcessesTableCell>

              <TopProcessesTableCell>
                <ProcessUsageBar>
                  <ProcessUsageFill
                    $progress={Math.min(process.cpu_usage, 100)}
                    $color={getUsageColor(process.cpu_usage)}
                  />
                  <ProcessUsageText>
                    {formatCpuUsage(process.cpu_usage)}
                  </ProcessUsageText>
                </ProcessUsageBar>
              </TopProcessesTableCell>

              <TopProcessesTableCell>
                {formatMemoryUsage(process.memory_usage)}
              </TopProcessesTableCell>
            </TopProcessesTableRow>
          ))}
        </TopProcessesTableBody>
      </TopProcessesTable>

      {/* Controls */}
      {showControls && sortedProcesses.length > maxProcesses && (
        <TopProcessesControls>
          <ShowMoreButton onClick={handleToggleShowAll} className="crt-button">
            {showAll
              ? `Show Top ${maxProcesses}`
              : `Show All ${sortedProcesses.length} Processes`}
          </ShowMoreButton>
        </TopProcessesControls>
      )}

      {/* Process count indicator */}
      <div
        className="crt-text"
        style={{
          textAlign: 'center',
          marginTop: '8px',
          fontSize: '12px',
          opacity: 0.8,
        }}
      >
        Showing {displayedProcesses.length} of {sortedProcesses.length}{' '}
        processes
        {sortedProcesses.length > 0 && ' (sorted by resource usage)'}
      </div>
    </TopProcessesContainer>
  );
};
