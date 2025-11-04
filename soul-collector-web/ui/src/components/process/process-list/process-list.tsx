/**
 * Process List Component
 * Displays running processes with resource usage, filtering, and sorting
 */

import React, { useMemo, useState } from 'react';
import { useTheme } from '../../themes';
import {
  ProcessListContainer,
  ProcessListControls,
  ProcessListHeader,
  ProcessNoData,
  ProcessSearchInput,
  ProcessSortSelect,
  ProcessStatusIndicator,
  ProcessTable,
  ProcessTableBody,
  ProcessTableCell,
  ProcessTableHeader,
  ProcessTableHeaderCell,
  ProcessTableRow,
  ProcessUsageBar,
  ProcessUsageFill,
  ProcessUsageText,
} from './process-list.styles';

/**
 * Process Status Enum
 */
export type ProcessStatus =
  | 'Running'
  | 'Sleeping'
  | 'Stopped'
  | 'Zombie'
  | 'Unknown';

/**
 * Disk Usage Interface
 */
export interface DiskUsage {
  read_bytes: number;
  write_bytes: number;
}

/**
 * Process Data Interface - matches Rust ProcessMetrics
 */
export interface ProcessData {
  pid: number;
  name: string;
  cpu_usage: number; // Percentage 0-100
  memory_usage: number; // Bytes
  disk_usage: DiskUsage;
  start_time: number; // Unix timestamp
  status: ProcessStatus;
}

/**
 * Sort Options
 */
export type SortOption = 'name' | 'cpu' | 'memory' | 'pid' | 'status';
export type SortDirection = 'asc' | 'desc';

/**
 * Process List Props
 */
export interface ProcessListProps {
  /** Array of process data */
  processes: ProcessData[];
  /** Whether the component is in loading state */
  isLoading?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback when a process is selected */
  onProcessSelect?: (process: ProcessData) => void;
  /** Maximum number of processes to display */
  maxProcesses?: number;
}

/**
 * Process List Component
 * Renders sortable, filterable list of running processes with CRT styling
 */
export const ProcessList: React.FC<ProcessListProps> = ({
  processes = [],
  isLoading = false,
  className,
  onProcessSelect,
  maxProcesses = 50,
}) => {
  const { themeConfig } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('cpu');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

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
   * Filter and sort processes
   */
  const filteredAndSortedProcesses = useMemo(() => {
    let filtered = processes;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        process =>
          process.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          process.pid.toString().includes(searchTerm)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: number | string;
      let bValue: number | string;

      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'cpu':
          aValue = a.cpu_usage;
          bValue = b.cpu_usage;
          break;
        case 'memory':
          aValue = a.memory_usage;
          bValue = b.memory_usage;
          break;
        case 'pid':
          aValue = a.pid;
          bValue = b.pid;
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        default:
          aValue = a.cpu_usage;
          bValue = b.cpu_usage;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      return sortDirection === 'asc'
        ? (aValue as number) - (bValue as number)
        : (bValue as number) - (aValue as number);
    });

    // Limit number of processes
    return filtered.slice(0, maxProcesses);
  }, [processes, searchTerm, sortBy, sortDirection, maxProcesses]);

  /**
   * Handle sort change
   */
  const handleSortChange = (newSortBy: SortOption) => {
    if (newSortBy === sortBy) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortDirection('desc');
    }
  };

  /**
   * Handle process row click
   */
  const handleProcessClick = (process: ProcessData) => {
    if (onProcessSelect) {
      onProcessSelect(process);
    }
  };

  /**
   * Render loading state
   */
  if (isLoading) {
    return (
      <ProcessListContainer className={`crt-loading ${className || ''}`}>
        <ProcessListHeader>PROCESS MONITOR</ProcessListHeader>
        <div className="crt-text">Collecting process data...</div>
      </ProcessListContainer>
    );
  }

  return (
    <ProcessListContainer className={className}>
      <ProcessListHeader>PROCESS MONITOR</ProcessListHeader>

      {/* Controls */}
      <ProcessListControls>
        <ProcessSearchInput
          type="text"
          placeholder="Search processes..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="crt-input"
        />

        <ProcessSortSelect
          value={`${sortBy}-${sortDirection}`}
          onChange={e => {
            const [newSortBy, newDirection] = e.target.value.split('-') as [
              SortOption,
              SortDirection,
            ];
            setSortBy(newSortBy);
            setSortDirection(newDirection);
          }}
          className="crt-select"
        >
          <option value="cpu-desc">CPU Usage ↓</option>
          <option value="cpu-asc">CPU Usage ↑</option>
          <option value="memory-desc">Memory Usage ↓</option>
          <option value="memory-asc">Memory Usage ↑</option>
          <option value="name-asc">Name A-Z</option>
          <option value="name-desc">Name Z-A</option>
          <option value="pid-asc">PID ↑</option>
          <option value="pid-desc">PID ↓</option>
          <option value="status-asc">Status A-Z</option>
          <option value="status-desc">Status Z-A</option>
        </ProcessSortSelect>
      </ProcessListControls>

      {/* Process Table */}
      {filteredAndSortedProcesses.length > 0 ? (
        <ProcessTable>
          <ProcessTableHeader>
            <ProcessTableRow>
              <ProcessTableHeaderCell
                onClick={() => handleSortChange('pid')}
                $sortable
              >
                PID {sortBy === 'pid' && (sortDirection === 'asc' ? '↑' : '↓')}
              </ProcessTableHeaderCell>
              <ProcessTableHeaderCell
                onClick={() => handleSortChange('name')}
                $sortable
              >
                NAME{' '}
                {sortBy === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
              </ProcessTableHeaderCell>
              <ProcessTableHeaderCell
                onClick={() => handleSortChange('status')}
                $sortable
              >
                STATUS{' '}
                {sortBy === 'status' && (sortDirection === 'asc' ? '↑' : '↓')}
              </ProcessTableHeaderCell>
              <ProcessTableHeaderCell
                onClick={() => handleSortChange('cpu')}
                $sortable
              >
                CPU {sortBy === 'cpu' && (sortDirection === 'asc' ? '↑' : '↓')}
              </ProcessTableHeaderCell>
              <ProcessTableHeaderCell
                onClick={() => handleSortChange('memory')}
                $sortable
              >
                MEMORY{' '}
                {sortBy === 'memory' && (sortDirection === 'asc' ? '↑' : '↓')}
              </ProcessTableHeaderCell>
            </ProcessTableRow>
          </ProcessTableHeader>

          <ProcessTableBody>
            {filteredAndSortedProcesses.map(process => (
              <ProcessTableRow
                key={process.pid}
                onClick={() => handleProcessClick(process)}
                $clickable={!!onProcessSelect}
              >
                <ProcessTableCell>{process.pid}</ProcessTableCell>

                <ProcessTableCell $truncate>{process.name}</ProcessTableCell>

                <ProcessTableCell>
                  <ProcessStatusIndicator
                    $color={getStatusColor(process.status)}
                  >
                    {process.status}
                  </ProcessStatusIndicator>
                </ProcessTableCell>

                <ProcessTableCell>
                  <ProcessUsageBar>
                    <ProcessUsageFill
                      $progress={Math.min(process.cpu_usage, 100)}
                      $color={getUsageColor(process.cpu_usage)}
                    />
                    <ProcessUsageText>
                      {formatCpuUsage(process.cpu_usage)}
                    </ProcessUsageText>
                  </ProcessUsageBar>
                </ProcessTableCell>

                <ProcessTableCell>
                  {formatMemoryUsage(process.memory_usage)}
                </ProcessTableCell>
              </ProcessTableRow>
            ))}
          </ProcessTableBody>
        </ProcessTable>
      ) : (
        <ProcessNoData className="crt-text">
          {searchTerm
            ? `No processes found matching "${searchTerm}"`
            : 'No process data available'}
        </ProcessNoData>
      )}

      {processes.length > maxProcesses && (
        <div
          className="crt-text"
          style={{ textAlign: 'center', marginTop: '10px', fontSize: '12px' }}
        >
          Showing top {maxProcesses} of {processes.length} processes
        </div>
      )}
    </ProcessListContainer>
  );
};
